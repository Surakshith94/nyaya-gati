from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


class CourtroomCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    court_name: str = Field(min_length=1, max_length=200)
    capacity: int = Field(default=1, ge=1)
    status: str = Field(default="AVAILABLE", max_length=50)


class CourtroomUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=100)
    court_name: str | None = Field(default=None, min_length=1, max_length=200)
    capacity: int | None = Field(default=None, ge=1)
    status: str | None = Field(default=None, max_length=50)


class CourtroomResponse(BaseModel):
    id: UUID
    name: str
    court_name: str
    capacity: int
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}
