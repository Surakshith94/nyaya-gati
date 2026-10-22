
from pydantic import BaseModel, Field


class FairnessAuditRequest(BaseModel):
    protected_positive_rate: float = Field(ge=0.0, le=1.0)
    reference_positive_rate: float = Field(ge=0.0, le=1.0)


class FairnessAuditResponse(BaseModel):
    disparate_impact: float
    alert: bool