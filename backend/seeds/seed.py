"""Fills Supabase with sample records. Safe to run again: it skips what is already there.

Run it from the backend folder: .venv\\Scripts\\python -m seeds.seed
"""

import random
import sqlite3
import sys
from datetime import UTC, datetime, timedelta
from pathlib import Path
from uuid import uuid4

import psycopg
from psycopg.rows import dict_row

from app.config import get_settings
from app.db import Db
from app.services.samples import SAMPLES, sample_path
from app.services.storage import supabase_admin, upload
from seeds.exercises import EXERCISES, SeedExercise

SAMPLE_DIR = Path(__file__).parent / "samples"

# Made-up people. .test addresses can never receive email.
PEOPLE = [
    ("Husna Tariq", "admin@sqlmentor.test", "admin"),
    ("Faisal Karim", "faisal.admin@sqlmentor.test", "admin"),
    ("Ayesha Khan", "ayesha@sqlmentor.test", "student"),
    ("Bilal Ahmed", "bilal@sqlmentor.test", "student"),
    ("Hira Malik", "hira@sqlmentor.test", "student"),
    ("Usman Tariq", "usman@sqlmentor.test", "student"),
    ("Zainab Raza", "zainab@sqlmentor.test", "student"),
    ("Hamza Iqbal", "hamza@sqlmentor.test", "student"),
    ("Maryam Shah", "maryam@sqlmentor.test", "student"),
    ("Saad Farooq", "saad@sqlmentor.test", "student"),
    ("Noor Fatima", "noor@sqlmentor.test", "student"),
    ("Ali Hassan", "ali@sqlmentor.test", "student"),
]

SAVED = [
    (
        "Average grade by department",
        "SELECT d.name, COUNT(*) AS graded,\n       ROUND(AVG(e.grade_points), 2) AS avg_gp\n"
        "FROM enrollments e\nJOIN students s ON s.student_id = e.student_id\n"
        "JOIN departments d ON d.dept_id = s.dept_id\nWHERE e.grade_points IS NOT NULL\n"
        "GROUP BY d.name\nHAVING COUNT(*) >= 3\nORDER BY avg_gp DESC;",
    ),
    (
        "Every student with their courses",
        "SELECT s.name, c.title\nFROM enrollments e\n"
        "JOIN students s ON s.student_id = e.student_id\n"
        "JOIN courses c ON c.course_id = e.course_id;",
    ),
    (
        "Courses each student takes",
        "SELECT s.name,\n  (SELECT COUNT(*) FROM enrollments e\n"
        "   WHERE e.student_id = s.student_id) AS courses\nFROM students s;",
    ),
    ("Students in semester 5", "SELECT name\nFROM students\nWHERE semester = 5;"),
    (
        "Biggest departments",
        "SELECT dept_id, COUNT(*) AS students\nFROM students\n"
        "GROUP BY dept_id\nORDER BY students DESC;",
    ),
]

BROKEN = [
    "SELECT name COUNT(*)\nFROM students\nGROUP BY dept_id;",
    "SELECT name FROM student;",
    "SELECT nme FROM students;",
]


def open_sample(name: str) -> sqlite3.Connection:
    db = sqlite3.connect(":memory:")
    db.executescript((SAMPLE_DIR / f"{name}.sql").read_text(encoding="utf-8"))
    return db


def add_people(db: Db, password: str) -> dict[str, str]:
    """Return the id of each person by email."""
    known = {row["email"]: str(row["id"]) for row in db.execute("SELECT id, email FROM users")}
    for name, email, role in PEOPLE:
        if email not in known:
            response = supabase_admin().post(
                "/auth/v1/admin/users",
                json={
                    "email": email,
                    "password": password,
                    "email_confirm": True,
                    "user_metadata": {"name": name},
                },
            )
            response.raise_for_status()
            known[email] = response.json()["id"]
        db.execute("UPDATE users SET role = %s WHERE id = %s", [role, known[email]])
    db.commit()
    return {email: known[email] for _, email, _ in PEOPLE}


def add_exercises(db: Db, admin_id: str) -> None:
    for exercise in EXERCISES:
        row = db.execute(
            """INSERT INTO exercises
                 (created_by, title, level, topic, sample_name, task, answer_sql, ordered, status)
               VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
               ON CONFLICT (title) DO NOTHING RETURNING id""",
            [
                admin_id,
                exercise.title,
                exercise.level,
                exercise.topic,
                exercise.sample,
                exercise.task,
                exercise.answer,
                exercise.ordered,
                exercise.status,
            ],
        ).fetchone()
        if row:
            for position, text in enumerate(exercise.hints, start=1):
                db.execute(
                    "INSERT INTO hints (exercise_id, position, text) VALUES (%s, %s, %s)",
                    [row["id"], position, text],
                )


def add_run(
    db: Db, sample: sqlite3.Connection, user_id: str, database_id: int, sql: str, when: datetime
) -> None:
    """Record what really happens when this query runs."""
    count, error = None, None
    try:
        count = len(sample.execute(sql).fetchall())
    except sqlite3.Error as failure:
        error = str(failure)
    db.execute(
        """INSERT INTO query_runs
             (user_id, database_id, sql, status, error, row_count, run_ms, created_at)
           VALUES (%s, %s, %s, %s, %s, %s, %s, %s)""",
        [
            user_id,
            database_id,
            sql,
            "error" if error else "ok",
            error,
            count,
            None if error else round(random.uniform(0.1, 4), 2),
            when,
        ],
    )


def add_activity(db: Db, user_id: str, samples: dict[str, sqlite3.Connection]) -> None:
    """Give one student databases, saved queries, history and six weeks of attempts."""
    now = datetime.now(UTC)

    def earlier(days: float) -> datetime:
        return now - timedelta(days=days, minutes=random.randint(1, 600))

    campus_id = 0
    for name in ["campus", *random.sample(["shop", "clinic"], random.randint(0, 2))]:
        path = f"{user_id}/{uuid4().hex}.sqlite"
        upload(path, samples[name].serialize())
        row = db.execute(
            """INSERT INTO databases
                 (user_id, name, sample_name, file_path, tables, created_at, updated_at)
               VALUES (%s, %s, %s, %s, %s, %s, %s) RETURNING id""",
            [user_id, name, name, path, SAMPLES[name].tables, earlier(43), earlier(1)],
        ).fetchone()
        assert row
        if name == "campus":
            campus_id = row["id"]

    for name, sql in random.sample(SAVED, random.randint(2, len(SAVED))):
        when = earlier(random.uniform(0, 30))
        db.execute(
            """INSERT INTO saved_queries (user_id, database_id, name, sql, created_at, updated_at)
               VALUES (%s, %s, %s, %s, %s, %s)""",
            [user_id, campus_id, name, sql, when, when],
        )
        add_run(db, samples["campus"], user_id, campus_id, sql, when)
    for sql in random.sample(BROKEN, 2):
        when = earlier(random.uniform(0, 20))
        add_run(db, samples["campus"], user_id, campus_id, sql, when)

    published = [exercise for exercise in EXERCISES if exercise.status == "published"]
    for exercise in random.sample(published, random.randint(4, 10)):
        add_attempts(db, user_id, exercise, earlier(random.uniform(0, 41)))


def add_attempts(db: Db, user_id: str, exercise: SeedExercise, first: datetime) -> None:
    mistakes = random.choices([0, 1, 2], [5, 3, 2])[0]
    solved = random.random() < 0.8
    answers = [exercise.wrong] * mistakes + ([exercise.answer] if solved else [])
    for number, sql in enumerate(answers):
        db.execute(
            """INSERT INTO attempts (user_id, exercise_id, sql, correct, hints_used, created_at)
               SELECT %s, id, %s, %s, %s, %s FROM exercises WHERE title = %s""",
            [
                user_id,
                sql,
                sql == exercise.answer,
                min(number, 3),
                first + timedelta(minutes=4 * number),
                exercise.title,
            ],
        )


def main() -> None:
    settings = get_settings()
    password = settings.seed_password.get_secret_value()
    if len(password) < 8:
        sys.exit("Set SEED_PASSWORD in .env to at least 8 characters.")

    random.seed(2026)
    samples = {name: open_sample(name) for name in SAMPLES}
    url = settings.database_url.get_secret_value()
    with psycopg.connect(url, row_factory=dict_row) as db:
        ids = add_people(db, password)
        print(f"{len(ids)} people")

        for name, sample in samples.items():
            upload(sample_path(name), sample.serialize(), replace=True)
        print(f"{len(samples)} sample files")

        add_exercises(db, ids["admin@sqlmentor.test"])
        db.commit()

        for name, email, role in PEOPLE:
            started = db.execute("SELECT 1 FROM databases WHERE user_id = %s", [ids[email]])
            if role == "student" and not started.fetchone():
                add_activity(db, ids[email], samples)
                db.commit()
                print(f"  activity for {name}")

        for table in (
            "users", "databases", "saved_queries", "query_runs", "exercises", "hints", "attempts",
        ):  # fmt: skip
            row = db.execute(f"SELECT COUNT(*) AS n FROM {table}").fetchone()
            print(f"{table}: {row['n'] if row else 0}")


if __name__ == "__main__":
    main()
