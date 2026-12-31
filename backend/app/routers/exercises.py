from fastapi import APIRouter
from fastapi.concurrency import run_in_threadpool

from app.db import DbSession
from app.deps import Admin, SqlRunner
from app.schemas.exercises import AnswerTest, ExerciseDetail, ExerciseInput, ExerciseSummary
from app.schemas.queries import QueryResult
from app.services import exercises

router = APIRouter(prefix="/api/admin/exercises", tags=["admin"])


@router.get("")
def list_exercises(_admin: Admin, db: DbSession) -> list[ExerciseSummary]:
    return exercises.list_exercises(db)


@router.post("", status_code=201)
async def create_exercise(new: ExerciseInput, admin: Admin, runner: SqlRunner) -> ExerciseDetail:
    await exercises.check_can_save(runner, str(admin.id), new)
    return await run_in_threadpool(exercises.save_exercise, str(admin.id), None, new)


@router.post("/test")
async def test_answer(test: AnswerTest, admin: Admin, runner: SqlRunner) -> QueryResult:
    result = await exercises.run_on_sample(runner, str(admin.id), test.sample_name, test.sql)
    return QueryResult.model_validate(result, from_attributes=True)


@router.get("/{exercise_id}")
def read_exercise(exercise_id: int, _admin: Admin, db: DbSession) -> ExerciseDetail:
    return exercises.get_exercise(db, exercise_id)


@router.put("/{exercise_id}")
async def update_exercise(
    exercise_id: int, new: ExerciseInput, admin: Admin, runner: SqlRunner
) -> ExerciseDetail:
    await exercises.check_can_save(runner, str(admin.id), new)
    return await run_in_threadpool(exercises.save_exercise, str(admin.id), exercise_id, new)


@router.delete("/{exercise_id}", status_code=204)
def delete_exercise(exercise_id: int, _admin: Admin, db: DbSession) -> None:
    exercises.delete_exercise(db, exercise_id)
