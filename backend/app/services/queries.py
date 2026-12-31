from app.config import get_settings
from app.db import Db
from app.errors import ApiError
from app.schemas.queries import NewSavedQuery, SavedQuery, SavedQueryUpdate

_SELECT = """
    SELECT q.id, q.database_id, d.name AS database_name, q.name, q.sql, q.created_at, q.updated_at
    FROM saved_queries q LEFT JOIN databases d ON d.id = q.database_id"""


def _check_database(db: Db, user_id: str, database_id: int) -> None:
    if not db.execute(
        "SELECT 1 FROM databases WHERE id = %s AND user_id = %s", [database_id, user_id]
    ).fetchone():
        raise ApiError(404, "not_found", "This database does not exist.")


def list_queries(db: Db, user_id: str) -> list[SavedQuery]:
    rows = db.execute(f"{_SELECT} WHERE q.user_id = %s ORDER BY q.updated_at DESC", [user_id])
    return [SavedQuery.model_validate(row) for row in rows]


def get_query(db: Db, user_id: str, query_id: int) -> SavedQuery:
    row = db.execute(
        f"{_SELECT} WHERE q.id = %s AND q.user_id = %s", [query_id, user_id]
    ).fetchone()
    if row is None:
        raise ApiError(404, "not_found", "This saved query does not exist.")
    return SavedQuery.model_validate(row)


def save_query(db: Db, user_id: str, new: NewSavedQuery) -> SavedQuery:
    _check_database(db, user_id, new.database_id)
    limit = get_settings().saved_queries_per_user
    row = db.execute(
        """INSERT INTO saved_queries (user_id, database_id, name, sql)
           SELECT %s, %s, %s, %s
           WHERE (SELECT COUNT(*) FROM saved_queries WHERE user_id = %s) < %s
           RETURNING id""",
        [user_id, new.database_id, new.name, new.sql, user_id, limit],
    ).fetchone()
    if row is None:
        raise ApiError(409, "too_many", f"You can save {limit} queries. Delete one first.")
    return get_query(db, user_id, row["id"])


def update_query(db: Db, user_id: str, query_id: int, changes: SavedQueryUpdate) -> SavedQuery:
    if changes.database_id is not None:
        _check_database(db, user_id, changes.database_id)
    db.execute(
        """UPDATE saved_queries
           SET name = COALESCE(%s, name), sql = COALESCE(%s, sql),
             database_id = COALESCE(%s, database_id), updated_at = now()
           WHERE id = %s AND user_id = %s""",
        [changes.name, changes.sql, changes.database_id, query_id, user_id],
    )
    return get_query(db, user_id, query_id)


def delete_query(db: Db, user_id: str, query_id: int) -> None:
    if not db.execute(
        "DELETE FROM saved_queries WHERE id = %s AND user_id = %s RETURNING id",
        [query_id, user_id],
    ).fetchone():
        raise ApiError(404, "not_found", "This saved query does not exist.")
