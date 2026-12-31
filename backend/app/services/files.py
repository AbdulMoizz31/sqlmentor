"""Connects the query runner to the students' files in Supabase Storage."""

import asyncio
import logging
import os
import shutil
from pathlib import Path
from uuid import uuid4

import httpx

from app.config import get_settings
from app.db import connect
from app.errors import ApiError
from app.services import storage
from app.services.samples import sample_path

logger = logging.getLogger(__name__)

CACHED_FILES = 200


def new_path(user_id: str) -> str:
    return f"{user_id}/{uuid4().hex}.sqlite"


def delete_quietly(paths: list[str | None]) -> None:
    """A file left behind does no harm, so it must not undo work that succeeded."""
    wanted = [path for path in paths if path]
    if not wanted:
        return
    try:
        storage.delete(wanted)
    except httpx.HTTPError:
        logger.exception("Could not delete %s old files", len(wanted))
    for path in wanted:
        _cached(path).unlink(missing_ok=True)


def _cached(path: str) -> Path:
    return get_settings().data_dir / "cache" / path.replace("/", "_")


def fetch(path: str, destination: Path) -> None:
    """Copy a stored file. Stored files never change, so a local copy stays correct."""
    cached = _cached(path)
    if not cached.exists():
        _remember(cached, storage.download(path))
    os.utime(cached)
    shutil.copyfile(cached, destination)


def _remember(cached: Path, content: bytes) -> None:
    cached.parent.mkdir(parents=True, exist_ok=True)
    # Written under another name first, so nobody reads half a file.
    partial = cached.with_name(uuid4().hex)
    partial.write_bytes(content)
    partial.replace(cached)
    by_age = sorted(cached.parent.glob("*.sqlite"), key=lambda file: file.stat().st_mtime)
    for old in by_age[:-CACHED_FILES]:
        old.unlink(missing_ok=True)


class StoredDatabase:
    """One student's database. Each change is saved as a new file."""

    def __init__(self, database_id: int, user_id: str) -> None:
        self.key = database_id
        self._user_id = user_id
        self._path = ""

    async def load(self, destination: Path) -> None:
        await asyncio.to_thread(self._load, destination)

    async def save(self, source: Path) -> None:
        await asyncio.to_thread(self._save, source)

    def _load(self, destination: Path) -> None:
        self._path = self._find_path()
        try:
            fetch(self._path, destination)
        except httpx.HTTPStatusError:
            # Undo, reset or delete may have replaced the file just after its path was read.
            newer = self._find_path()
            if newer == self._path:
                raise
            self._path = newer
            fetch(self._path, destination)

    def _find_path(self) -> str:
        with connect() as db:
            row = db.execute(
                "SELECT file_path FROM databases WHERE id = %s AND user_id = %s",
                [self.key, self._user_id],
            ).fetchone()
        if row is None:
            raise ApiError(404, "not_found", "This database does not exist.")
        return row["file_path"]

    def _save(self, source: Path) -> None:
        path = new_path(self._user_id)
        storage.upload(path, source.read_bytes())
        with connect() as db:
            # Matching the old path stops this from undoing a reset made in the meantime.
            row = db.execute(
                """UPDATE databases d
                   SET file_path = %s, previous_path = d.file_path, updated_at = now()
                   FROM (SELECT id, previous_path FROM databases WHERE id = %s) old
                   WHERE d.id = old.id AND d.user_id = %s AND d.file_path = %s
                   RETURNING old.previous_path""",
                [path, self.key, self._user_id, self._path],
            ).fetchone()
        if row is None:
            delete_quietly([path])
            raise ApiError(409, "changed", "This database changed while the query ran. Try again.")
        delete_quietly([row["previous_path"]])


class SampleFile:
    """A fresh copy of a sample, for challenges. Changes to it are thrown away (FR-33)."""

    def __init__(self, sample: str) -> None:
        # Every job has its own copy, so none has to wait for another.
        self.key = object()
        self._path = sample_path(sample)

    async def load(self, destination: Path) -> None:
        await asyncio.to_thread(fetch, self._path, destination)

    async def save(self, source: Path) -> None:
        pass


class NewFile:
    """An empty database for a script to fill. It is only uploaded if the script works."""

    def __init__(self, path: str) -> None:
        self.key = path

    async def load(self, destination: Path) -> None:
        await asyncio.to_thread(destination.touch)

    async def save(self, source: Path) -> None:
        await asyncio.to_thread(self._upload, source)

    def _upload(self, source: Path) -> None:
        storage.upload(self.key, source.read_bytes())
