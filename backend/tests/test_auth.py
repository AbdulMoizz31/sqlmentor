"""Login and role checks, without a real Supabase project."""

import time
from collections.abc import Iterator
from contextlib import nullcontext
from types import SimpleNamespace
from typing import Annotated
from uuid import uuid4

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

from app import deps, security
from app.config import Settings
from app.db import get_db
from app.deps import require_admin
from app.errors import add_error_handlers
from app.routers import me
from app.schemas.users import User
from app.services import users

URL = "https://test.supabase.co"
KEY = ec.generate_private_key(ec.SECP256R1())
USER_ID = str(uuid4())


def token(key: ec.EllipticCurvePrivateKey = KEY, **changes: object) -> str:
    claims = {
        "sub": USER_ID,
        "aud": "authenticated",
        "iss": f"{URL}/auth/v1",
        "exp": int(time.time()) + 60,
    }
    return jwt.encode(claims | changes, key, algorithm="ES256")


@pytest.fixture
def role() -> SimpleNamespace:
    return SimpleNamespace(value="student", exists=True)


@pytest.fixture
def client(monkeypatch: pytest.MonkeyPatch, role: SimpleNamespace) -> Iterator[TestClient]:
    settings = Settings(supabase_url=URL, supabase_secret_key="x", database_url="x")  # type: ignore[arg-type]
    keys = SimpleNamespace(get_signing_key_from_jwt=lambda _: SimpleNamespace(key=KEY.public_key()))
    monkeypatch.setattr(security, "get_settings", lambda: settings)
    monkeypatch.setattr(security, "_signing_keys", lambda: keys)
    monkeypatch.setattr(deps, "connect", nullcontext)

    def user(name: str = "Ayesha Khan") -> User:
        return User.model_validate(
            {
                "id": USER_ID,
                "name": name,
                "email": "a@b.edu",
                "role": role.value,
                "created_at": "2026-12-01T00:00:00Z",
            }
        )

    monkeypatch.setattr(users, "get_user", lambda _db, _id: user() if role.exists else None)
    monkeypatch.setattr(users, "rename_user", lambda _db, _id, name: user(name))

    app = FastAPI()
    add_error_handlers(app)
    app.include_router(me.router)
    app.dependency_overrides[get_db] = lambda: None

    @app.get("/api/admin-only")
    def admin_only(admin: Annotated[User, Depends(require_admin)]) -> str:
        return admin.role

    with TestClient(app) as test_client:
        yield test_client


def headers(value: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {value}"}


def test_valid_token_opens_the_profile(client: TestClient) -> None:
    response = client.get("/api/me", headers=headers(token()))
    assert response.status_code == 200
    assert response.json()["role"] == "student"


@pytest.mark.parametrize(
    "bad",
    [
        "nonsense",
        token(exp=int(time.time()) - 60),
        token(aud="anon"),
        token(iss="https://other.supabase.co/auth/v1"),
        token(ec.generate_private_key(ec.SECP256R1())),
        jwt.encode({"sub": USER_ID}, "a-shared-secret-that-is-long-enough", algorithm="HS256"),
        jwt.encode({"sub": USER_ID}, None, algorithm="none"),
    ],
    ids=["nonsense", "expired", "audience", "issuer", "wrong key", "HS256", "none"],
)
def test_bad_tokens_are_refused(client: TestClient, bad: str) -> None:
    response = client.get("/api/me", headers=headers(bad))
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "not_logged_in"


def test_slow_server_clock_is_explained(client: TestClient) -> None:
    from_the_future = token(iat=int(time.time()) + 3600)
    response = client.get("/api/me", headers=headers(from_the_future))
    assert response.status_code == 503
    assert response.json()["error"]["code"] == "wrong_clock"


def test_no_token_is_refused(client: TestClient) -> None:
    assert client.get("/api/me").status_code == 401


def test_deleted_account_is_refused(client: TestClient, role: SimpleNamespace) -> None:
    role.exists = False
    assert client.get("/api/me", headers=headers(token())).status_code == 401


def test_fr6_only_admins_pass_the_admin_check(client: TestClient, role: SimpleNamespace) -> None:
    assert client.get("/api/admin-only", headers=headers(token())).status_code == 403
    # A role inside the token changes nothing.
    fake = token(role="admin", user_metadata={"role": "admin"})
    assert client.get("/api/admin-only", headers=headers(fake)).status_code == 403
    role.value = "admin"
    assert client.get("/api/admin-only", headers=headers(token())).status_code == 200


def test_name_is_trimmed_and_checked(client: TestClient) -> None:
    good = client.patch("/api/me", headers=headers(token()), json={"name": "  Ayesha K  "})
    assert good.json()["name"] == "Ayesha K"
    for name in ("", "   ", "x" * 81):
        bad = client.patch("/api/me", headers=headers(token()), json={"name": name})
        assert bad.status_code == 422
        assert bad.json()["error"]["message"].startswith("name: ")
