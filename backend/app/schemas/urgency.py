from pydantic import BaseModel, Field


class UrgencyScoreRequest(BaseModel):
    merit_score: float = Field(ge=0, le=1)
    case_age_days: int = Field(ge=0)
    days_since_last_hearing: int = Field(ge=0)
    hearing_count: int = Field(ge=0)
    predicted_remaining_days: float = Field(ge=0)


class UrgencyScoreResponse(BaseModel):
    urgency_score: float
    priority: str