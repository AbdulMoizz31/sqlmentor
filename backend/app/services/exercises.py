from psycopg.errors import UniqueViolation

from app.db import Db, connect
from app.errors import ApiError
from app.runner.manager import Runner
from app.runner.types import Mode, RunResult, Status, TableInfo
from app.schemas.exercises import (
    Attempt,
    Challenge,
    ChallengeDetail,
    CheckResult,
    ExerciseDetail,
    ExerciseInput,
    ExerciseSummary,
)
from app.schemas.queries import QueryResult
from app.services.checking import compare
from app.services.files import SampleFile
from app.services.samples import SAMPLES

_LEVEL_ORDER = "array_position(array['Beginner', 'Intermediate', 'Advanced'], e.level)"

# answer_sql is left out on purpose.
_CHALLENGE = """
    SELECT e.id, e.title, e.level, e.topic, e.task, e.sample_name,
      CASE WHEN bool_or(a.correct) THEN 'solved'
           WHEN COUNT(a.id) > 0 THEN 'in_progress'
           ELSE 'not_started' END AS progress
    FROM exercises e LEFT JOIN attempts a ON a.exercise_id = e.id AND a.user_id = %s
    WHERE e.status = 'published'"""

_SUMMARY = """
    SELECT e.id, e.title, e.level, e.topic, e.status, e.sample_name, e.task, e.answer_sql,
      e.ordered, e.updated_at, COUNT(a.id) AS attempts,
      COUNT(a.id) FILTER (WHERE a.correct) AS right_attempts
    FROM exercises e LEFT JOIN attempts a ON a.exercise_id = e.id"""

_schemas: dict[str, list[TableInfo]] = {}


def _not_found() -> ApiError:
    return ApiError(404, "not_found", "This challenge does not exist.")


def _hints(db: Db, exercise_id: int) -> list[str]:
    rows = db.execute(
        "SELECT text FROM hints WHERE exercise_id = %s ORDER BY position", [exercise_id]
    )
    return [row["text"] for row in rows]


async def sample_tables(runner: Runner, user_id: str, sample: str) -> list[TableInfo]:
    """Samples never change while the server runs, so each one is read once."""
    if sample not in _schemas:
        result = await runner.submit(user_id, SampleFile(sample), "", Mode.INSPECT).wait()
        if result.status is not Status.OK:
            raise ApiError(503, "unreadable", result.error or "This database could not be read.")
        _schemas[sample] = result.tables
    return _schemas[sample]


# Students


def list_challenges(db: Db, user_id: str) -> list[Challenge]:
    rows = db.execute(f"{_CHALLENGE} GROUP BY e.id ORDER BY {_LEVEL_ORDER}, e.id", [user_id])
    return [Challenge.model_validate(row) for row in rows]


def get_challenge(user_id: str, exercise_id: int) -> ChallengeDetail:
    """The tables are added afterwards, because reading them needs the runner."""
    with connect() as db:
        row = db.execute(
            f"{_CHALLENGE} AND e.id = %s GROUP BY e.id", [user_id, exercise_id]
        ).fetchone()
        if row is None:
            raise _not_found()
        return ChallengeDetail.model_validate(
            {**row, "hints": _hints(db, exercise_id), "tables": []}
        )


def get_answer(exercise_id: int) -> tuple[str, str, bool]:
    """For checking on the server only."""
    with connect() as db:
        row = db.execute(
            """SELECT sample_name, answer_sql, ordered FROM exercises
               WHERE id = %s AND status = 'published'""",
            [exercise_id],
        ).fetchone()
    if row is None:
        raise _not_found()
    return row["sample_name"], row["answer_sql"], row["ordered"]


async def run_on_sample(runner: Runner, user_id: str, sample: str, sql: str) -> RunResult:
    if sample not in SAMPLES:
        raise ApiError(404, "not_found", "This sample does not exist.")
    return await runner.submit(user_id, SampleFile(sample), sql).wait()


async def check_answer(
    runner: Runner, user_id: str, sample: str, answer_sql: str, ordered: bool, sql: str
) -> CheckResult:
    student = await run_on_sample(runner, user_id, sample, sql)
    shown = QueryResult.model_validate(student, from_attributes=True)
    if student.status is not Status.OK:
        title = "This query did not run"
        return CheckResult(correct=False, title=title, detail=student.error or "", result=shown)
    if student.rows_changed is not None:
        return CheckResult(
            correct=False,
            title="Not yet: this query changes data",
            detail="Challenges ask for rows. Use SELECT.",
            result=shown,
        )
    answer = await run_on_sample(runner, user_id, sample, answer_sql)
    if answer.status is not Status.OK:
        raise ApiError(503, "answer_failed", "This answer could not be checked. Try again.")
    correct, title, detail = compare(student, answer, ordered)
    return CheckResult(correct=correct, title=title, detail=detail, result=shown)


def record_attempt(user_id: str, exercise_id: int, attempt: Attempt, correct: bool) -> None:
    with connect() as db:
        db.execute(
            """INSERT INTO attempts (user_id, exercise_id, sql, correct, hints_used)
               SELECT %s, id, %s, %s, %s FROM exercises WHERE id = %s""",
            [user_id, attempt.sql, correct, attempt.hints_used, exercise_id],
        )


# Admins


def list_exercises(db: Db) -> list[ExerciseSummary]:
    rows = db.execute(f"{_SUMMARY} GROUP BY e.id ORDER BY {_LEVEL_ORDER}, e.id")
    return [ExerciseSummary.model_validate(row) for row in rows]


def get_exercise(db: Db, exercise_id: int) -> ExerciseDetail:
    row = db.execute(f"{_SUMMARY} WHERE e.id = %s GROUP BY e.id", [exercise_id]).fetchone()
    if row is None:
        raise _not_found()
    # Always three, so a gap in a draft stays where the admin left it.
    hints = ["", "", ""]
    for hint in db.execute(
        "SELECT position, text FROM hints WHERE exercise_id = %s", [exercise_id]
    ):
        hints[hint["position"] - 1] = hint["text"]
    return ExerciseDetail.model_validate({**row, "hints": hints})


async def check_can_save(runner: Runner, user_id: str, new: ExerciseInput) -> None:
    if new.sample_name not in SAMPLES:
        raise ApiError(404, "not_found", "This sample does not exist.")
    if new.status == "draft":
        return
    if not new.task:
        raise ApiError(422, "invalid_input", "Write the task before publishing.")
    if len(new.hints) != 3 or not all(new.hints):
        raise ApiError(422, "invalid_input", "Write all three hints before publishing.")
    if not new.answer_sql.strip():
        raise ApiError(422, "invalid_input", "Write the correct answer before publishing.")
    # FR-46: the answer has to work now, whatever the browser says about an earlier test.
    result = await run_on_sample(runner, user_id, new.sample_name, new.answer_sql)
    if result.status is not Status.OK:
        raise ApiError(422, "answer_failed", f"The correct answer does not run: {result.error}")
    if result.rows_changed is not None:
        raise ApiError(422, "answer_failed", "The correct answer must be a SELECT.")
    if result.truncated:
        raise ApiError(422, "answer_failed", "The correct answer returns too many rows.")


def save_exercise(user_id: str, exercise_id: int | None, new: ExerciseInput) -> ExerciseDetail:
    values = [
        new.title,
        new.level,
        new.topic,
        new.sample_name,
        new.task,
        new.answer_sql,
        new.ordered,
        new.status,
    ]
    try:
        with connect() as db, db.transaction():
            if exercise_id is None:
                row = db.execute(
                    """INSERT INTO exercises (title, level, topic, sample_name, task, answer_sql,
                         ordered, status, created_by)
                       VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s) RETURNING id""",
                    [*values, user_id],
                ).fetchone()
            else:
                row = db.execute(
                    """UPDATE exercises SET title = %s, level = %s, topic = %s, sample_name = %s,
                         task = %s, answer_sql = %s, ordered = %s, status = %s, updated_at = now()
                       WHERE id = %s RETURNING id""",
                    [*values, exercise_id],
                ).fetchone()
            if row is None:
                raise _not_found()
            db.execute("DELETE FROM hints WHERE exercise_id = %s", [row["id"]])
            for position, text in enumerate(new.hints, start=1):
                if text:
                    db.execute(
                        "INSERT INTO hints (exercise_id, position, text) VALUES (%s, %s, %s)",
                        [row["id"], position, text],
                    )
            return get_exercise(db, row["id"])
    except UniqueViolation as error:
        raise ApiError(409, "title_taken", "Another exercise already has this title.") from error


def delete_exercise(db: Db, exercise_id: int) -> None:
    if not db.execute("DELETE FROM exercises WHERE id = %s RETURNING id", [exercise_id]).fetchone():
        raise _not_found()
