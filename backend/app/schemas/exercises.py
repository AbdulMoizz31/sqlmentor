from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints

from app.runner.types import TableInfo
from app.schemas.queries import QueryResult, Sql

Level = Literal["Beginner", "Intermediate", "Advanced"]
Topic = Literal["SELECT and WHERE", "JOIN", "GROUP BY", "Subqueries"]
Status = Literal["draft", "published"]


class Challenge(BaseModel):
    """What a student may see. It must never have the answer."""

    id: int
    title: str
    level: Level
    topic: Topic
    task: str
    progress: Literal["solved", "in_progress", "not_started"]


class ChallengeDetail(Challenge):
    sample_name: str
    hints: list[str]
    tables: list[TableInfo]


class Attempt(BaseModel):
    sql: Sql
    hints_used: Annotated[int, Field(ge=0, le=3)] = 0


class TestRun(BaseModel):
    sql: Sql


class CheckResult(BaseModel):
    correct: bool
    # How the answer differs. It never shows the solution (FR-35).
    title: str
    detail: str
    result: QueryResult


class ExerciseSummary(BaseModel):
    id: int
    title: str
    level: Level
    topic: Topic
    status: Status
    attempts: int
    right_attempts: int


class ExerciseDetail(ExerciseSummary):
    sample_name: str
    task: str
    answer_sql: str
    ordered: bool
    hints: list[str]
    updated_at: datetime


ShortText = Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)]


class ExerciseInput(BaseModel):
    title: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
    level: Level
    topic: Topic
    sample_name: str
    task: Annotated[str, StringConstraints(strip_whitespace=True, max_length=2000)] = ""
    answer_sql: Annotated[str, StringConstraints(max_length=10_000)] = ""
    ordered: bool = False
    hints: Annotated[list[ShortText], Field(max_length=3)] = []
    status: Status


class AnswerTest(BaseModel):
    sample_name: str
    sql: Sql
