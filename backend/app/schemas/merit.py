from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class MeritScoreRequest(BaseModel):
    legal_relevance: float = Field(ge=0, le=1)
    factual_clarity: float = Field(ge=0, le=1)
    urgency: float = Field(ge=0, le=1)
    public_interest: float = Field(ge=0, le=1)
    procedural_completeness: float = Field(ge=0, le=1)


class MeritScoreResponse(BaseModel):
    merit_score: float
    decision: str


class CaseMeritScoreResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    case_id: UUID
    legal_relevance: float
    factual_clarity: float
    urgency: float
    public_interest: float
    procedural_completeness: float
    merit_score: float
    decision: str
    created_at: datetime
