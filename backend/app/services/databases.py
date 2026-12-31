from psycopg.errors import UniqueViolation

from app.config import get_settings
from app.db import Db, connect
from app.errors import ApiError
from app.runner.manager import Runner
from app.runner.types import Mode, RunResult, Status
from app.schemas.databases import Database, DatabaseContents
from app.services import storage
from app.services.files import NewFile, StoredDatabase, delete_quietly, new_path
from app.services.samples import SAMPLES, sample_path

_COLUMNS = "id, name, sample_name, tables, created_at, updated_at"


def _not_found() -> ApiError:
    # The same answer for a missing database and for another student's (FR-5).
    return ApiError(404, "not_found", "This database does not exist.")


def _name_taken(name: str) -> ApiError:
    return ApiError(409, "name_taken", f"You already have a database called {name}.")


def list_databases(db: Db, user_id: str) -> list[Database]:
    rows = db.execute(
        f"SELECT {_COLUMNS} FROM databases WHERE user_id = %s ORDER BY created_at, id", [user_id]
    )
    return [Database.model_validate(row) for row in rows]


def get_database(db: Db, user_id: str, database_id: int) -> Database:
    row = db.execute(
        f"SELECT {_COLUMNS} FROM databases WHERE id = %s AND user_id = %s", [database_id, user_id]
    ).fetchone()
    if row is None:
        raise _not_found()
    return Database.model_validate(row)


def check_can_add(db: Db, user_id: str, name: str) -> None:
    """Find problems before any file is copied or any script runs."""
    names = [row["name"] for row in db.execute(
        "SELECT name FROM databases WHERE user_id = %s", [user_id]
    )]  # fmt: skip
    if name in names:
        raise _name_taken(name)
    limit = get_settings().databases_per_user
    if len(names) >= limit:
        raise ApiError(409, "too_many", f"You can have {limit} databases. Delete one first.")


def _insert(user_id: str, name: str, sample: str | None, path: str, tables: list[str]) -> Database:
    try:
        with connect() as db:
            row = db.execute(
                f"""INSERT INTO databases (user_id, name, sample_name, file_path, tables)
                    VALUES (%s, %s, %s, %s, %s) RETURNING {_COLUMNS}""",
                [user_id, name, sample, path, tables],
            ).fetchone()
    except UniqueViolation as error:
        delete_quietly([path])
        raise _name_taken(name) from error
    return Database.model_validate(row)


def add_sample(user_id: str, name: str, sample: str) -> Database:
    if sample not in SAMPLES:
        raise ApiError(404, "not_found", "This sample does not exist.")
    with connect() as db:
        check_can_add(db, user_id, name)
    path = new_path(user_id)
    storage.copy(sample_path(sample), path)
    return _insert(user_id, name, sample, path, SAMPLES[sample].tables)


async def run_script(runner: Runner, user_id: str, script: str) -> tuple[str, RunResult]:
    """Run a script in a new file. Nothing is stored if any statement fails (FR-9)."""
    path = new_path(user_id)
    result = await runner.submit(user_id, NewFile(path), script, Mode.SCRIPT).wait()
    if result.status is not Status.OK:
        line = f"Line {result.error_line}: " if result.error_line else ""
        raise ApiError(422, "script_error", f"{line}{result.error}")
    return path, result


def store_script(user_id: str, name: str, path: str, result: RunResult) -> Database:
    if not result.tables:
        delete_quietly([path])
        raise ApiError(422, "script_error", "Add at least one CREATE TABLE statement.")
    return _insert(user_id, name, None, path, [table.name for table in result.tables])


def rename_database(db: Db, user_id: str, database_id: int, name: str) -> Database:
    try:
        row = db.execute(
            f"""UPDATE databases SET name = %s, updated_at = now()
                WHERE id = %s AND user_id = %s RETURNING {_COLUMNS}""",
            [name, database_id, user_id],
        ).fetchone()
    except UniqueViolation as error:
        raise _name_taken(name) from error
    if row is None:
        raise _not_found()
    return Database.model_validate(row)


def reset_database(user_id: str, database_id: int) -> Database:
    with connect() as db:
        database = get_database(db, user_id, database_id)
    if database.sample_name is None:
        raise ApiError(409, "not_a_sample", "Only a sample database can be reset.")
    path = new_path(user_id)
    storage.copy(sample_path(database.sample_name), path)
    with connect() as db:
        row = db.execute(
            f"""UPDATE databases d
                SET file_path = %s, previous_path = d.file_path, updated_at = now()
                FROM (SELECT id AS old_id, previous_path AS old_path
                      FROM databases WHERE id = %s) old
                WHERE d.id = old.old_id AND d.user_id = %s
                RETURNING {_COLUMNS}, old.old_path""",
            [path, database_id, user_id],
        ).fetchone()
    if row is None:
        delete_quietly([path])
        raise _not_found()
    delete_quietly([row["old_path"]])
    return Database.model_validate(row)


def undo_change(user_id: str, database_id: int) -> Database:
    """Go back to the file from before the last change (FR-17). It works once."""
    with connect() as db:
        row = db.execute(
            f"""UPDATE databases d
                SET file_path = d.previous_path, previous_path = NULL, updated_at = now()
                FROM (SELECT id AS old_id, file_path AS old_path
                      FROM databases WHERE id = %s FOR UPDATE) old
                WHERE d.id = old.old_id AND d.user_id = %s AND d.previous_path IS NOT NULL
                RETURNING {_COLUMNS}, old.old_path""",
            [database_id, user_id],
        ).fetchone()
        if row is None:
            get_database(db, user_id, database_id)
            raise ApiError(409, "nothing_to_undo", "There is no change left to undo.")
    delete_quietly([row["old_path"]])
    return Database.model_validate(row)


def delete_database(user_id: str, database_id: int) -> None:
    with connect() as db:
        row = db.execute(
            """DELETE FROM databases WHERE id = %s AND user_id = %s
               RETURNING file_path, previous_path""",
            [database_id, user_id],
        ).fetchone()
    if row is None:
        raise _not_found()
    delete_quietly([row["file_path"], row["previous_path"]])


async def read_contents(
    runner: Runner, user_id: str, database_id: int, table: str
) -> DatabaseContents:
    job = runner.submit(user_id, StoredDatabase(database_id, user_id), table, Mode.INSPECT)
    result = await job.wait()
    if result.status is not Status.OK:
        raise ApiError(503, "unreadable", result.error or "This database could not be read.")
    return DatabaseContents.model_validate(result, from_attributes=True)
