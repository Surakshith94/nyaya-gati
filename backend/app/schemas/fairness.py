from pydantic import BaseModel, Field


class FairnessAuditRequest(BaseModel):
    protected_positive_rate: float = Field(ge=0.0, le=1.0)
    reference_positive_rate: float = Field(ge=0.0, le=1.0)


class FairnessAuditResponse(BaseModel):
    disparate_impact: float
    alert: bool


class DemographicGroupRequest(BaseModel):
    group_name: str = Field(min_length=1, max_length=100)
    sample_count: int = Field(ge=1)
    positive_count: int = Field(ge=0)

    @property
    def positive_rate(self) -> float:
        return self.positive_count / self.sample_count


class DemographicFairnessRequest(BaseModel):
    groups: list[DemographicGroupRequest] = Field(min_length=2)


class DemographicGroupResponse(BaseModel):
    group_name: str
    sample_count: int
    positive_count: int
    positive_rate: float
    disparate_impact: float
    alert: bool


class DemographicFairnessResponse(BaseModel):
    reference_group: str
    groups: list[DemographicGroupResponse]
    overall_alert: bool
