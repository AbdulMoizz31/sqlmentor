"""Runs one SQL job in its own process.

Keep the imports small: Windows loads this module again for every query.
"""

import math
import os
import sqlite3
import time
from collections.abc import Iterator
from multiprocessing.connection import Connection
from pathlib import Path

from app.runner.guard import apply_limits, block_everything_else
from app.runner.types import ColumnInfo, Limits, Mode, RunResult, Status, TableInfo

ROWS_PER_MESSAGE = 100
MAX_RESULT_BYTES = 5_000_000
MAX_SAFE_INTEGER = 2**53 - 1  # larger numbers lose digits in JavaScript

BLOCKED_MESSAGE = {
    Mode.QUERY: "This command is blocked. You can use SELECT, INSERT, UPDATE and DELETE.",
    Mode.SCRIPT: "This command is blocked. You can use CREATE TABLE and INSERT.",
    Mode.INSPECT: "This database could not be read.",
}


def main(pipe: Connection, db_path: str, sql: str, mode: Mode, limits: Limits) -> None:
    # The child must not hold the server's keys, even though SQL cannot read them.
    os.environ.clear()
    # The time limit starts here, so starting Python does not use up the student's time.
    pipe.send("ready")
    try:
        result = _run(pipe, db_path, sql, mode, limits)
    except MemoryError:
        result = RunResult(Status.ERROR, error="This query needed more memory than is allowed.")
    # OS-3: the result goes back through the pipe.
    pipe.send(result)
    pipe.close()


def _run(pipe: Connection, db_path: str, sql: str, mode: Mode, limits: Limits) -> RunResult:
    # OS-2: mode=rw opens this one file and never creates another.
    uri = Path(db_path).as_uri() + "?mode=rw"
    db = sqlite3.connect(uri, uri=True, isolation_level=None)
    try:
        apply_limits(db, limits)
        if mode is Mode.INSPECT:
            return _inspect(pipe, db, sql, limits)
        db.execute("BEGIN")
        block_everything_else(db, mode)
        started = time.perf_counter()
        line: int | None = None
        try:
            if mode is Mode.SCRIPT:
                result = RunResult(Status.OK)
                for line, statement in split_statements(sql):  # noqa: B007 - used in except
                    db.execute(statement)
                line = None
            else:
                result = _run_query(pipe, db, sql, limits)
            db.set_authorizer(None)
            result.modified = mode is Mode.SCRIPT or db.total_changes > 0
            if mode is Mode.SCRIPT:
                result.tables = _read_tables(db)
            db.execute("COMMIT")
        except sqlite3.Error as error:
            return RunResult(Status.ERROR, error=_explain(error, mode), error_line=line)
        result.run_ms = round((time.perf_counter() - started) * 1000, 2)
        return result
    finally:
        db.close()


def _inspect(pipe: Connection, db: sqlite3.Connection, wanted: str, limits: Limits) -> RunResult:
    try:
        tables = _read_tables(db)
        result = RunResult(Status.OK, tables=tables)
        if tables:
            names = [table.name for table in tables]
            # Only a name read from the file itself is put into the SQL.
            result.table = wanted if wanted in names else names[0]
            cursor = db.execute(f"SELECT * FROM {_quote(result.table)}")
            result.columns = [column[0] for column in cursor.description]
            result.truncated = _send_rows(pipe, cursor, limits.rows)
        return result
    except sqlite3.Error as error:
        return RunResult(Status.ERROR, error=str(error))


def _read_tables(db: sqlite3.Connection) -> list[TableInfo]:
    names = db.execute(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite\\_%' "
        "ESCAPE '\\' ORDER BY rowid"
    ).fetchall()
    tables = []
    for (name,) in names:
        keys = {
            row[3]: (row[2], row[4])
            for row in db.execute(f"PRAGMA foreign_key_list({_quote(name)})")
        }
        columns = []
        for _, column, kind, _, _, position in db.execute(f"PRAGMA table_info({_quote(name)})"):
            ref_table, ref_column = keys.get(column, (None, None))
            columns.append(ColumnInfo(column, kind, position > 0, ref_table, ref_column))
        count = db.execute(f"SELECT COUNT(*) FROM {_quote(name)}").fetchone()[0]
        tables.append(TableInfo(name, columns, count))
    return tables


def _quote(name: str) -> str:
    return '"' + name.replace('"', '""') + '"'


def _run_query(pipe: Connection, db: sqlite3.Connection, sql: str, limits: Limits) -> RunResult:
    cursor = db.execute(sql)
    result = RunResult(Status.OK)
    if cursor.description:
        result.columns = [column[0] for column in cursor.description]
        result.truncated = _send_rows(pipe, cursor, limits.rows)
    if db.total_changes > 0 or not cursor.description:
        result.rows_changed = db.total_changes
    cursor.close()
    return result


def _send_rows(pipe: Connection, cursor: sqlite3.Cursor, limit: int) -> bool:
    """Send rows in batches while the backend reads. Return True if some were left out."""
    batch: list[list[object]] = []
    sent_bytes = 0
    for count, row in enumerate(cursor):
        if count == limit or sent_bytes > MAX_RESULT_BYTES:
            pipe.send(batch)
            return True
        values = [_to_json_value(value) for value in row]
        sent_bytes += sum(len(value) if isinstance(value, str) else 8 for value in values)
        batch.append(values)
        if len(batch) == ROWS_PER_MESSAGE:
            pipe.send(batch)
            batch = []
    pipe.send(batch)
    return False


def _to_json_value(value: object) -> object:
    if isinstance(value, bytes):
        return f"x'{value.hex()}'"
    if isinstance(value, int) and abs(value) > MAX_SAFE_INTEGER:
        return str(value)
    if isinstance(value, float) and not math.isfinite(value):
        return str(value)
    return value


def _explain(error: sqlite3.Error, mode: Mode) -> str:
    message = str(error)
    # SQLite says "not authorized" for a statement, or "... is prohibited" for one column.
    if error.__class__ is sqlite3.DatabaseError and (
        "not authorized" in message or "prohibited" in message
    ):
        return BLOCKED_MESSAGE[mode]
    if "not authorized to use function" in message:
        return BLOCKED_MESSAGE[mode]
    return message


def split_statements(script: str) -> Iterator[tuple[int, str]]:
    """Yield each statement with the line it starts on."""
    start = 0
    position = script.find(";")
    while position != -1:
        statement = script[start : position + 1]
        # A semicolon inside a string or comment does not complete a statement.
        if sqlite3.complete_statement(statement):
            yield _first_line(script, start), statement
            start = position + 1
        position = script.find(";", position + 1)
    if script[start:].strip():
        yield _first_line(script, start), script[start:]


def _first_line(script: str, start: int) -> int:
    rest = script[start:]
    blank = len(rest) - len(rest.lstrip())
    return script.count("\n", 0, start + blank) + 1
