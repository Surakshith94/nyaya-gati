from datetime import date

from pydantic import BaseModel, Field


class SchedulingProposalRequest(BaseModel):
    start_date: date
    days: int = Field(default=5, ge=1, le=30)
    duration_minutes: int = Field(default=30, ge=5, le=480)
