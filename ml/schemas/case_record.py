from datetime import date
from pydantic import BaseModel, ConfigDict


class CaseRecord(BaseModel):
    """
    Normalized representation of a real-world judicial case.

    This is the internal NYAYA-GATI data contract.
    It is independent of any particular external dataset.
    """

    model_config = ConfigDict(extra="allow")

    source: str
    source_record_id: str

    state: str | None = None
    district: str | None = None
    court: str | None = None

    case_number: str | None = None
    cnr: str | None = None
    cause_title: str | None = None

    case_type: str | None = None
    case_category: str | None = None
    civil_criminal: str | None = None

    registration_date: date | None = None
    next_hearing_date: date | None = None
    decision_date: date | None = None

    pending_since: date | None = None
    disposal_nature: str | None = None

    purpose: str | None = None
    party_name: str | None = None

    legal_text: str | None = None