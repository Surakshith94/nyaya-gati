from datetime import date, datetime, time, timedelta, timezone

from sqlalchemy.orm import Session

from backend.app.models.case import Case
from backend.app.models.courtroom import Courtroom
from backend.app.models.hearing import Hearing
from backend.app.models.user import User
from backend.app.services.workflow_service import WorkflowOptimizationService


class SchedulingService:
    DEFAULT_START_HOUR = 10
    DEFAULT_END_HOUR = 17
    DEFAULT_DURATION_MINUTES = 30

    def __init__(self):
        self.workflow_service = WorkflowOptimizationService()

    def _case_queue(self, db: Session) -> list[dict]:
        cases = (
            db.query(Case)
            .filter(Case.status == "PENDING")
            .all()
        )

        queue_cases = []

        for case in cases:
            try:
                decision = self._get_case_decision(db, case)
            except ValueError:
                continue

            queue_cases.append(decision)

        return self.workflow_service.rank_queue(
            cases=queue_cases,
        )

    def _get_case_decision(
        self,
        db: Session,
        case: Case,
    ) -> dict:
        from backend.app.services.case_decision_service import (
            CaseDecisionService,
        )

        decision_service = CaseDecisionService()
        decision = decision_service.get_case_decision(
            db=db,
            case_id=case.id,
        )

        return {
            "case_id": str(case.id),
            "case_number": case.case_number,
            "title": case.title,
            "merit_score": decision["merit_score"],
            "urgency_score": decision["urgency_score"],
            "final_priority": decision["final_priority"],
            "risk_level": decision["risk_level"],
            "case_age_days": decision["case_age_days"],
            "hearing_count": decision["hearing_count"],
            "days_since_last_hearing": decision[
                "days_since_last_hearing"
            ],
            "predicted_remaining_days": decision[
                "predicted_remaining_days"
            ],
        }

    def _overlaps(
        self,
        start: datetime,
        duration_minutes: int,
        existing_start: datetime | None,
        existing_duration_minutes: int,
    ) -> bool:
        if existing_start is None:
            return False

        if existing_start.tzinfo is None:
            existing_start = existing_start.replace(
                tzinfo=timezone.utc
            )

        requested_end = start + timedelta(
            minutes=duration_minutes
        )
        existing_end = existing_start + timedelta(
            minutes=existing_duration_minutes
        )

        return (
            start < existing_end
            and requested_end > existing_start
        )

    def _is_available(
        self,
        *,
        case_id,
        start: datetime,
        duration_minutes: int,
        courtroom_id,
        judge_id,
        hearings: list[Hearing],
    ) -> bool:
        for hearing in hearings:
            if hearing.status == "CANCELLED":
                continue

            if not self._overlaps(
                start,
                duration_minutes,
                hearing.scheduled_start,
                hearing.duration_minutes,
            ):
                continue

            if hearing.case_id == case_id:
                return False

            if hearing.courtroom_id == courtroom_id:
                return False

            if hearing.judge_id == judge_id:
                return False

        return True

    def _resource_workloads(
        self,
        *,
        hearings: list[Hearing],
    ) -> tuple[dict, dict]:
        """
        Calculate current workload for each judge and courtroom.

        Workload is measured as total scheduled hearing minutes.
        Cancelled hearings and hearings without the relevant resource
        assignment are ignored.
        """
        judge_workload: dict = {}
        courtroom_workload: dict = {}

        for hearing in hearings:
            if hearing.status == "CANCELLED":
                continue

            duration = hearing.duration_minutes or 0

            if hearing.judge_id is not None:
                judge_workload[hearing.judge_id] = (
                    judge_workload.get(hearing.judge_id, 0)
                    + duration
                )

            if hearing.courtroom_id is not None:
                courtroom_workload[hearing.courtroom_id] = (
                    courtroom_workload.get(hearing.courtroom_id, 0)
                    + duration
                )

        return judge_workload, courtroom_workload

    def _resource_load_score(
        self,
        *,
        judge_id,
        courtroom_id,
        judge_workload: dict,
        courtroom_workload: dict,
        duration_minutes: int,
    ) -> int:
        """
        Calculate the projected combined resource load if this
        judge/courtroom pair receives the hearing.
        """
        projected_judge_load = (
            judge_workload.get(judge_id, 0)
            + duration_minutes
        )

        projected_courtroom_load = (
            courtroom_workload.get(courtroom_id, 0)
            + duration_minutes
        )

        return projected_judge_load + projected_courtroom_load

    def _select_best_resources(
        self,
        *,
        case_id,
        start: datetime,
        duration_minutes: int,
        courtrooms: list[Courtroom],
        judges: list[User],
        hearings: list[Hearing],
        judge_workload: dict,
        courtroom_workload: dict,
    ) -> tuple[Courtroom, User] | None:
        """
        Select the valid courtroom/judge combination with the
        lowest projected combined workload.

        Tie-breaking is deterministic by courtroom name and
        judge username.
        """
        candidates = []

        for courtroom in courtrooms:
            for judge in judges:
                if not self._is_available(
                    case_id=case_id,
                    start=start,
                    duration_minutes=duration_minutes,
                    courtroom_id=courtroom.id,
                    judge_id=judge.id,
                    hearings=hearings,
                ):
                    continue

                load_score = self._resource_load_score(
                    judge_id=judge.id,
                    courtroom_id=courtroom.id,
                    judge_workload=judge_workload,
                    courtroom_workload=courtroom_workload,
                    duration_minutes=duration_minutes,
                )

                candidates.append(
                    (
                        load_score,
                        courtroom.name,
                        judge.username,
                        courtroom,
                        judge,
                    )
                )

        if not candidates:
            return None

        _, _, _, courtroom, judge = min(
            candidates,
            key=lambda candidate: (
                candidate[0],
                candidate[1],
                candidate[2],
            ),
        )

        return courtroom, judge

    def _first_valid_slot(
        self,
        *,
        current_date: date,
        duration_minutes: int,
    ) -> datetime:
        slot = datetime.combine(
            current_date,
            time(self.DEFAULT_START_HOUR, 0),
            tzinfo=timezone.utc,
        )

        now = datetime.now(timezone.utc)

        if current_date == now.date() and slot < now:
            minute = (
                (now.minute // duration_minutes) + 1
            ) * duration_minutes

            slot = now.replace(
                second=0,
                microsecond=0,
            )

            slot += timedelta(
                minutes=minute - now.minute
            )

            if slot < datetime.combine(
                current_date,
                time(self.DEFAULT_START_HOUR, 0),
                tzinfo=timezone.utc,
            ):
                slot = datetime.combine(
                    current_date,
                    time(self.DEFAULT_START_HOUR, 0),
                    tzinfo=timezone.utc,
                )

        return slot

    def propose_schedule(
        self,
        db: Session,
        *,
        start_date: date,
        days: int = 5,
        duration_minutes: int = DEFAULT_DURATION_MINUTES,
    ) -> list[dict]:
        if days < 1 or days > 30:
            raise ValueError("days must be between 1 and 30")

        if duration_minutes < 5 or duration_minutes > 480:
            raise ValueError(
                "duration_minutes must be between 5 and 480"
            )

        courtrooms = (
            db.query(Courtroom)
            .filter(Courtroom.status == "AVAILABLE")
            .order_by(Courtroom.name.asc())
            .all()
        )

        judges = (
            db.query(User)
            .filter(
                User.role == "JUDGE",
                User.is_active.is_(True),
            )
            .order_by(User.username.asc())
            .all()
        )

        if not courtrooms:
            raise ValueError("No available courtrooms found")

        if not judges:
            raise ValueError("No active judges found")

        hearings = (
            db.query(Hearing)
            .filter(
                Hearing.scheduled_start.is_not(None),
                Hearing.status != "CANCELLED",
            )
            .all()
        )

        ranked_cases = self._case_queue(db)
        assignments = []

        for case in ranked_cases:
            scheduled = False

            for day_offset in range(days):
                current_date = (
                    start_date
                    + timedelta(days=day_offset)
                )

                if current_date.weekday() >= 5:
                    continue

                slot = self._first_valid_slot(
                    current_date=current_date,
                    duration_minutes=duration_minutes,
                )

                end_of_day = datetime.combine(
                    current_date,
                    time(self.DEFAULT_END_HOUR, 0),
                    tzinfo=timezone.utc,
                )

                while (
                    slot + timedelta(
                        minutes=duration_minutes
                    )
                    <= end_of_day
                ):
                    judge_workload, courtroom_workload = (
                        self._resource_workloads(
                            hearings=hearings,
                        )
                    )

                    selected_resources = (
                        self._select_best_resources(
                            case_id=case["case_id"],
                            start=slot,
                            duration_minutes=duration_minutes,
                            courtrooms=courtrooms,
                            judges=judges,
                            hearings=hearings,
                            judge_workload=judge_workload,
                            courtroom_workload=courtroom_workload,
                        )
                    )

                    if selected_resources is not None:
                        courtroom, judge = selected_resources

                        assignments.append(
                            {
                                "case_id": case["case_id"],
                                "case_number": case["case_number"],
                                "title": case["title"],
                                "queue_score": case["queue_score"],
                                "priority": case["final_priority"],
                                "risk_level": case["risk_level"],
                                "courtroom_id": str(
                                    courtroom.id
                                ),
                                "courtroom": courtroom.name,
                                "judge_id": str(judge.id),
                                "judge": judge.username,
                                "scheduled_start": slot.isoformat(),
                                "duration_minutes": duration_minutes,
                            }
                        )

                        hearings.append(
                            Hearing(
                                case_id=case["case_id"],
                                scheduled_start=slot,
                                duration_minutes=duration_minutes,
                                courtroom_id=courtroom.id,
                                judge_id=judge.id,
                                status="SCHEDULED",
                            )
                        )

                        scheduled = True
                        break

                    slot += timedelta(
                        minutes=duration_minutes
                    )

                if scheduled:
                    break

            if not scheduled:
                assignments.append(
                    {
                        "case_id": case["case_id"],
                        "case_number": case["case_number"],
                        "title": case["title"],
                        "queue_score": case["queue_score"],
                        "priority": case["final_priority"],
                        "risk_level": case["risk_level"],
                        "courtroom_id": None,
                        "courtroom": None,
                        "judge_id": None,
                        "judge": None,
                        "scheduled_start": None,
                        "duration_minutes": duration_minutes,
                    }
                )

        return assignments