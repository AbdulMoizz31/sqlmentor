"""Compares a student's rows with the rows of the correct answer (FR-33 to FR-37)."""

from collections import Counter

from app.runner.types import RunResult


def _plain(value: object) -> object:
    # 3.3900000000000001 and 3.39 are the same answer.
    return round(value, 6) if isinstance(value, float) else value


def _rows(result: RunResult) -> list[tuple[object, ...]]:
    return [tuple(_plain(value) for value in row) for row in result.rows]


def _count(number: int, noun: str) -> str:
    return f"{number} {noun}" if number == 1 else f"{number} {noun}s"


def compare(student: RunResult, answer: RunResult, ordered: bool) -> tuple[bool, str, str]:
    """Return whether it is right, a title, and a hint about the difference."""
    got, expected = len(student.rows), len(answer.rows)

    if len(student.columns) != len(answer.columns):
        return (
            False,
            f"Not yet: {_count(len(student.columns), 'column')}, expected {len(answer.columns)}",
            "Your query ran without errors. Read the task again and look at what SELECT returns.",
        )
    if student.truncated or got != expected:
        shown = f"more than {_count(got, 'row')}" if student.truncated else _count(got, "row")
        if got == 0:
            detail = "Your query ran without errors, but it returned nothing."
        elif student.truncated or got > expected:
            detail = "Your query ran without errors, but it kept rows that do not belong."
        else:
            detail = "Your query ran without errors, but some rows are missing."
        return False, f"Not yet: {shown}, expected {expected}", detail

    student_rows, answer_rows = _rows(student), _rows(answer)
    if Counter(student_rows) != Counter(answer_rows):
        return (
            False,
            f"Not yet: {_count(got, 'row')}, but the values differ",
            "The number of rows and columns is right. "
            "Check each column, the order of the columns, and your conditions.",
        )
    if ordered and student_rows != answer_rows:
        return (
            False,
            "Not yet: the rows are in the wrong order",
            "The rows are right. The task asks for them in a certain order.",
        )
    if expected == 1:
        return True, "Solved: the row matches", "Your query returned the right row."
    return True, f"Solved: all {expected} rows match", "Your query returned exactly the right rows."
