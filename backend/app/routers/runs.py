from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Query
from fastapi.concurrency import run_in_threadpool

from app.db import DbSession
from app.deps import CurrentUser, SqlRunner
from app.errors import ApiError
from app.runner.manager import Job, Runner
from app.schemas.queries import JobStatus, NewRun, QueryResult, Run, RunPage
from app.services import runs
from app.services.files import StoredDatabase

router = APIRouter(prefix="/api", tags=["runs"])


@router.post("/runs")
async def run_query(new: NewRun, user: CurrentUser, runner: SqlRunner) -> QueryResult:
    user_id = str(user.id)
    database = StoredDatabase(new.database_id, user_id)
    try:
        job = runner.submit(user_id, database, new.sql, job_id=new.job_id.hex)
    except ValueError as error:
        raise ApiError(409, "job_exists", "This query was already sent.") from error
    result = await job.wait()
    await run_in_threadpool(runs.record_run, user_id, new, result)
    return QueryResult.model_validate(result, from_attributes=True)


@router.get("/runs")
def list_runs(
    user: CurrentUser,
    db: DbSession,
    search: Annotated[str, Query(max_length=100)] = "",
    database_id: int | None = None,
    status: Literal["ok", "failed"] | None = None,
    days: Annotated[int | None, Query(ge=1, le=3650)] = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> RunPage:
    failed = None if status is None else status == "failed"
    return runs.list_runs(
        db, str(user.id), search.strip(), database_id, failed, days, limit, offset
    )


@router.get("/runs/{run_id}")
def read_run(run_id: int, user: CurrentUser, db: DbSession) -> Run:
    return runs.get_run(db, str(user.id), run_id)


def _find_job(runner: Runner, job_id: UUID, user_id: str) -> Job:
    job = runner.get(job_id.hex, user_id)
    if job is None:
        raise ApiError(404, "not_found", "This job does not exist.")
    return job


@router.get("/jobs/{job_id}")
async def read_job(job_id: UUID, user: CurrentUser, runner: SqlRunner) -> JobStatus:
    job = _find_job(runner, job_id, str(user.id))
    return JobStatus(state=job.state.value, ahead=runner.jobs_ahead(job))


@router.post("/jobs/{job_id}/cancel", status_code=204)
async def cancel_job(job_id: UUID, user: CurrentUser, runner: SqlRunner) -> None:
    runner.cancel(_find_job(runner, job_id, str(user.id)))
