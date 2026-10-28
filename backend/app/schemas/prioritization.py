from uuid import UUID

from pydantic import BaseModel, Field


class CasePrioritizationRequest(BaseModel):
    legal_relevance: float = Field(ge=0, le=1)
    factual_clarity: float = Field(ge=0, le=1)
    urgency: float = Field(ge=0, le=1)
    public_interest: float = Field(ge=0, le=1)
    procedural_completeness: float = Field(ge=0, le=1)

    case_age_days: int = Field(ge=0)
    days_since_last_hearing: int = Field(ge=0)
    hearing_count: int = Field(ge=0)
    predicted_remaining_days: float = Field(ge=0)


class CasePrioritizationResponse(BaseModel):
    merit_score: float
    urgency_score: float
    merit_decision: str
    urgency_priority: str
    final_priority: str


class CasePrioritizationRecordResponse(BaseModel):
    case_id: UUID
    merit_score: float
    urgency_score: float
    merit_decision: str
    urgency_priority: str
    final_priority: str