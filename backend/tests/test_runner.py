"""These use real child processes. Test numbers refer to section 8 of the SRS."""

import asyncio
import multiprocessing
import time
from collections.abc import Awaitable, Callable
from pathlib import Path

import pytest

from app.runner.manager import JobState, Runner
from app.runner.types import Limits, Mode, RunResult, Status
from tests.conftest import SAMPLES, LocalFile, make_campus

ENDLESS = "WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n) SELECT COUNT(*) FROM n"
EIGHT_COPIES = "SELECT COUNT(*) FROM " + ", ".join(f"enrollments {c}" for c in "abcdefgh")


def use_runner[T](
    tmp_path: Path,
    work: Callable[[Runner], Awaitable[T]],
    slots: int = 2,
    limits: Limits | None = None,
) -> T:
    async def main() -> T:
        runner = Runner(slots, limits or Limits(), tmp_path / "jobs")
        try:
            return await work(runner)
        finally:
            await runner.close()

    result = asyncio.run(main())
    # OS-9: after every test, no child is left and no temporary copy remains.
    assert multiprocessing.active_children() == []
    assert list((tmp_path / "jobs").iterdir()) == []
    return result


def run(
    tmp_path: Path,
    database: LocalFile,
    sql: str,
    mode: Mode = Mode.QUERY,
    limits: Limits | None = None,
) -> RunResult:
    return use_runner(
        tmp_path, lambda r: r.submit("student", database, sql, mode).wait(), limits=limits
    )


async def until_running(runner: Runner, *jobs: object) -> None:
    async with asyncio.timeout(10):
        while any(job.state is JobState.WAITING for job in jobs):  # type: ignore[attr-defined]  # noqa: ASYNC110
            await asyncio.sleep(0.01)


def test_1_average_by_department(tmp_path: Path, campus: LocalFile) -> None:
    result = run(
        tmp_path,
        campus,
        """SELECT d.name, COUNT(*) AS graded, ROUND(AVG(e.grade_points), 2) AS avg_gp
           FROM enrollments e
           JOIN students s ON s.student_id = e.student_id
           JOIN departments d ON d.dept_id = s.dept_id
           WHERE e.grade_points IS NOT NULL
           GROUP BY d.name HAVING COUNT(*) >= 3 ORDER BY avg_gp DESC;""",
    )
    assert result.columns == ["name", "graded", "avg_gp"]
    assert result.rows == [
        ["Mathematics", 4, 3.67],
        ["Computer Science", 7, 3.39],
        ["Business", 4, 2.92],
    ]
    assert result.rows_changed is None
    assert not result.modified


def test_2_syntax_error_is_sqlites_own_message(tmp_path: Path, campus: LocalFile) -> None:
    result = run(tmp_path, campus, "SELECT name COUNT(*) FROM students GROUP BY dept_id;")
    assert result.status is Status.ERROR
    assert result.error == 'near "(": syntax error'


def test_3_os7_os8_long_query_is_killed_and_the_next_one_runs(
    tmp_path: Path, campus: LocalFile
) -> None:
    async def work(runner: Runner) -> tuple[RunResult, float, RunResult]:
        started = time.monotonic()
        stopped = await runner.submit("student", campus, EIGHT_COPIES).wait()
        seconds = time.monotonic() - started
        return stopped, seconds, await runner.submit("student", campus, "SELECT 1").wait()

    stopped, seconds, after = use_runner(tmp_path, work, 1, Limits(timeout_seconds=1))
    assert stopped.status is Status.TIMEOUT
    assert stopped.error == "Stopped after 1 seconds."
    assert seconds < 6
    assert after.rows == [[1]]


def test_4_os5_os6_extra_job_waits_for_a_slot(tmp_path: Path) -> None:
    files = [make_campus(tmp_path / f"{i}.sqlite") for i in range(4)]

    async def work(runner: Runner) -> list[RunResult]:
        long_jobs = [runner.submit("student", file, ENDLESS) for file in files[:2]]
        await until_running(runner, *long_jobs)
        third = runner.submit("student", files[2], "SELECT 3")
        fourth = runner.submit("student", files[3], "SELECT 4")
        await asyncio.sleep(0.3)
        assert third.state is JobState.WAITING
        assert (runner.jobs_ahead(third), runner.jobs_ahead(fourth)) == (0, 1)
        runner.cancel(long_jobs[0])
        return [await third.wait(), await fourth.wait(), await long_jobs[0].wait()]

    third, fourth, cancelled = use_runner(tmp_path, work, limits=Limits(timeout_seconds=30))
    assert (third.rows, fourth.rows) == ([[3]], [[4]])
    assert cancelled.status is Status.CANCELLED


@pytest.mark.parametrize(
    "sql",
    [
        "ATTACH DATABASE '{other}' AS other",
        "DETACH DATABASE main",
        "VACUUM INTO '{other}'",
        "PRAGMA journal_mode = WAL",
        "SELECT load_extension('evil')",
        "SELECT * FROM pragma_database_list",
        "CREATE TABLE x (id)",
        "CREATE VIRTUAL TABLE x USING fts5(a)",
        "DROP TABLE enrollments",
        "DELETE FROM sqlite_master",
        "COMMIT",
        "SELECT 1; DELETE FROM enrollments",
    ],
)
def test_5_nfr2_blocked_commands(tmp_path: Path, campus: LocalFile, sql: str) -> None:
    before = campus.path.read_bytes()
    other = tmp_path / "other.sqlite"
    result = run(tmp_path, campus, sql.format(other=other.as_posix()))
    assert result.status is Status.ERROR, result
    assert not other.exists()
    assert campus.path.read_bytes() == before


def test_7_update_changes_only_one_students_copy(tmp_path: Path, campus: LocalFile) -> None:
    neighbour = make_campus(tmp_path / "neighbour.sqlite")
    result = run(tmp_path, campus, "UPDATE students SET semester = semester + 1 WHERE dept_id = 1;")
    assert result.rows_changed == 4
    total = "SELECT SUM(semester) FROM students"
    assert campus.scalar(total) == neighbour.scalar(total) + 4  # type: ignore[operator]


def test_9_os4_result_larger_than_the_pipe(tmp_path: Path, campus: LocalFile) -> None:
    sql = "SELECT printf('%.*c', 5000, 'x') FROM enrollments a, enrollments b"
    result = run(tmp_path, campus, sql)
    assert result.status is Status.OK
    assert len(result.rows) == 400
    assert all(len(row[0]) == 5000 for row in result.rows)  # type: ignore[arg-type]


def test_fr18_long_result_is_cut(tmp_path: Path, campus: LocalFile) -> None:
    exact = run(tmp_path, campus, "SELECT * FROM students", limits=Limits(rows=12))
    cut = run(tmp_path, campus, "SELECT * FROM students", limits=Limits(rows=11))
    assert (len(exact.rows), exact.truncated) == (12, False)
    assert (len(cut.rows), cut.truncated) == (11, True)


def test_nfr3_memory_limit(tmp_path: Path, campus: LocalFile) -> None:
    hungry = """WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n LIMIT 1000000)
                SELECT group_concat(v) OVER (ORDER BY v) FROM (SELECT x || 'padding' AS v FROM n)"""
    result = run(tmp_path, campus, hungry, limits=Limits(memory_mb=8, timeout_seconds=20))
    assert result.status is Status.ERROR
    assert "memory" in (result.error or "")


def test_nfr7_failed_and_killed_writes_change_nothing(tmp_path: Path, campus: LocalFile) -> None:
    before = campus.path.read_bytes()
    failed = run(tmp_path, campus, "UPDATE students SET dept_id = 99")
    killed = run(
        tmp_path,
        campus,
        f"UPDATE students SET semester = ({ENDLESS})",
        limits=Limits(timeout_seconds=0.5),
    )
    assert failed.error == "FOREIGN KEY constraint failed"
    assert killed.status is Status.TIMEOUT
    assert campus.path.read_bytes() == before


def test_two_changes_to_one_database_are_both_kept(tmp_path: Path, campus: LocalFile) -> None:
    async def work(runner: Runner) -> None:
        jobs = [
            runner.submit("student", campus, "UPDATE students SET semester = semester + 1")
            for _ in range(3)
        ]
        await asyncio.gather(*(job.wait() for job in jobs))

    total = "SELECT SUM(semester) FROM students"
    before = campus.scalar(total)
    use_runner(tmp_path, work, slots=3)
    assert campus.scalar(total) == before + 36  # type: ignore[operator]


def test_os8_slot_is_free_after_a_waiting_job_is_cancelled(
    tmp_path: Path, campus: LocalFile
) -> None:
    other = make_campus(tmp_path / "other.sqlite")

    async def work(runner: Runner) -> tuple[RunResult, RunResult]:
        running = runner.submit("student", campus, ENDLESS)
        await until_running(runner, running)
        waiting = runner.submit("student", other, "SELECT 1")
        await asyncio.sleep(0.05)
        runner.cancel(waiting)
        cancelled = await waiting.wait()
        runner.cancel(running)
        return cancelled, await runner.submit("student", other, "SELECT 2").wait()

    cancelled, after = use_runner(tmp_path, work, slots=1)
    assert cancelled.status is Status.CANCELLED
    assert after.rows == [[2]]


def test_fr5_another_student_cannot_read_a_job(tmp_path: Path, campus: LocalFile) -> None:
    async def work(runner: Runner) -> None:
        job = runner.submit("ayesha", campus, "SELECT 1")
        assert runner.get(job.id, "ayesha") is job
        assert runner.get(job.id, "bilal") is None

    use_runner(tmp_path, work)


def test_fr8_script_creates_a_database(tmp_path: Path) -> None:
    empty = LocalFile(tmp_path / "new.sqlite")
    empty.path.touch()
    script = """CREATE TABLE books (
  book_id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL UNIQUE
);
INSERT INTO books VALUES (1, 'Semicolons; and quotes'), (2, 'Second');"""
    result = run(tmp_path, empty, script, Mode.SCRIPT)
    assert result.status is Status.OK, result.error
    assert empty.scalar("SELECT COUNT(*) FROM books") == 2


def test_fr9_script_reports_its_first_error_and_creates_nothing(tmp_path: Path) -> None:
    empty = LocalFile(tmp_path / "new.sqlite")
    empty.path.touch()
    script = "CREATE TABLE a (id);\n\nCREATE TABEL b (id);\nCREATE TABLE a (id);"
    result = run(tmp_path, empty, script, Mode.SCRIPT)
    assert result.error == 'near "TABEL": syntax error'
    assert result.error_line == 3
    assert empty.path.read_bytes() == b""


def test_values_that_json_cannot_hold(tmp_path: Path, campus: LocalFile) -> None:
    result = run(tmp_path, campus, "SELECT x'00ff', 9007199254740993, 9e999, NULL")
    assert result.rows == [["x'00ff'", "9007199254740993", "inf", None]]


@pytest.mark.parametrize("name", ["campus", "shop", "clinic"])
def test_samples_load_through_the_script_runner(tmp_path: Path, name: str) -> None:
    empty = LocalFile(tmp_path / "new.sqlite")
    empty.path.touch()
    script = (SAMPLES / f"{name}.sql").read_text(encoding="utf-8")
    result = run(tmp_path, empty, script, Mode.SCRIPT)
    assert result.status is Status.OK, (result.error, result.error_line)


def test_job_cancelled_at_once_still_gets_a_result(tmp_path: Path, campus: LocalFile) -> None:
    async def work(runner: Runner) -> RunResult:
        job = runner.submit("student", campus, "SELECT 1")
        runner.cancel(job)
        return await job.wait()

    assert use_runner(tmp_path, work).status is Status.CANCELLED


@pytest.mark.parametrize(
    "statement",
    [
        "CREATE INDEX i ON a (id)",
        "DROP TABLE a",
        "UPDATE sqlite_master SET sql = ''",
        "DELETE FROM a",
    ],
)
def test_fr8_script_allows_only_create_table_and_insert(tmp_path: Path, statement: str) -> None:
    empty = LocalFile(tmp_path / "new.sqlite")
    empty.path.touch()
    result = run(tmp_path, empty, f"CREATE TABLE a (id);\n{statement};", Mode.SCRIPT)
    assert result.status is Status.ERROR
    assert result.error_line == 2
    assert empty.path.read_bytes() == b""


def test_fr10_fr11_inspect_reads_tables_keys_and_rows(tmp_path: Path, campus: LocalFile) -> None:
    before = campus.path.read_bytes()
    result = run(tmp_path, campus, "students", Mode.INSPECT)
    assert [(t.name, t.row_count) for t in result.tables] == [
        ("departments", 4),
        ("students", 12),
        ("courses", 6),
        ("enrollments", 20),
    ]
    dept = result.tables[1].columns[2]
    assert (dept.name, dept.primary_key, dept.ref_table) == ("dept_id", False, "departments")
    assert result.table == "students"
    assert len(result.rows) == 12
    assert campus.path.read_bytes() == before


def test_inspect_ignores_sql_in_the_table_name(tmp_path: Path, campus: LocalFile) -> None:
    result = run(tmp_path, campus, 'students"; DROP TABLE enrollments; --', Mode.INSPECT)
    assert result.table == "departments"
    assert len(result.tables) == 4


def test_storage_failure_is_raised_and_frees_the_slot(tmp_path: Path, campus: LocalFile) -> None:
    class Broken(LocalFile):
        async def load(self, destination: Path) -> None:
            raise OSError("storage is down")

    async def work(runner: Runner) -> RunResult:
        with pytest.raises(OSError):
            await runner.submit("student", Broken(campus.path), "SELECT 1").wait()
        return await runner.submit("student", campus, "SELECT 2").wait()

    assert use_runner(tmp_path, work, slots=1).rows == [[2]]
