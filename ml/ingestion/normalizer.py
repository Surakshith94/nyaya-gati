from datetime import datetime

from ml.schemas.case_record import CaseRecord


def parse_date(value):
    if value is None or value == "":
        return None

    if isinstance(value, datetime):
        return value.date()

    if hasattr(value, "date"):
        return value.date()

    for fmt in ("%d/%m/%Y", "%Y-%m-%d", "%d-%m-%Y"):
        try:
            return datetime.strptime(str(value), fmt).date()
        except ValueError:
            continue

    return None


def normalize_case(record: dict, source: str) -> CaseRecord:
    return CaseRecord(
        source=source,
        source_record_id=str(
            record.get("CNR")
            or record.get("cnr")
            or record.get("case_id")
            or record.get("doc_id")
            or ""
        ),
        state=record.get("State") or record.get("state"),
        district=record.get("District") or record.get("district"),
        court=(
            record.get("Establishment")
            or record.get("Court")
            or record.get("court")
        ),
        case_number=record.get("Case Number") or record.get("case_number"),
        cnr=record.get("CNR") or record.get("cnr"),
        cause_title=(
            record.get("Cause Title")
            or record.get("cause_title")
            or record.get("title")
        ),
        case_type=record.get("case_type"),
        case_category=record.get("case_category"),
        civil_criminal=record.get("civil_criminal"),
        registration_date=parse_date(
            record.get("Registration Date")
            or record.get("registration_date")
        ),
        next_hearing_date=parse_date(
            record.get("Next Date")
            or record.get("next_hearing_date")
        ),
        decision_date=parse_date(
            record.get("Date of Decision")
            or record.get("decision_date")
        ),
        pending_since=parse_date(
            record.get("Pending Since")
            or record.get("pending_since")
        ),
        disposal_nature=(
            record.get("Disposal Nature")
            or record.get("disposal_nature")
        ),
        purpose=record.get("Purpose Name") or record.get("purpose"),
        party_name=record.get("Party Name") or record.get("party_name"),
        legal_text=record.get("legal_text"),
    )