from fastapi import APIRouter

from app.db import DbSession
from app.deps import CurrentUser
from app.schemas.users import ProfileUpdate, User
from app.services import users

router = APIRouter(prefix="/api/me", tags=["profile"])


@router.get("")
def read_profile(user: CurrentUser) -> User:
    return user


@router.patch("")
def update_profile(changes: ProfileUpdate, user: CurrentUser, db: DbSession) -> User:
    return users.rename_user(db, str(user.id), changes.name)
