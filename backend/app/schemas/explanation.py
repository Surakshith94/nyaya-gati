from pydantic import BaseModel


class ExplanationFactor(BaseModel):
    feature: str
    value: float
    contribution: float
    explanation: str


class CaseExplanationResponse(BaseModel):
    merit_score: float
    urgency_score: float
    final_priority: str
    factors: list[ExplanationFactor]
    summary: str