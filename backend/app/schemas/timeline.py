from datetime import date, datetime
from uuid import UUID
from typing import List as TypingList
from narwhals import List
from pydantic import BaseModel, Field
from typing import List as TypingList
from narwhals import List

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
    confidence_interval_lower_days: float
    confidence_interval_upper_days: float
    confidence_level: float
    estimated_disposal_date_lower: date
    estimated_disposal_date_upper: date
    timeline_summary: str
    
class TimelinePredictionHistoryItem(BaseModel):
    id: UUID
    snapshot_date: date
    predicted_total_duration_days: float
    predicted_remaining_duration_days: float
    estimated_disposal_date: date
    confidence_interval_lower_days: float
    confidence_interval_upper_days: float
    confidence_level: float
    estimated_disposal_date_lower: date
    estimated_disposal_date_upper: date
    timeline_summary: str
    model_name: str
    model_version: str
    created_at: datetime


class TimelinePredictionHistoryResponse(BaseModel):
    case_id: UUID
    predictions: list[TimelinePredictionHistoryItem]

class TimelinePredictionDetailResponse(BaseModel):
    id: UUID
    case_id: UUID
    snapshot_date: date
    predicted_total_duration_days: float
    predicted_remaining_duration_days: float
    estimated_disposal_date: date
    confidence_interval_lower_days: float
    confidence_interval_upper_days: float
    confidence_level: float
    estimated_disposal_date_lower: date
    estimated_disposal_date_upper: date
    timeline_summary: str
    model_name: str
    model_version: str
    created_at: datetime