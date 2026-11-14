from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel


class JudgeDashboardOverview(BaseModel):
    total_cases: int
    high_priority_cases: int
    high_risk_cases: int
    upcoming_hearings: int


class JudgeDashboardCase(BaseModel):
    case_id: UUID
    case_number: str
    title: str
    final_priority: str
    merit_score: float
    urgency_score: float
    risk_level: str
    warnings: list[str]
    predicted_remaining_days: float
    estimated_disposal_date: date | None
    confidence_interval_lower_days: float | None
    confidence_interval_upper_days: float | None
    recommended_action: str


class JudgeDashboardHearing(BaseModel):
    hearing_id: UUID
    case_id: UUID
    case_number: str
    title: str
    hearing_date: date
    scheduled_start: datetime | None
    duration_minutes: int
    courtroom_id: UUID | None
    judge_id: UUID | None
    hearing_type: str
    status: str


class JudgeDashboardResponse(BaseModel):
    overview: JudgeDashboardOverview
    prioritized_cases: list[JudgeDashboardCase]
    upcoming_hearings: list[JudgeDashboardHearing]