from datetime import date, datetime, timedelta, timezone

from sqlalchemy.orm import Session

from backend.app.models.case import Case
from backend.app.models.courtroom import Courtroom
from backend.app.models.hearing import Hearing
from backend.app.models.timeline_prediction import TimelinePrediction
from backend.app.models.user import User
from backend.app.services.timeline_service import TimelinePredictionService


class HearingSchedulingError(ValueError):
    """Raised when a hearing violates scheduling constraints."""


class HearingService:
    
    timeline_service = TimelinePredictionService()
    def _validate_scheduling(
        self,
        db: Session,
        *,
        case_id,
        scheduled_start: datetime | None,
        duration_minutes: int,
        courtroom_id,
        judge_id,
        exclude_hearing_id=None,
    ) -> None:
        # 1. Case must exist.
        if db.get(Case, case_id) is None:
            raise HearingSchedulingError("Case not found")

        # Unscheduled hearings are allowed for backward compatibility.
        if scheduled_start is None:
            return

        # Normalize timezone-aware comparison.
        if scheduled_start.tzinfo is None:
            scheduled_start = scheduled_start.replace(tzinfo=timezone.utc)

        now = datetime.now(timezone.utc)
        if scheduled_start < now:
            raise HearingSchedulingError(
                "Hearing cannot be scheduled in the past"
            )

        if duration_minutes < 5 or duration_minutes > 480:
            raise HearingSchedulingError(
                "Hearing duration must be between 5 and 480 minutes"
            )

        if courtroom_id is None:
            raise HearingSchedulingError(
                "A courtroom is required for scheduled hearings"
            )

        if judge_id is None:
            raise HearingSchedulingError(
                "A judge is required for scheduled hearings"
            )

        # 2. Courtroom must exist and be available.
        courtroom = db.get(Courtroom, courtroom_id)
        if courtroom is None:
            raise HearingSchedulingError("Courtroom not found")

        if courtroom.status != "AVAILABLE":
            raise HearingSchedulingError(
                f"Courtroom is not available: {courtroom.status}"
            )

        # 3. Judge must exist, be active, and have JUDGE role.
        judge = db.get(User, judge_id)
        if judge is None:
            raise HearingSchedulingError("Judge not found")

        if not judge.is_active:
            raise HearingSchedulingError("Judge is not active")

        if judge.role != "JUDGE":
            raise HearingSchedulingError(
                "Selected user is not a judge"
            )

        # 4. Calculate requested time interval.
        requested_end = scheduled_start + timedelta(
            minutes=duration_minutes
        )

        # 5. Check all scheduled hearings for overlap.
        query = db.query(Hearing).filter(
            Hearing.scheduled_start.is_not(None),
            Hearing.status != "CANCELLED",
        )

        if exclude_hearing_id is not None:
            query = query.filter(Hearing.id != exclude_hearing_id)

        existing_hearings = query.all()

        for existing in existing_hearings:
            existing_start = existing.scheduled_start

            if existing_start is None:
                continue

            if existing_start.tzinfo is None:
                existing_start = existing_start.replace(
                    tzinfo=timezone.utc
                )

            existing_end = existing_start + __import__(
                "datetime"
            ).timedelta(minutes=existing.duration_minutes)

            overlaps = (
                scheduled_start < existing_end
                and requested_end > existing_start
            )

            if not overlaps:
                continue

            if existing.courtroom_id == courtroom_id:
                raise HearingSchedulingError(
                    "Courtroom conflict: the selected courtroom "
                    "already has an overlapping hearing"
                )

            if existing.judge_id == judge_id:
                raise HearingSchedulingError(
                    "Judge conflict: the selected judge "
                    "already has an overlapping hearing"
                )
                
    def _recalculate_timeline_after_outcome(
        self,
        db: Session,
        hearing: Hearing,
    ) -> TimelinePrediction:
        case = db.get(Case, hearing.case_id)

        if case is None:
            raise ValueError("Case not found")

        hearings = (
            db.query(Hearing)
            .filter(Hearing.case_id == case.id)
            .order_by(Hearing.hearing_date.asc())
            .all()
        )

        today = date.today()

        if case.filing_date is not None:
            case_age_days = max(
                0,
                (today - case.filing_date).days,
            )
        else:
            case_age_days = 0

        hearing_count = len(hearings)

        latest_hearing_date = max(
            (item.hearing_date for item in hearings),
            default=None,
        )

        if latest_hearing_date is None:
            days_since_last_hearing = 0
        else:
            days_since_last_hearing = max(
                0,
                (today - latest_hearing_date).days,
            )

        prediction = self.timeline_service.predict(
            case_type=case.case_type,
            case_category=case.category or "GENERAL",
            case_nature="REGULAR",
            case_age_days=case_age_days,
            hearing_count_so_far=hearing_count,
            days_since_last_hearing=days_since_last_hearing,
            has_hearings=1 if hearing_count > 0 else 0,
            snapshot_date=today,
        )

        timeline_prediction = TimelinePrediction(
            case_id=case.id,
            snapshot_date=today,
            predicted_total_duration_days=prediction[
                "predicted_total_duration_days"
            ],
            predicted_remaining_duration_days=prediction[
                "predicted_remaining_duration_days"
            ],
            estimated_disposal_date=prediction[
                "estimated_disposal_date"
            ],
            confidence_interval_lower_days=prediction[
                "confidence_interval_lower_days"
            ],
            confidence_interval_upper_days=prediction[
                "confidence_interval_upper_days"
            ],
            confidence_level=prediction[
                "confidence_level"
            ],
            estimated_disposal_date_lower=prediction[
                "estimated_disposal_date_lower"
            ],
            estimated_disposal_date_upper=prediction[
                "estimated_disposal_date_upper"
            ],
            model_name="ncltm_timeline_gb_absolute_error",
            model_version="1.0",
        )

        db.add(timeline_prediction)

        return timeline_prediction

    def create_hearing(
        self,
        db: Session,
        case_id,
        hearing_date: date,
        hearing_type: str,
        status: str,
        outcome: str | None,
        notes: str | None,
        scheduled_start: datetime | None,
        duration_minutes: int,
        courtroom_id,
        judge_id,
    ) -> Hearing:
        self._validate_scheduling(
            db,
            case_id=case_id,
            scheduled_start=scheduled_start,
            duration_minutes=duration_minutes,
            courtroom_id=courtroom_id,
            judge_id=judge_id,
        )

        hearing = Hearing(
            case_id=case_id,
            hearing_date=hearing_date,
            hearing_type=hearing_type,
            status=status,
            outcome=outcome,
            notes=notes,
            scheduled_start=scheduled_start,
            duration_minutes=duration_minutes,
            courtroom_id=courtroom_id,
            judge_id=judge_id,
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
            .order_by(
                Hearing.hearing_date.asc(),
                Hearing.scheduled_start.asc(),
            )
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
        scheduled_start: datetime | None,
        duration_minutes: int | None,
        courtroom_id,
        judge_id,
    ) -> Hearing:
        new_hearing_date = (
            hearing_date
            if hearing_date is not None
            else hearing.hearing_date
        )
        new_scheduled_start = (
            scheduled_start
            if scheduled_start is not None
            else hearing.scheduled_start
        )
        new_duration = (
            duration_minutes
            if duration_minutes is not None
            else hearing.duration_minutes
        )
        new_courtroom_id = (
            courtroom_id
            if courtroom_id is not None
            else hearing.courtroom_id
        )
        new_judge_id = (
            judge_id
            if judge_id is not None
            else hearing.judge_id
        )

        self._validate_scheduling(
            db,
            case_id=hearing.case_id,
            scheduled_start=new_scheduled_start,
            duration_minutes=new_duration,
            courtroom_id=new_courtroom_id,
            judge_id=new_judge_id,
            exclude_hearing_id=hearing.id,
        )
        
        outcome_recorded = (
            not hearing.outcome
            and outcome is not None
            and bool(outcome.strip())
        )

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

        if scheduled_start is not None:
            hearing.scheduled_start = scheduled_start

        if duration_minutes is not None:
            hearing.duration_minutes = duration_minutes

        if courtroom_id is not None:
            hearing.courtroom_id = courtroom_id

        if judge_id is not None:
            hearing.judge_id = judge_id
            
        if outcome_recorded:
            self._recalculate_timeline_after_outcome(
                db=db,
                hearing=hearing,
            )

        db.commit()
        db.refresh(hearing)

        return hearing
