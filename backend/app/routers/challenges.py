from fastapi import APIRouter
from fastapi.concurrency import run_in_threadpool

from app.db import DbSession
from app.deps import CurrentUser, SqlRunner
from app.schemas.exercises import Attempt, Challenge, ChallengeDetail, CheckResult, TestRun
from app.schemas.queries import QueryResult
from app.services import exercises

router = APIRouter(prefix="/api/challenges", tags=["challenges"])


@router.get("")
def list_challenges(user: CurrentUser, db: DbSession) -> list[Challenge]:
    return exercises.list_challenges(db, str(user.id))


@router.get("/{exercise_id}")
async def read_challenge(exercise_id: int, user: CurrentUser, runner: SqlRunner) -> ChallengeDetail:
    challenge = await run_in_threadpool(exercises.get_challenge, str(user.id), exercise_id)
    challenge.tables = await exercises.sample_tables(runner, str(user.id), challenge.sample_name)
    return challenge


@router.post("/{exercise_id}/run")
async def run_only(
    exercise_id: int, test: TestRun, user: CurrentUser, runner: SqlRunner
) -> QueryResult:
    """Try a query without checking it. It does not count as an attempt."""
    sample, _, _ = await run_in_threadpool(exercises.get_answer, exercise_id)
    result = await exercises.run_on_sample(runner, str(user.id), sample, test.sql)
    return QueryResult.model_validate(result, from_attributes=True)


@router.post("/{exercise_id}/check")
async def check_answer(
    exercise_id: int, attempt: Attempt, user: CurrentUser, runner: SqlRunner
) -> CheckResult:
    user_id = str(user.id)
    sample, answer, ordered = await run_in_threadpool(exercises.get_answer, exercise_id)
    check = await exercises.check_answer(runner, user_id, sample, answer, ordered, attempt.sql)
    # Only an answer that ran was compared, so only that counts in the success rate (FR-39).
    if check.result.status == "ok":
        await run_in_threadpool(
            exercises.record_attempt, user_id, exercise_id, attempt, check.correct
        )
    return check
