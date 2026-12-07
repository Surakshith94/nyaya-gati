from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel


class LitigantCaseSummary(BaseModel):
    id: UUID
    case_number: str
    title: str
    case_type: str
    category: str | None = None
    description: str | None = None
    status: str
    filing_date: date | None
    updated_at: datetime | None = None
    assigned_lawyer_username: str | None = None

    predicted_remaining_duration_days: float | None
    estimated_disposal_date: date | None

    confidence_interval_lower_days: float | None
    confidence_interval_upper_days: float | None
    confidence_level: float | None



class LitigantHearingSummary(BaseModel):
    id: UUID
    case_id: UUID
    case_number: str

    hearing_date: date
    scheduled_start: datetime | None
    duration_minutes: int

    hearing_type: str
    status: str

    courtroom_name: str | None
    judge_username: str | None


class LitigantDashboardOverview(BaseModel):
    total_cases: int
    upcoming_hearings: int


class LitigantDashboardResponse(BaseModel):
    overview: LitigantDashboardOverview
    cases: list[LitigantCaseSummary]
    upcoming_hearings: list[LitigantHearingSummary]