"""Limits how many jobs run at once and keeps each student's changes safe."""

import asyncio
import logging
import tempfile
import threading
import time
import uuid
from collections.abc import Hashable
from dataclasses import dataclass, field
from enum import StrEnum
from pathlib import Path
from typing import Protocol

from app.runner.process import run_in_child
from app.runner.types import Limits, Mode, RunResult, Status

logger = logging.getLogger(__name__)

FINISHED_JOBS_KEPT = 500


class DatabaseFile(Protocol):
    """Where a student's database is stored. The runner only ever works on a copy."""

    @property
    def key(self) -> Hashable: ...

    async def load(self, destination: Path) -> None: ...

    async def save(self, source: Path) -> None: ...


class JobState(StrEnum):
    WAITING = "waiting"
    RUNNING = "running"
    FINISHED = "finished"


@dataclass(eq=False)
class Job:
    owner_id: str
    id: str = field(default_factory=lambda: uuid.uuid4().hex)
    state: JobState = JobState.WAITING
    result: RunResult | None = None
    # A problem outside the student's SQL, such as Storage being down.
    failure: Exception | None = None
    cancelled: threading.Event = field(default_factory=threading.Event)
    task: asyncio.Task[None] | None = None

    def ensure_finished(self) -> None:
        """A task cancelled before its first step never runs its own clean-up."""
        self.state = JobState.FINISHED
        self.result = self.result or RunResult(Status.CANCELLED)

    async def wait(self) -> RunResult:
        assert self.task is not None
        await asyncio.wait([self.task])
        assert self.result is not None
        if self.failure:
            raise self.failure
        return self.result


class Runner:
    def __init__(self, slots: int, limits: Limits, temp_dir: Path) -> None:
        self._limits = limits
        self._temp_dir = temp_dir
        self._slots = asyncio.Semaphore(slots)
        self._locks: dict[Hashable, tuple[asyncio.Lock, int]] = {}
        self._jobs: dict[str, Job] = {}
        temp_dir.mkdir(parents=True, exist_ok=True)

    def submit(
        self,
        owner_id: str,
        database: DatabaseFile,
        sql: str,
        mode: Mode = Mode.QUERY,
        job_id: str | None = None,
    ) -> Job:
        self._forget_old_jobs()
        job = Job(owner_id, job_id or uuid.uuid4().hex)
        if job.id in self._jobs:
            raise ValueError("This job id is already used.")
        self._jobs[job.id] = job
        job.task = asyncio.create_task(self._run(job, database, sql, mode))
        job.task.add_done_callback(lambda _: job.ensure_finished())
        return job

    def get(self, job_id: str, owner_id: str) -> Job | None:
        job = self._jobs.get(job_id)
        return job if job and job.owner_id == owner_id else None

    def jobs_ahead(self, job: Job) -> int:
        """OS-6: how many waiting jobs were submitted before this one."""
        if job.state is not JobState.WAITING:
            return 0
        waiting = [other for other in self._jobs.values() if other.state is JobState.WAITING]
        return waiting.index(job)

    def cancel(self, job: Job) -> None:
        job.cancelled.set()
        if job.state is JobState.WAITING and job.task:
            job.task.cancel()

    async def close(self) -> None:
        jobs = [job for job in self._jobs.values() if job.state is not JobState.FINISHED]
        for job in jobs:
            self.cancel(job)
        await asyncio.gather(*(job.wait() for job in jobs), return_exceptions=True)

    async def _run(self, job: Job, database: DatabaseFile, sql: str, mode: Mode) -> None:
        started = time.monotonic()
        try:
            job.result = await self._run_locked(job, database, sql, mode)
        except asyncio.CancelledError:
            job.result = RunResult(Status.CANCELLED)
        except Exception as error:
            job.failure = error
            job.result = RunResult(Status.ERROR, error="Something went wrong. Try again.")
        finally:
            job.state = JobState.FINISHED
            status = job.result.status if job.result else Status.CANCELLED
            logger.info("Job %s: %s in %.2f s", job.id, status, time.monotonic() - started)

    async def _run_locked(
        self, job: Job, database: DatabaseFile, sql: str, mode: Mode
    ) -> RunResult:
        # One job per database: two copies of the same file would lose one student change.
        lock = self._borrow_lock(database.key)
        try:
            async with lock:
                with tempfile.TemporaryDirectory(dir=self._temp_dir) as folder:
                    copy = Path(folder) / "student.sqlite"
                    # OS-5 waits for a slot; OS-8 releases it however this block ends.
                    async with self._slots:
                        job.state = JobState.RUNNING
                        await database.load(copy)
                        result = await asyncio.to_thread(
                            run_in_child, copy, sql, mode, self._limits, job.cancelled
                        )
                    # NFR-7: the stored file only changes after a successful run.
                    if result.status is Status.OK and result.modified:
                        await database.save(copy)
                    return result
        finally:
            self._return_lock(database.key)

    def _borrow_lock(self, key: Hashable) -> asyncio.Lock:
        lock, users = self._locks.get(key, (asyncio.Lock(), 0))
        self._locks[key] = (lock, users + 1)
        return lock

    def _return_lock(self, key: Hashable) -> None:
        lock, users = self._locks[key]
        if users == 1:
            del self._locks[key]
        else:
            self._locks[key] = (lock, users - 1)

    def _forget_old_jobs(self) -> None:
        finished = [job.id for job in self._jobs.values() if job.state is JobState.FINISHED]
        for job_id in finished[: max(0, len(finished) - FINISHED_JOBS_KEPT)]:
            del self._jobs[job_id]
