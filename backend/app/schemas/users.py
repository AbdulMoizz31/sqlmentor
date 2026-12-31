from datetime import datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, StringConstraints

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]


class User(BaseModel):
    id: UUID
    name: str
    email: str
    role: Literal["student", "admin"]
    created_at: datetime


class ProfileUpdate(BaseModel):
    name: Name
