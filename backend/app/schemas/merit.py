from pydantic import BaseModel, Field


class MeritScoreRequest(BaseModel):
    legal_relevance: float = Field(ge=0, le=1)
    factual_clarity: float = Field(ge=0, le=1)
    urgency: float = Field(ge=0, le=1)
    public_interest: float = Field(ge=0, le=1)
    procedural_completeness: float = Field(ge=0, le=1)


class MeritScoreResponse(BaseModel):
    merit_score: float
    decision: str