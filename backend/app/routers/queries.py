from fastapi import APIRouter

from app.db import DbSession
from app.deps import CurrentUser
from app.schemas.queries import NewSavedQuery, SavedQuery, SavedQueryUpdate
from app.services import queries

router = APIRouter(prefix="/api/queries", tags=["saved queries"])


@router.get("")
def list_queries(user: CurrentUser, db: DbSession) -> list[SavedQuery]:
    return queries.list_queries(db, str(user.id))


@router.post("", status_code=201)
def save_query(new: NewSavedQuery, user: CurrentUser, db: DbSession) -> SavedQuery:
    return queries.save_query(db, str(user.id), new)


@router.get("/{query_id}")
def read_query(query_id: int, user: CurrentUser, db: DbSession) -> SavedQuery:
    return queries.get_query(db, str(user.id), query_id)


@router.patch("/{query_id}")
def update_query(
    query_id: int, changes: SavedQueryUpdate, user: CurrentUser, db: DbSession
) -> SavedQuery:
    return queries.update_query(db, str(user.id), query_id, changes)


@router.delete("/{query_id}", status_code=204)
def delete_query(query_id: int, user: CurrentUser, db: DbSession) -> None:
    queries.delete_query(db, str(user.id), query_id)
