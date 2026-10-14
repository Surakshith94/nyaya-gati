from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, Field


class HearingCreateRequest(BaseModel):
    case_id: UUID
    hearing_date: date
    hearing_type: str = Field(min_length=1, max_length=100)
    status: str = Field(default="SCHEDULED", max_length=50)
    outcome: str | None = None
    notes: str | None = None


class HearingUpdateRequest(BaseModel):
    hearing_date: date | None = None
    hearing_type: str | None = Field(default=None, min_length=1, max_length=100)
    status: str | None = Field(default=None, max_length=50)
    outcome: str | None = None
    notes: str | None = None


class HearingResponse(BaseModel):
    id: UUID
    case_id: UUID
    hearing_date: date
    hearing_type: str
    status: str
    outcome: str | None
    notes: str | None
    created_at: datetime

    model_config = {"from_attributes": True}