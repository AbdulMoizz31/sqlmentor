from typing import Annotated

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.db import connect
from app.errors import ApiError
from app.runner.manager import Runner
from app.schemas.users import User
from app.security import user_id_from_token
from app.services import users

_bearer = HTTPBearer(auto_error=False)


def get_user_id(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
) -> str:
    if credentials is None:
        raise ApiError(401, "not_logged_in", "Log in to continue.")
    return user_id_from_token(credentials.credentials)


def get_current_user(user_id: Annotated[str, Depends(get_user_id)]) -> User:
    # The role comes from the database every time, never from the browser.
    with connect() as db:
        user = users.get_user(db, user_id)
    if user is None:
        raise ApiError(401, "not_logged_in", "Log in to continue.")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def require_admin(user: CurrentUser) -> User:
    if user.role != "admin":
        raise ApiError(403, "admins_only", "Only admins can do this.")
    return user


Admin = Annotated[User, Depends(require_admin)]


def get_runner(request: Request) -> Runner:
    return request.app.state.runner


SqlRunner = Annotated[Runner, Depends(get_runner)]
