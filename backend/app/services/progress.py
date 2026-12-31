"""Every number is calculated from the attempts (SRS section 6). Nothing is stored twice."""

from app.config import get_settings
from app.db import Db
from app.schemas.progress import LevelProgress, Progress, TopicProgress, WeekProgress


def get_progress(db: Db, user_id: str) -> Progress:
    topics = [
        TopicProgress.model_validate(row)
        for row in db.execute(
            """SELECT e.topic AS name, COUNT(*) FILTER (WHERE a.correct) AS correct,
                 COUNT(*) AS checked
               FROM attempts a JOIN exercises e ON e.id = a.exercise_id
               WHERE a.user_id = %s AND e.status = 'published'
               GROUP BY e.topic
               ORDER BY COUNT(*) FILTER (WHERE a.correct)::float / COUNT(*), COUNT(*) DESC,
                 e.topic""",
            [user_id],
        )
    ]
    levels = [
        LevelProgress.model_validate(row)
        for row in db.execute(
            """SELECT l.name, COUNT(e.id) AS total, COUNT(s.exercise_id) AS solved
               FROM unnest(array['Beginner', 'Intermediate', 'Advanced'])
                 WITH ORDINALITY AS l (name, position)
               LEFT JOIN exercises e ON e.level = l.name AND e.status = 'published'
               LEFT JOIN (SELECT DISTINCT exercise_id FROM attempts
                          WHERE user_id = %s AND correct) s ON s.exercise_id = e.id
               GROUP BY l.name, l.position ORDER BY l.position""",
            [user_id],
        )
    ]
    # A challenge counts in the week it was first solved.
    weeks = [
        WeekProgress.model_validate(row)
        for row in db.execute(
            """WITH solved AS (
                 SELECT date_trunc('week', MIN(a.created_at) AT TIME ZONE %(zone)s) AS week
                 FROM attempts a JOIN exercises e ON e.id = a.exercise_id
                 WHERE a.user_id = %(user)s AND a.correct AND e.status = 'published'
                 GROUP BY a.exercise_id
               )
               SELECT w.week::date AS start, COUNT(solved.week) AS solved
               FROM generate_series(
                 date_trunc('week', now() AT TIME ZONE %(zone)s) - interval '5 weeks',
                 date_trunc('week', now() AT TIME ZONE %(zone)s), interval '1 week') AS w (week)
               LEFT JOIN solved ON solved.week = w.week
               GROUP BY w.week ORDER BY w.week""",
            {"user": user_id, "zone": get_settings().time_zone},
        )
    ]
    return Progress(
        correct=sum(topic.correct for topic in topics),
        checked=sum(topic.checked for topic in topics),
        topics=topics,
        levels=levels,
        weeks=weeks,
    )
