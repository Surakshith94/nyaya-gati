from datetime import date, datetime, timedelta, timezone

from sqlalchemy import desc
from sqlalchemy.orm import Session

from backend.app.models.case import Case
from backend.app.models.hearing import Hearing
from backend.app.models.timeline_prediction import TimelinePrediction
from backend.app.services.case_decision_service import CaseDecisionService
from backend.app.services.workflow_service import WorkflowOptimizationService


class DashboardService:
    def __init__(self):
        self.case_decision_service = CaseDecisionService()
        self.workflow_service = WorkflowOptimizationService()

    def get_judge_dashboard(self, db: Session) -> dict:
        cases = (
            db.query(Case)
            .filter(Case.status == "PENDING")
            .all()
        )

        prioritized_cases = []

        for case in cases:
            try:
                decision = self.case_decision_service.get_case_decision(
                    db=db,
                    case_id=case.id,
                )
            except ValueError:
                continue

            prediction = (
                db.query(TimelinePrediction)
                .filter(
                    TimelinePrediction.case_id == case.id
                )
                .order_by(
                    desc(TimelinePrediction.snapshot_date),
                    desc(TimelinePrediction.created_at),
                )
                .first()
            )

            prioritized_cases.append(
                {
                    "case_id": case.id,
                    "case_number": case.case_number,
                    "title": case.title,
                    "final_priority": decision["final_priority"],
                    "merit_score": decision["merit_score"],
                    "urgency_score": decision["urgency_score"],
                    "risk_level": decision["risk_level"],
                    "warnings": decision["warnings"],
                    "predicted_remaining_days": (
                        decision["predicted_remaining_days"]
                    ),
                    "estimated_disposal_date": (
                        prediction.estimated_disposal_date
                        if prediction
                        else None
                    ),
                    "confidence_interval_lower_days": (
                        prediction.confidence_interval_lower_days
                        if prediction
                        else None
                    ),
                    "confidence_interval_upper_days": (
                        prediction.confidence_interval_upper_days
                        if prediction
                        else None
                    ),
                    "recommended_action": (
                        decision["recommended_action"]
                    ),
                }
            )

        priority_order = {
            "CRITICAL": 0,
            "HIGH": 1,
            "MODERATE": 2,
            "LOW": 3,
        }

        risk_order = {
            "HIGH": 0,
            "MEDIUM": 1,
            "LOW": 2,
        }

        prioritized_cases.sort(
            key=lambda item: (
                priority_order.get(
                    item["final_priority"],
                    99,
                ),
                risk_order.get(
                    item["risk_level"],
                    99,
                ),
                -item["merit_score"],
                -item["urgency_score"],
            )
        )

        now = datetime.now(timezone.utc)
        today = date.today()

        upcoming_hearings = (
            db.query(Hearing)
            .filter(
                Hearing.hearing_date >= today,
                Hearing.status != "CANCELLED",
            )
            .order_by(
                Hearing.hearing_date.asc(),
                Hearing.scheduled_start.asc(),
            )
            .all()
        )

        hearing_items = []

        for hearing in upcoming_hearings:
            if hearing.scheduled_start is not None:
                scheduled_start = hearing.scheduled_start

                if scheduled_start.tzinfo is None:
                    scheduled_start = scheduled_start.replace(
                        tzinfo=timezone.utc
                    )

                if scheduled_start < now:
                    continue

            case = db.get(Case, hearing.case_id)

            if case is None:
                continue

            hearing_items.append(
                {
                    "hearing_id": hearing.id,
                    "case_id": hearing.case_id,
                    "case_number": case.case_number,
                    "title": case.title,
                    "hearing_date": hearing.hearing_date,
                    "scheduled_start": hearing.scheduled_start,
                    "duration_minutes": hearing.duration_minutes,
                    "courtroom_id": hearing.courtroom_id,
                    "judge_id": hearing.judge_id,
                    "hearing_type": hearing.hearing_type,
                    "status": hearing.status,
                }
            )

        return {
            "overview": {
                "total_cases": len(cases),
                "high_priority_cases": sum(
                    case["final_priority"]
                    in {"CRITICAL", "HIGH"}
                    for case in prioritized_cases
                ),
                "high_risk_cases": sum(
                    case["risk_level"] == "HIGH"
                    for case in prioritized_cases
                ),
                "upcoming_hearings": len(hearing_items),
            },
            "prioritized_cases": prioritized_cases,
            "upcoming_hearings": hearing_items,
        }