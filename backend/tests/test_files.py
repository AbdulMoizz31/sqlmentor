from pathlib import Path

import httpx
import pytest

from app.errors import ApiError
from app.services import files
from app.services.files import StoredDatabase


def missing_file() -> httpx.HTTPStatusError:
    request = httpx.Request("GET", "https://storage.test")
    return httpx.HTTPStatusError("gone", request=request, response=httpx.Response(400))


def load(monkeypatch: pytest.MonkeyPatch, paths: list[str | None]) -> list[str]:
    """Each lookup gives the next path. Only "new" is still in Storage."""
    asked: list[str] = []

    def find_path(_self: StoredDatabase) -> str:
        path = paths.pop(0)
        if path is None:
            raise ApiError(404, "not_found", "This database does not exist.")
        return path

    def fetch(path: str, _destination: Path) -> None:
        asked.append(path)
        if path != "new":
            raise missing_file()

    monkeypatch.setattr(StoredDatabase, "_find_path", find_path)
    monkeypatch.setattr(files, "fetch", fetch)
    StoredDatabase(1, "student")._load(Path("copy"))
    return asked


def test_a_file_replaced_during_the_read_is_looked_up_again(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    assert load(monkeypatch, ["old", "new"]) == ["old", "new"]


def test_a_database_deleted_during_the_read_is_a_404(monkeypatch: pytest.MonkeyPatch) -> None:
    with pytest.raises(ApiError) as error:
        load(monkeypatch, ["old", None])
    assert error.value.status == 404


def test_a_real_storage_problem_is_not_hidden(monkeypatch: pytest.MonkeyPatch) -> None:
    with pytest.raises(httpx.HTTPStatusError):
        load(monkeypatch, ["old", "old"])
