from pydantic import BaseModel


class ExplanationFactor(BaseModel):
    feature: str
    value: float
    contribution: float
    explanation: str


from datetime import datetime
from pydantic import BaseModel


class ExplanationFactor(BaseModel):
    feature: str
    value: float
    contribution: float
    explanation: str


class CaseExplanationResponse(BaseModel):
    id: str | None = None
    case_id: str | None = None
    merit_score: float
    urgency_score: float
    final_priority: str
    factors: list[ExplanationFactor]
    summary: str
    created_at: datetime | None = None