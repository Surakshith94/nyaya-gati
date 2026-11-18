from uuid import UUID

from pydantic import BaseModel, Field


class CasePrioritizationRequest(BaseModel):
    legal_provisions: str | None = None
    legal_grounds: str | None = None
    legal_precedents: str | None = None

    factual_statement: str | None = None
    supporting_documents: str | None = None

    affected_people_count: int | None = Field(
        default=None,
        ge=0,
    )

    public_service_impact: bool | None = None
    public_safety_impact: bool | None = None
    public_resource_environment_impact: bool | None = None

    case_age_days: int = Field(ge=0)
    days_since_last_hearing: int = Field(ge=0)
    hearing_count: int = Field(ge=0)
    predicted_remaining_days: float = Field(ge=0)


class InternalCasePrioritizationRequest(BaseModel):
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