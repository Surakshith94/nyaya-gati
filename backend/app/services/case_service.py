from datetime import date, datetime
from uuid import UUID, uuid4

from sqlalchemy.orm import Session

from backend.app.models.case import Case
from backend.app.models.hearing import Hearing


class CaseService:

    def generate_case_number(self, db: Session, case_type: str) -> str:
        prefix_type = "CRIM" if str(case_type).upper() == "CRIMINAL" else "CIV"
        year = datetime.utcnow().year
        base_prefix = f"NG-{prefix_type}-{year}-"
        existing_count = (
            db.query(Case)
            .filter(Case.case_number.like(f"{base_prefix}%"))
            .count()
        )
        seq = existing_count + 1
        candidate = f"{base_prefix}{seq:04d}"
        while db.query(Case).filter(Case.case_number == candidate).first() is not None:
            seq += 1
            candidate = f"{base_prefix}{seq:04d}"
        return candidate

    def create_case(
        self,
        db: Session,
        case_number: str | None,
        title: str,
        case_type: str,
        category: str | None,
        description: str | None,
        filing_date: date | None,
        status: str,
        litigant_id: UUID | None = None,
        lawyer_id: UUID | None = None,
    ) -> Case:
        resolved_case_number = (
            case_number.strip()
            if case_number and case_number.strip()
            else self.generate_case_number(db=db, case_type=case_type)
        )
        if str(case_type or "").strip().upper() == "CRIMINAL" and str(case_number or "").upper().startswith("NG-CIV-"):
            case_number = "NG-CRIM-" + str(case_number)[7:]
        case = Case(
            case_number=resolved_case_number,
            title=title,
            case_type=case_type,
            category=category,
            description=description,
            filing_date=filing_date,
            status=status,
            litigant_id=litigant_id,
            lawyer_id=lawyer_id,
        )

        db.add(case)
        db.commit()
        db.refresh(case)

        return case

    def get_case(
        self,
        db: Session,
        case_id,
    ) -> Case | None:
        return db.get(Case, case_id)

    def list_cases(
        self,
        db: Session,
    ) -> list[Case]:
        return (
            db.query(Case)
            .order_by(Case.created_at.desc())
            .all()
        )

    def update_case(
        self,
        db: Session,
        case: Case,
        title: str | None,
        case_type: str | None,
        category: str | None,
        description: str | None,
        filing_date: date | None,
        status: str | None,
        litigant_id: UUID | None = None,
        lawyer_id: UUID | None = None,
    ) -> Case:
        if title is not None:
            case.title = title

        if case_type is not None:
            case.case_type = case_type

        if category is not None:
            case.category = category

        if description is not None:
            case.description = description

        if filing_date is not None:
            case.filing_date = filing_date

        if status is not None:
            case.status = status

        if litigant_id is not None:
            case.litigant_id = litigant_id

        if lawyer_id is not None:
            case.lawyer_id = lawyer_id

        db.commit()
        db.refresh(case)

        return case

    def get_case_history(
        self,
        db: Session,
        case_id,
    ):
        case = self.get_case(
            db=db,
            case_id=case_id,
        )

        if case is None:
            return None

        hearings = (
            db.query(Hearing)
            .filter(Hearing.case_id == case_id)
            .order_by(Hearing.hearing_date.asc())
            .all()
        )

        return case, hearings