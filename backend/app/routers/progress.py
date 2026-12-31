from fastapi import APIRouter

from app.db import DbSession
from app.deps import CurrentUser
from app.schemas.progress import Progress
from app.services import progress

router = APIRouter(prefix="/api/progress", tags=["progress"])


@router.get("")
def read_progress(user: CurrentUser, db: DbSession) -> Progress:
    return progress.get_progress(db, str(user.id))
