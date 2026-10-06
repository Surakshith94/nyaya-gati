from datetime import date
from uuid import UUID

from pydantic import BaseModel, Field


class TimelinePredictionRequest(BaseModel):
    case_id: UUID
    case_type: str
    case_category: str
    case_nature: str

    case_age_days: int = Field(ge=0)
    hearing_count_so_far: int = Field(ge=0)
    days_since_last_hearing: int = Field(ge=0)
    has_hearings: int = Field(ge=0, le=1)

    snapshot_date: date


class TimelinePredictionResponse(BaseModel):
    predicted_total_duration_days: float
    predicted_remaining_duration_days: float
    estimated_disposal_date: date