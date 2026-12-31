import shutil
import sqlite3
from dataclasses import dataclass
from pathlib import Path

import pytest

SAMPLES = Path(__file__).parent.parent / "seeds" / "samples"


@dataclass
class LocalFile:
    """Stands in for Supabase Storage in the tests."""

    path: Path

    @property
    def key(self) -> Path:
        return self.path

    async def load(self, destination: Path) -> None:
        shutil.copyfile(self.path, destination)

    async def save(self, source: Path) -> None:
        shutil.copyfile(source, self.path)

    def scalar(self, sql: str) -> object:
        db = sqlite3.connect(self.path)
        try:
            return db.execute(sql).fetchone()[0]
        finally:
            db.close()


def make_campus(path: Path) -> LocalFile:
    db = sqlite3.connect(path)
    db.executescript((SAMPLES / "campus.sql").read_text(encoding="utf-8"))
    db.close()
    return LocalFile(path)


@pytest.fixture
def campus(tmp_path: Path) -> LocalFile:
    return make_campus(tmp_path / "campus.sqlite")
