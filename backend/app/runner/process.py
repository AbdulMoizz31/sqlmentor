"""Starts one child process, reads its pipe and always cleans it up."""

import multiprocessing
import threading
import time
from pathlib import Path

from app.runner import child
from app.runner.types import Limits, Mode, RunResult, Status

# Windows only has spawn. Naming it keeps the behaviour the same on a Linux host.
_context = multiprocessing.get_context("spawn")

START_TIMEOUT_SECONDS = 15
CANCEL_CHECK_SECONDS = 0.05


def run_in_child(
    db_path: Path, sql: str, mode: Mode, limits: Limits, cancelled: threading.Event
) -> RunResult:
    """Block until the job ends. Call it from a worker thread, not the event loop."""
    reader, writer = _context.Pipe(duplex=False)
    # OS-1: every job gets a new process.
    process = _context.Process(
        target=child.main, args=(writer, str(db_path), sql, mode, limits), daemon=True
    )
    try:
        process.start()
        # Without this copy closed, the end of the pipe would never be seen.
        writer.close()

        rows: list[list[object]] = []
        deadline = time.monotonic() + START_TIMEOUT_SECONDS
        # OS-4: read while the child is running, so a full pipe cannot block both.
        while True:
            if cancelled.is_set():
                return RunResult(Status.CANCELLED)
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                return RunResult(
                    Status.TIMEOUT, error=f"Stopped after {limits.timeout_seconds:g} seconds."
                )
            if not reader.poll(min(remaining, CANCEL_CHECK_SECONDS)):
                continue
            message = reader.recv()
            if message == "ready":
                deadline = time.monotonic() + limits.timeout_seconds
            elif isinstance(message, RunResult):
                message.rows = rows if message.status is Status.OK else []
                return message
            else:
                rows.extend(message)
    except (EOFError, BrokenPipeError):
        return RunResult(Status.ERROR, error="The query stopped unexpectedly. Run it again.")
    finally:
        _clean_up(process)
        reader.close()
        writer.close()


def _clean_up(process: multiprocessing.process.BaseProcess) -> None:
    if process.pid is None:  # it never started
        return
    # A child that has sent its result needs a moment to exit by itself.
    process.join(timeout=0 if process.exitcode is not None else 0.5)
    if process.is_alive():
        process.kill()  # OS-7
    # OS-9: wait for the child, then release its handle, so nothing is left behind.
    process.join()
    process.close()
