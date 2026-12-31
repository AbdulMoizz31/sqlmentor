from functools import lru_cache
from pathlib import Path

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    """Read from environment variables, or from backend/.env (NFR-6)."""

    model_config = SettingsConfigDict(env_file=BACKEND_DIR / ".env", extra="ignore")

    supabase_url: str
    supabase_secret_key: SecretStr
    database_url: SecretStr
    # Only the seed script uses this.
    seed_password: SecretStr = SecretStr("")

    query_slots: int = Field(default=3, ge=1)
    query_timeout_seconds: float = Field(default=5, gt=0)
    query_memory_mb: int = Field(default=128, ge=8)
    query_row_limit: int = Field(default=500, ge=1)
    query_database_mb: int = Field(default=20, ge=1)
    data_dir: Path = BACKEND_DIR / "data"
    databases_per_user: int = Field(default=20, ge=1)
    saved_queries_per_user: int = Field(default=200, ge=1)
    # Decides when a week starts on the Progress page.
    time_zone: str = "Asia/Karachi"


@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]
