"""Connections to the app database in Supabase Postgres."""

import time
from collections.abc import Iterator
from contextlib import AbstractContextManager
from functools import lru_cache
from typing import Annotated
from weakref import WeakKeyDictionary

from fastapi import Depends
from psycopg import Connection
from psycopg.rows import DictRow, dict_row
from psycopg_pool import ConnectionPool

from app.config import get_settings

Db = Connection[DictRow]

RECHECK_SECONDS = 30
_last_used: WeakKeyDictionary[Db, float] = WeakKeyDictionary()


def _check(connection: Db) -> None:
    """Supabase may drop an idle connection. Test it, but only after a quiet spell."""
    if time.monotonic() - _last_used.get(connection, 0) > RECHECK_SECONDS:
        ConnectionPool.check_connection(connection)
    _last_used[connection] = time.monotonic()


@lru_cache
def get_pool() -> ConnectionPool[Db]:
    return ConnectionPool(
        get_settings().database_url.get_secret_value(),
        min_size=1,
        max_size=5,
        open=False,
        check=_check,
        # Every trip to Supabase takes time, and autocommit saves two for a single statement.
        # Use `with db.transaction():` when several writes belong together.
        kwargs={"row_factory": dict_row, "autocommit": True},
    )


def connect() -> AbstractContextManager[Db]:
    """Borrow a connection. Give it back before any slow work, such as running student SQL."""
    return get_pool().connection()


def get_db() -> Iterator[Db]:
    with connect() as connection:
        yield connection


DbSession = Annotated[Db, Depends(get_db, scope="function")]
