"""Limits applied inside SQLite itself, before any student SQL runs (NFR-2, NFR-3)."""

import sqlite3

from app.runner.types import Limits, Mode

MAX_VALUE_BYTES = 1_000_000
PAGE_BYTES = 4096

_READ_ACTIONS = {
    sqlite3.SQLITE_SELECT,
    sqlite3.SQLITE_READ,
    sqlite3.SQLITE_FUNCTION,
    sqlite3.SQLITE_RECURSIVE,
}
_WRITE_ACTIONS = {sqlite3.SQLITE_INSERT, sqlite3.SQLITE_UPDATE, sqlite3.SQLITE_DELETE}
_BLOCKED_FUNCTIONS = {"load_extension", "fts3_tokenizer"}


def apply_limits(db: sqlite3.Connection, limits: Limits) -> None:
    db.execute(f"PRAGMA hard_heap_limit = {limits.memory_mb * 1024 * 1024}")
    db.execute(f"PRAGMA max_page_count = {limits.database_mb * 1024 * 1024 // PAGE_BYTES}")
    # Large sorts must count towards the memory limit instead of filling the disk.
    db.execute("PRAGMA temp_store = MEMORY")
    db.execute("PRAGMA trusted_schema = OFF")
    db.execute("PRAGMA foreign_keys = ON")
    db.setlimit(sqlite3.SQLITE_LIMIT_LENGTH, MAX_VALUE_BYTES)
    db.setlimit(sqlite3.SQLITE_LIMIT_ATTACHED, 0)


def block_everything_else(db: sqlite3.Connection, mode: Mode) -> None:
    """Allow only the actions this mode needs, so new SQLite features start blocked."""

    def authorize(
        action: int, arg1: str | None, arg2: str | None, _db: str | None, _source: str | None
    ) -> int:
        if action == sqlite3.SQLITE_FUNCTION:
            allowed = (arg2 or "").lower() not in _BLOCKED_FUNCTIONS
        elif action in _READ_ACTIONS:
            allowed = True
        elif action in _WRITE_ACTIONS:
            internal = (arg1 or "").lower().startswith("sqlite_")
            if mode is Mode.SCRIPT:
                # CREATE TABLE updates SQLite's own tables. SQLite stops direct edits to them.
                allowed = action == sqlite3.SQLITE_INSERT or (
                    action == sqlite3.SQLITE_UPDATE and internal
                )
            else:
                allowed = not internal
        elif action in (sqlite3.SQLITE_CREATE_INDEX, sqlite3.SQLITE_REINDEX):
            # SQLite makes these itself for UNIQUE and PRIMARY KEY.
            allowed = mode is Mode.SCRIPT and (arg1 or "").startswith("sqlite_autoindex_")
        else:
            allowed = mode is Mode.SCRIPT and action == sqlite3.SQLITE_CREATE_TABLE
        return sqlite3.SQLITE_OK if allowed else sqlite3.SQLITE_DENY

    db.set_authorizer(authorize)
