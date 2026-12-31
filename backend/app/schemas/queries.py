from datetime import datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import AfterValidator, BaseModel, Field, StringConstraints


def _not_blank(sql: str) -> str:
    if not sql.strip():
        raise ValueError("Write a query first.")
    return sql


Sql = Annotated[str, Field(max_length=10_000), AfterValidator(_not_blank)]
QueryName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]


class QueryResult(BaseModel):
    status: Literal["ok", "error", "timeout", "cancelled"]
    columns: list[str]
    rows: list[list[object]]
    truncated: bool
    # None for a query that only reads.
    rows_changed: int | None
    run_ms: float | None
    error: str | None


class NewRun(BaseModel):
    # Made by the browser, so it can ask about the job, or cancel it, before the answer arrives.
    job_id: UUID
    database_id: int
    sql: Sql


class JobStatus(BaseModel):
    state: Literal["waiting", "running", "finished"]
    # How many waiting jobs are in front of this one (OS-6).
    ahead: int


class Run(BaseModel):
    id: int
    database_id: int | None
    database_name: str | None
    # The name of the student's saved query with the same SQL, if there is one.
    name: str | None
    sql: str
    status: Literal["ok", "error", "timeout", "cancelled"]
    error: str | None
    row_count: int | None
    rows_changed: int | None
    run_ms: float | None
    created_at: datetime


class RunPage(BaseModel):
    runs: list[Run]
    total: int


class SavedQuery(BaseModel):
    id: int
    database_id: int | None
    database_name: str | None
    name: str
    sql: str
    created_at: datetime
    updated_at: datetime


class NewSavedQuery(BaseModel):
    name: QueryName
    database_id: int
    sql: Sql


class SavedQueryUpdate(BaseModel):
    name: QueryName | None = None
    database_id: int | None = None
    sql: Sql | None = None
