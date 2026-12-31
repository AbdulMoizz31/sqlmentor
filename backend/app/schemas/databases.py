from datetime import datetime
from typing import Annotated, Self

from pydantic import AfterValidator, BaseModel, StringConstraints, model_validator

from app.runner.types import TableInfo


def _check_name(name: str) -> str:
    if not name.isascii() or not name.isidentifier() or len(name) > 40:
        raise ValueError("Use up to 40 letters, numbers and underscores, and start with a letter.")
    return name


DatabaseName = Annotated[str, StringConstraints(strip_whitespace=True), AfterValidator(_check_name)]


class Sample(BaseModel):
    name: str
    description: str
    tables: list[str]


class Database(BaseModel):
    id: int
    name: str
    sample_name: str | None
    tables: list[str]
    created_at: datetime
    updated_at: datetime


class NewDatabase(BaseModel):
    """Either a copy of a sample, or a script of CREATE TABLE and INSERT statements."""

    name: DatabaseName
    sample: str | None = None
    script: Annotated[str, StringConstraints(max_length=200_000)] | None = None

    @model_validator(mode="after")
    def _one_source(self) -> Self:
        if (self.sample is None) == (self.script is None):
            raise ValueError("Choose a sample or write a script.")
        return self


class DatabaseUpdate(BaseModel):
    name: DatabaseName


class DatabaseContents(BaseModel):
    tables: list[TableInfo]
    # The table whose rows are shown.
    table: str | None
    columns: list[str]
    rows: list[list[object]]
    truncated: bool
