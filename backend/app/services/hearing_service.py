from datetime import date

from sqlalchemy.orm import Session

from backend.app.models.hearing import Hearing


class HearingService:
    def create_hearing(
        self,
        db: Session,
        case_id,
        hearing_date: date,
        hearing_type: str,
        status: str,
        outcome: str | None,
        notes: str | None,
    ) -> Hearing:
        hearing = Hearing(
            case_id=case_id,
            hearing_date=hearing_date,
            hearing_type=hearing_type,
            status=status,
            outcome=outcome,
            notes=notes,
        )

        db.add(hearing)
        db.commit()
        db.refresh(hearing)

        return hearing

    def get_hearing(
        self,
        db: Session,
        hearing_id,
    ) -> Hearing | None:
        return db.get(Hearing, hearing_id)

    def list_hearings_for_case(
        self,
        db: Session,
        case_id,
    ) -> list[Hearing]:
        return (
            db.query(Hearing)
            .filter(Hearing.case_id == case_id)
            .order_by(Hearing.hearing_date.asc())
            .all()
        )

    def update_hearing(
        self,
        db: Session,
        hearing: Hearing,
        hearing_date: date | None,
        hearing_type: str | None,
        status: str | None,
        outcome: str | None,
        notes: str | None,
    ) -> Hearing:
        if hearing_date is not None:
            hearing.hearing_date = hearing_date

        if hearing_type is not None:
            hearing.hearing_type = hearing_type

        if status is not None:
            hearing.status = status

        if outcome is not None:
            hearing.outcome = outcome

        if notes is not None:
            hearing.notes = notes

        db.commit()
        db.refresh(hearing)

        return hearing