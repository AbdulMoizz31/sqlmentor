from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.config import get_settings
from app.db import get_pool
from app.errors import add_error_handlers
from app.routers import challenges, databases, exercises, me, progress, queries, runs
from app.runner.manager import Runner
from app.runner.types import Limits


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    pool = get_pool()
    pool.open()  # connects in the background, so the server starts even if Supabase is down
    settings = get_settings()
    limits = Limits(
        timeout_seconds=settings.query_timeout_seconds,
        memory_mb=settings.query_memory_mb,
        rows=settings.query_row_limit,
        database_mb=settings.query_database_mb,
    )
    app.state.runner = Runner(settings.query_slots, limits, settings.data_dir / "tmp")
    yield
    await app.state.runner.close()
    pool.close()


app = FastAPI(title="SQLMentor", lifespan=lifespan)
add_error_handlers(app)
for module in (me, databases, runs, queries, challenges, progress, exercises):
    app.include_router(module.router)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
