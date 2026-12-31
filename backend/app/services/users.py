from app.db import Db
from app.schemas.users import User

_COLUMNS = "id, name, email, role, created_at"


def get_user(db: Db, user_id: str) -> User | None:
    row = db.execute(f"SELECT {_COLUMNS} FROM users WHERE id = %s", [user_id]).fetchone()
    return User.model_validate(row) if row else None


def rename_user(db: Db, user_id: str, name: str) -> User:
    row = db.execute(
        f"UPDATE users SET name = %s WHERE id = %s RETURNING {_COLUMNS}", [name, user_id]
    ).fetchone()
    return User.model_validate(row)
