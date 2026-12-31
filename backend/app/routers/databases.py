from fastapi import APIRouter
from fastapi.concurrency import run_in_threadpool

from app.db import DbSession, connect
from app.deps import CurrentUser, SqlRunner
from app.schemas.databases import (
    Database,
    DatabaseContents,
    DatabaseUpdate,
    NewDatabase,
    Sample,
)
from app.services import databases
from app.services.samples import SAMPLES

router = APIRouter(prefix="/api", tags=["databases"])


@router.get("/samples")
def list_samples(_user: CurrentUser) -> list[Sample]:
    return list(SAMPLES.values())


@router.get("/databases")
def list_databases(user: CurrentUser, db: DbSession) -> list[Database]:
    return databases.list_databases(db, str(user.id))


@router.post("/databases", status_code=201)
async def create_database(new: NewDatabase, user: CurrentUser, runner: SqlRunner) -> Database:
    user_id = str(user.id)
    if new.sample is not None:
        return await run_in_threadpool(databases.add_sample, user_id, new.name, new.sample)

    def check() -> None:
        with connect() as db:
            databases.check_can_add(db, user_id, new.name)

    await run_in_threadpool(check)
    path, result = await databases.run_script(runner, user_id, new.script or "")
    return await run_in_threadpool(databases.store_script, user_id, new.name, path, result)


@router.get("/databases/{database_id}")
def read_database(database_id: int, user: CurrentUser, db: DbSession) -> Database:
    return databases.get_database(db, str(user.id), database_id)


@router.get("/databases/{database_id}/contents")
async def read_contents(
    database_id: int, user: CurrentUser, runner: SqlRunner, table: str = ""
) -> DatabaseContents:
    return await databases.read_contents(runner, str(user.id), database_id, table)


@router.patch("/databases/{database_id}")
def rename_database(
    database_id: int, changes: DatabaseUpdate, user: CurrentUser, db: DbSession
) -> Database:
    return databases.rename_database(db, str(user.id), database_id, changes.name)


@router.post("/databases/{database_id}/reset")
def reset_database(database_id: int, user: CurrentUser) -> Database:
    return databases.reset_database(str(user.id), database_id)


@router.post("/databases/{database_id}/undo")
def undo_change(database_id: int, user: CurrentUser) -> Database:
    return databases.undo_change(str(user.id), database_id)


@router.delete("/databases/{database_id}", status_code=204)
def delete_database(database_id: int, user: CurrentUser) -> None:
    databases.delete_database(str(user.id), database_id)
