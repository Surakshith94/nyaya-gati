from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field
from backend.app.schemas.prioritization import CasePrioritizationResponse


class PetitionCreateRequest(BaseModel):
    case_id: UUID
    petition_number: str = Field(min_length=1, max_length=50)
    petition_type: str = Field(min_length=1, max_length=100)
    title: str = Field(min_length=1, max_length=500)
    description: str | None = None


class PetitionIntakeRequest(PetitionCreateRequest):
    legal_provisions: str | None = None
    legal_grounds: str | None = None
    legal_precedents: str | None = None

    factual_statement: str | None = None
    supporting_documents: str | None = None

    affected_people_count: int | None = Field(default=None, ge=0)
    public_service_impact: bool | None = None
    public_safety_impact: bool | None = None
    public_resource_environment_impact: bool | None = None


class PetitionUpdateRequest(BaseModel):
    petition_type: str | None = Field(
        default=None,
        min_length=1,
        max_length=100,
    )
    title: str | None = Field(
        default=None,
        min_length=1,
        max_length=500,
    )
    description: str | None = None
    status: str | None = Field(default=None, max_length=50)
    rejection_reason: str | None = None


class PetitionResponse(BaseModel):
    id: UUID
    case_id: UUID
    petition_number: str
    petition_type: str
    title: str
    description: str | None
    status: str
    rejection_reason: str | None
    resubmission_count: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class PetitionIntakeResponse(BaseModel):
    petition: PetitionResponse
    prioritization: CasePrioritizationResponse

    model_config = {"from_attributes": True}