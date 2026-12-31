from app.db import Db, connect
from app.errors import ApiError
from app.runner.types import RunResult
from app.schemas.queries import NewRun, Run, RunPage

_SELECT = """
    SELECT r.id, r.database_id, d.name AS database_name, r.sql, r.status, r.error, r.row_count,
      r.rows_changed, r.run_ms, r.created_at,
      (SELECT s.name FROM saved_queries s WHERE s.user_id = r.user_id AND s.sql = r.sql
       ORDER BY s.updated_at DESC LIMIT 1) AS name
    FROM query_runs r LEFT JOIN databases d ON d.id = r.database_id"""


def record_run(user_id: str, new: NewRun, result: RunResult) -> None:
    read = result.status == "ok" and result.rows_changed is None
    with connect() as db:
        # The database may have been deleted while the query ran.
        db.execute(
            """INSERT INTO query_runs
                 (user_id, database_id, sql, status, error, row_count, rows_changed, run_ms)
               VALUES (%s, (SELECT id FROM databases WHERE id = %s AND user_id = %s),
                 %s, %s, %s, %s, %s, %s)""",
            [
                user_id,
                new.database_id,
                user_id,
                # Postgres text cannot hold this character.
                new.sql.replace("\0", ""),
                result.status,
                result.error,
                len(result.rows) if read else None,
                result.rows_changed,
                result.run_ms,
            ],
        )


def list_runs(
    db: Db,
    user_id: str,
    search: str,
    database_id: int | None,
    failed: bool | None,
    days: int | None,
    limit: int,
    offset: int,
) -> RunPage:
    where = "r.user_id = %(user)s"
    if search:
        where += " AND r.sql ILIKE %(search)s"
    if database_id is not None:
        where += " AND r.database_id = %(database)s"
    if failed is not None:
        where += " AND r.status <> 'ok'" if failed else " AND r.status = 'ok'"
    if days is not None:
        where += " AND r.created_at > now() - make_interval(days => %(days)s)"
    pattern = search.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    values = {
        "user": user_id,
        "search": f"%{pattern}%",
        "database": database_id,
        "days": days,
        "limit": limit,
        "offset": offset,
    }
    rows = db.execute(
        f"{_SELECT} WHERE {where} ORDER BY r.created_at DESC, r.id DESC "
        "LIMIT %(limit)s OFFSET %(offset)s",
        values,
    ).fetchall()
    total = db.execute(f"SELECT COUNT(*) AS n FROM query_runs r WHERE {where}", values).fetchone()
    return RunPage(runs=[Run.model_validate(row) for row in rows], total=total["n"] if total else 0)


def get_run(db: Db, user_id: str, run_id: int) -> Run:
    row = db.execute(f"{_SELECT} WHERE r.id = %s AND r.user_id = %s", [run_id, user_id]).fetchone()
    if row is None:
        raise ApiError(404, "not_found", "This run does not exist.")
    return Run.model_validate(row)
