from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


class PetitionCreateRequest(BaseModel):
    case_id: UUID
    petition_number: str = Field(min_length=1, max_length=50)
    petition_type: str = Field(min_length=1, max_length=100)
    title: str = Field(min_length=1, max_length=500)
    description: str | None = None


class PetitionUpdateRequest(BaseModel):
    petition_type: str | None = Field(
        default=None,
        min_length=1,
        max_length=100,
    )
    title: str | None = Field(
        default=None,
        min_length=1,
        max_length=500,
    )
    description: str | None = None
    status: str | None = Field(default=None, max_length=50)
    rejection_reason: str | None = None


class PetitionResponse(BaseModel):
    id: UUID
    case_id: UUID
    petition_number: str
    petition_type: str
    title: str
    description: str | None
    status: str
    rejection_reason: str | None
    resubmission_count: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}