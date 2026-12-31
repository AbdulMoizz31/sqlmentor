from datetime import date

from pydantic import BaseModel


class TopicProgress(BaseModel):
    name: str
    correct: int
    checked: int


class LevelProgress(BaseModel):
    name: str
    solved: int
    total: int


class WeekProgress(BaseModel):
    start: date
    solved: int


class Progress(BaseModel):
    correct: int
    checked: int
    topics: list[TopicProgress]  # weakest first, only topics with a checked answer
    levels: list[LevelProgress]
    weeks: list[WeekProgress]  # the last six, oldest first
