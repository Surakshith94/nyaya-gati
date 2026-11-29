from datetime import date, datetime, time, timedelta, timezone
from pathlib import Path

from sqlalchemy.orm import Session

from backend.app.models.case import Case
from backend.app.models.courtroom import Courtroom
from backend.app.models.hearing import Hearing
from backend.app.models.user import User
from backend.app.services.workflow_service import WorkflowOptimizationService

from ml.scheduling.environment import SchedulingAction, SchedulingState
from ml.scheduling.q_learning import QLearningScheduler


class SchedulingService:
    DEFAULT_START_HOUR = 10
    DEFAULT_END_HOUR = 17
    DEFAULT_DURATION_MINUTES = 30

    def __init__(self):
        self.workflow_service = WorkflowOptimizationService()

        self.rl_model_path = Path(
            "ml/models/scheduling/q_learning_scheduler.pkl"
        )
        self.rl_scheduler = self._load_rl_scheduler()

    def _load_rl_scheduler(self) -> QLearningScheduler | None:
        """
        Load the persisted RL scheduler.

        RL is optional. If the model is missing, invalid, or empty,
        the deterministic scheduling algorithm remains active.
        """
        if not self.rl_model_path.exists():
            return None

        try:
            scheduler = QLearningScheduler.load(self.rl_model_path)

            if scheduler.learned_state_count == 0:
                return None

            return scheduler

        except (
            OSError,
            ValueError,
            EOFError,
            AttributeError,
            TypeError,
        ):
            return None

    def _case_queue(self, db: Session) -> list[dict]:
        cases = (
            db.query(Case)
            .filter(Case.status.notin_(["REJECTED", "DISPOSED", "CLOSED"]))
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
        """
        Hard scheduling constraints.

        RL is never allowed to bypass these checks.
        """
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

            # Same case cannot have overlapping hearings.
            if hearing.case_id == case_id:
                return False

            # Same courtroom cannot have overlapping hearings.
            if hearing.courtroom_id == courtroom_id:
                return False

            # Same judge cannot have overlapping hearings.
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
                    courtroom_workload.get(
                        hearing.courtroom_id,
                        0,
                    )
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
        Calculate projected combined resource load.
        """
        projected_judge_load = (
            judge_workload.get(judge_id, 0)
            + duration_minutes
        )

        projected_courtroom_load = (
            courtroom_workload.get(courtroom_id, 0)
            + duration_minutes
        )

        return (
            projected_judge_load
            + projected_courtroom_load
        )

    def _select_rl_resources(
        self,
        *,
        case: dict,
        slot: datetime,
        duration_minutes: int,
        courtrooms: list[Courtroom],
        judges: list[User],
        hearings: list[Hearing],
        judge_workload: dict,
        courtroom_workload: dict,
    ) -> tuple[Courtroom, User] | None:
        """
        Select resources using the trained RL policy.

        IMPORTANT:
        RL only chooses from candidates that already satisfy all
        deterministic scheduling constraints.

        If the current state has no learned Q-values, RL is skipped
        and the deterministic scheduler is used as the safe fallback.
        """

        if self.rl_scheduler is None:
            return None

        valid_candidates = []

        for courtroom_index, courtroom in enumerate(courtrooms):
            for judge_index, judge in enumerate(judges):
                if not self._is_available(
                    case_id=case["case_id"],
                    start=slot,
                    duration_minutes=duration_minutes,
                    courtroom_id=courtroom.id,
                    judge_id=judge.id,
                    hearings=hearings,
                ):
                    continue

                valid_candidates.append(
                    (
                        courtroom_index,
                        judge_index,
                        courtroom,
                        judge,
                    )
                )

        if not valid_candidates:
            return None

        slot_index = (
            (
                (slot.hour - self.DEFAULT_START_HOUR) * 60
                + slot.minute
            )
            // duration_minutes
        )

        state = SchedulingState(
            priority=float(case["queue_score"]),
            case_age_days=float(
                case["case_age_days"]
            ),
            predicted_remaining_days=float(
                case["predicted_remaining_days"]
            ),
            hearing_count=int(
                case["hearing_count"]
            ),
            judge_workload_minutes=min(
                judge_workload.values(),
                default=0,
            ),
            courtroom_workload_minutes=min(
                courtroom_workload.values(),
                default=0,
            ),
            slot_index=slot_index,
        )

        actions = [
            SchedulingAction(
                slot_index=slot_index,
                judge_index=judge_index,
                courtroom_index=courtroom_index,
            )
            for (
                courtroom_index,
                judge_index,
                _,
                _,
            ) in valid_candidates
        ]

        # Never allow an unseen/unlearned RL state to make a
        # production scheduling decision. Fall back to the
        # deterministic workload-based scheduler instead.
        if not self.rl_scheduler.has_learned_actions(
            state=state,
            actions=actions,
        ):
            return None

        try:
            action = self.rl_scheduler.choose_action(
                state=state,
                actions=actions,
            )
        except (KeyError, ValueError, TypeError):
            return None

        for candidate in valid_candidates:
            (
                courtroom_index,
                judge_index,
                courtroom,
                judge,
            ) = candidate

            if (
                action.courtroom_index
                == courtroom_index
                and action.judge_index
                == judge_index
            ):
                return courtroom, judge

        return None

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

    def _select_rl_resources(
        self,
        *,
        case: dict,
        slot: datetime,
        duration_minutes: int,
        courtrooms: list[Courtroom],
        judges: list[User],
        hearings: list[Hearing],
        judge_workload: dict,
        courtroom_workload: dict,
    ) -> tuple[Courtroom, User] | None:
        """
        Select resources using the trained RL policy.

        IMPORTANT:
        RL only chooses from candidates that already satisfy all
        deterministic scheduling constraints.
        """
        if self.rl_scheduler is None:
            return None

        valid_candidates = []

        for courtroom_index, courtroom in enumerate(courtrooms):
            for judge_index, judge in enumerate(judges):
                if not self._is_available(
                    case_id=case["case_id"],
                    start=slot,
                    duration_minutes=duration_minutes,
                    courtroom_id=courtroom.id,
                    judge_id=judge.id,
                    hearings=hearings,
                ):
                    continue

                valid_candidates.append(
                    (
                        courtroom_index,
                        judge_index,
                        courtroom,
                        judge,
                    )
                )

        if not valid_candidates:
            return None

        slot_index = (
            (
                (slot.hour - self.DEFAULT_START_HOUR) * 60
                + slot.minute
            )
            // duration_minutes
        )

        state = SchedulingState(
            priority=float(case["queue_score"]),
            case_age_days=float(
                case["case_age_days"]
            ),
            predicted_remaining_days=float(
                case["predicted_remaining_days"]
            ),
            hearing_count=int(
                case["hearing_count"]
            ),
            judge_workload_minutes=min(
                judge_workload.values(),
                default=0,
            ),
            courtroom_workload_minutes=min(
                courtroom_workload.values(),
                default=0,
            ),
            slot_index=slot_index,
        )

        actions = [
            SchedulingAction(
                slot_index=slot_index,
                judge_index=judge_index,
                courtroom_index=courtroom_index,
            )
            for (
                courtroom_index,
                judge_index,
                _,
                _,
            ) in valid_candidates
        ]

        try:
            action = self.rl_scheduler.choose_action(
                state=state,
                actions=actions,
            )
        except (KeyError, ValueError, TypeError):
            return None

        for candidate in valid_candidates:
            (
                courtroom_index,
                judge_index,
                courtroom,
                judge,
            ) = candidate

            if (
                action.courtroom_index
                == courtroom_index
                and action.judge_index
                == judge_index
            ):
                return courtroom, judge

        return None

    def _select_resources(
        self,
        *,
        case: dict,
        slot: datetime,
        duration_minutes: int,
        courtrooms: list[Courtroom],
        judges: list[User],
        hearings: list[Hearing],
        judge_workload: dict,
        courtroom_workload: dict,
    ) -> tuple[Courtroom, User] | None:
        """
        Select scheduling resources.

        RL is preferred when a trained policy is available.
        Deterministic workload-based scheduling remains the
        safety fallback.
        """
        rl_selection = self._select_rl_resources(
            case=case,
            slot=slot,
            duration_minutes=duration_minutes,
            courtrooms=courtrooms,
            judges=judges,
            hearings=hearings,
            judge_workload=judge_workload,
            courtroom_workload=courtroom_workload,
        )

        if rl_selection is not None:
            return rl_selection

        best_pair: tuple[Courtroom, User] | None = None
        best_score: tuple[float, float] | None = None

        for courtroom in courtrooms:
            for judge in judges:
                if not self._is_available(
                    case_id=case["case_id"],
                    start=slot,
                    duration_minutes=duration_minutes,
                    courtroom_id=courtroom.id,
                    judge_id=judge.id,
                    hearings=hearings,
                ):
                    continue

                score = (
                    float(judge_workload.get(judge.id, 0)),
                    float(courtroom_workload.get(courtroom.id, 0)),
                )
                if best_score is None or score < best_score:
                    best_score = score
                    best_pair = (courtroom, judge)

        return best_pair

    def propose_schedule(
        self,
        db: Session,
        *,
        start_date: date,
        days: int = 5,
        duration_minutes: int = DEFAULT_DURATION_MINUTES,
    ) -> list[dict]:
        if days < 1 or days > 30:
            raise ValueError(
                "days must be between 1 and 30"
            )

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
            raise ValueError(
                "No available courtrooms found"
            )

        if not judges:
            raise ValueError(
                "No active judges found"
            )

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
                    (
                        judge_workload,
                        courtroom_workload,
                    ) = self._resource_workloads(
                        hearings=hearings,
                    )

                    selected_resources = (
                        self._select_resources(
                            case=case,
                            slot=slot,
                            duration_minutes=duration_minutes,
                            courtrooms=courtrooms,
                            judges=judges,
                            hearings=hearings,
                            judge_workload=judge_workload,
                            courtroom_workload=courtroom_workload,
                        )
                    )

                    if selected_resources is not None:
                        courtroom, judge = (
                            selected_resources
                        )

                        assignments.append(
                            {
                                "case_id": case["case_id"],
                                "case_number": case["case_number"],
                                "title": case["title"],
                                "queue_score": case[
                                    "queue_score"
                                ],
                                "priority": case[
                                    "final_priority"
                                ],
                                "risk_level": case[
                                    "risk_level"
                                ],
                                "courtroom_id": str(
                                    courtroom.id
                                ),
                                "courtroom": courtroom.name,
                                "judge_id": str(
                                    judge.id
                                ),
                                "judge": judge.username,
                                "scheduled_start": (
                                    slot.isoformat()
                                ),
                                "duration_minutes": (
                                    duration_minutes
                                ),
                            }
                        )

                        # Temporary in-memory hearing.
                        # This reserves the proposed slot for the
                        # remainder of this proposal calculation.
                        hearings.append(
                            Hearing(
                                case_id=case["case_id"],
                                scheduled_start=slot,
                                duration_minutes=(
                                    duration_minutes
                                ),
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
                        "queue_score": case[
                            "queue_score"
                        ],
                        "priority": case[
                            "final_priority"
                        ],
                        "risk_level": case[
                            "risk_level"
                        ],
                        "courtroom_id": None,
                        "courtroom": None,
                        "judge_id": None,
                        "judge": None,
                        "scheduled_start": None,
                        "duration_minutes": (
                            duration_minutes
                        ),
                    }
                )

        return assignments