from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, Field
from enum import Enum

class CaseType(str,Enum):
    CIVIL = "CIVIL"
    CRIMINAL = "CRIMINAL"

class CaseCreateRequest(BaseModel):
    case_number: str | None = Field(default=None, max_length=50)
    title: str = Field(min_length=1, max_length=500)
    case_type: CaseType
    category: str | None = Field(default=None, max_length=100)
    description: str | None = None
    filing_date: date | None = None
    status: str = Field(default="PENDING", max_length=50)
    litigant_id: UUID | None = None
    lawyer_id: UUID | None = None

class CaseUpdateRequest(BaseModel):
    title: str | None = Field(default=None, max_length=500)
    case_type: CaseType | None = None
    category: str | None = Field(default=None, max_length=100)
    description: str | None = None
    filing_date: date | None = None
    status: str | None = Field(default=None, max_length=50)
    litigant_id: UUID | None = None
    lawyer_id: UUID | None = None

class CaseResponse(BaseModel):
    id: UUID
    case_number: str
    title: str
    case_type: str
    category: str | None
    description: str | None
    filing_date: date | None
    status: str
    created_at: datetime
    updated_at: datetime