"""FR-33 to FR-37: comparing a student's rows with the correct rows."""

from pathlib import Path

import pytest

from app.runner.types import RunResult, Status
from app.services.checking import compare
from seeds.exercises import EXERCISES
from tests.conftest import LocalFile
from tests.test_runner import run


def result(columns: str, *rows: list[object], truncated: bool = False) -> RunResult:
    return RunResult(Status.OK, columns=list(columns), rows=list(rows), truncated=truncated)


def test_same_rows_in_another_order_are_right_unless_order_matters() -> None:
    student, answer = result("a", [2], [1]), result("a", [1], [2])
    assert compare(student, answer, ordered=False)[0]
    correct, title, _ = compare(student, answer, ordered=True)
    assert (correct, title) == (False, "Not yet: the rows are in the wrong order")


def test_column_names_and_tiny_rounding_do_not_matter() -> None:
    assert compare(result("x", [0.1 + 0.2]), result("y", [0.3]), ordered=True)[0]


@pytest.mark.parametrize(
    ("student", "title"),
    [
        (result("a"), "Not yet: 0 rows, expected 2"),
        (result("a", [1]), "Not yet: 1 row, expected 2"),
        (result("ab", [1, 1], [2, 2]), "Not yet: 2 columns, expected 1"),
        (result("a", [1], [1]), "Not yet: 2 rows, but the values differ"),
        (result("a", [1], [2], truncated=True), "Not yet: more than 2 rows, expected 2"),
        (result("a", [1], ["2"]), "Not yet: 2 rows, but the values differ"),
    ],
)
def test_wrong_answers_say_how_they_differ(student: RunResult, title: str) -> None:
    assert compare(student, result("a", [1], [2]), ordered=False)[:2] == (False, title)


def test_6_students_with_no_courses(tmp_path: Path, campus: LocalFile) -> None:
    exercise = next(e for e in EXERCISES if e.title == "Students with no courses")
    answer = run(tmp_path, campus, exercise.answer)
    first = compare(run(tmp_path, campus, exercise.wrong), answer, exercise.ordered)
    assert first[:2] == (False, "Not yet: 0 rows, expected 2")
    second = compare(run(tmp_path, campus, exercise.answer), answer, exercise.ordered)
    assert second[:2] == (True, "Solved: all 2 rows match")
    assert answer.rows == [["Ali Hassan"], ["Sana Javed"]]
