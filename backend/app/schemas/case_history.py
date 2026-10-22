from datetime import date
from uuid import UUID

from pydantic import BaseModel


class CaseHistoryHearing(BaseModel):
    hearing_id: UUID
    hearing_date: date
    hearing_type: str
    status: str
    outcome: str | None
    notes: str | None


class CaseHistoryResponse(BaseModel):
    case_id: UUID
    case_number: str
    case_title: str
    case_type: str
    hearings: list[CaseHistoryHearing]