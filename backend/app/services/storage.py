"""Reads and writes SQLite files in the private Supabase Storage bucket."""

from functools import lru_cache

import httpx

from app.config import get_settings

BUCKET = "databases"


@lru_cache
def supabase_admin() -> httpx.Client:
    """A client that can reach everything. Only the server may use it."""
    settings = get_settings()
    key = settings.supabase_secret_key.get_secret_value()
    return httpx.Client(
        base_url=settings.supabase_url,
        headers={"apikey": key, "Authorization": f"Bearer {key}"},
        timeout=30,
    )


def upload(path: str, content: bytes, replace: bool = False) -> None:
    supabase_admin().post(
        f"/storage/v1/object/{BUCKET}/{path}",
        content=content,
        headers={
            "Content-Type": "application/octet-stream",
            "x-upsert": "true" if replace else "false",
        },
    ).raise_for_status()


def download(path: str) -> bytes:
    response = supabase_admin().get(f"/storage/v1/object/authenticated/{BUCKET}/{path}")
    return response.raise_for_status().content


def copy(source: str, destination: str) -> None:
    supabase_admin().post(
        "/storage/v1/object/copy",
        json={"bucketId": BUCKET, "sourceKey": source, "destinationKey": destination},
    ).raise_for_status()


def delete(paths: list[str]) -> None:
    supabase_admin().request(
        "DELETE", f"/storage/v1/object/{BUCKET}", json={"prefixes": paths}
    ).raise_for_status()
