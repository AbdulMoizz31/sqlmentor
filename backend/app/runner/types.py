"""Shapes shared by the backend and the child process. Standard library only."""

from dataclasses import dataclass, field
from enum import StrEnum


class Mode(StrEnum):
    QUERY = "query"  # one SELECT, INSERT, UPDATE or DELETE
    SCRIPT = "script"  # CREATE TABLE and INSERT statements for a new database
    INSPECT = "inspect"  # our own read of the tables; `sql` holds the table to show


class Status(StrEnum):
    OK = "ok"
    ERROR = "error"
    TIMEOUT = "timeout"
    CANCELLED = "cancelled"


@dataclass(frozen=True)
class Limits:
    timeout_seconds: float = 5
    memory_mb: int = 128
    rows: int = 500
    database_mb: int = 20


@dataclass
class ColumnInfo:
    name: str
    type: str
    primary_key: bool
    # The table and column a foreign key points to.
    ref_table: str | None = None
    ref_column: str | None = None


@dataclass
class TableInfo:
    name: str
    columns: list[ColumnInfo]
    row_count: int


@dataclass
class RunResult:
    status: Status
    columns: list[str] = field(default_factory=list)
    rows: list[list[object]] = field(default_factory=list)
    truncated: bool = False
    # None for a query that only reads.
    rows_changed: int | None = None
    run_ms: float | None = None
    error: str | None = None
    # The line where a failing script statement starts.
    error_line: int | None = None
    # True when the database file is different and should be saved.
    modified: bool = False
    # Filled in after a script or an inspection.
    tables: list[TableInfo] = field(default_factory=list)
    # The table whose rows are in `rows`, after an inspection.
    table: str | None = None
