from uuid import UUID

from pydantic import BaseModel, Field


class FrivolousCaseAssessmentResponse(BaseModel):
    case_id: UUID
    frivolous_probability: float = Field(ge=0.0, le=1.0)
    classification: str
    review_required: bool
    human_oversight_required: bool
    explanation: str
    model: str