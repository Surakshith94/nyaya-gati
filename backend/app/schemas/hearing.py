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
    scheduled_start: datetime | None = None
    duration_minutes: int = Field(default=30, ge=5, le=480)
    courtroom_id: UUID | None = None
    judge_id: UUID | None = None


class HearingUpdateRequest(BaseModel):
    hearing_date: date | None = None
    hearing_type: str | None = Field(default=None, min_length=1, max_length=100)
    status: str | None = Field(default=None, max_length=50)
    outcome: str | None = None
    notes: str | None = None
    scheduled_start: datetime | None = None
    duration_minutes: int | None = Field(default=None, ge=5, le=480)
    courtroom_id: UUID | None = None
    judge_id: UUID | None = None

class HearingResponse(BaseModel):
    id: UUID
    case_id: UUID
    hearing_date: date
    hearing_type: str
    status: str
    outcome: str | None
    notes: str | None
    created_at: datetime
    scheduled_start: datetime | None
    duration_minutes: int
    courtroom_id: UUID | None
    judge_id: UUID | None
    model_config = {"from_attributes": True}