from datetime import date

from sqlalchemy import desc
from sqlalchemy.orm import Session

from backend.app.models.case import Case
from backend.app.models.hearing import Hearing
from backend.app.models.prioritization import CasePrioritization
from backend.app.models.timeline_prediction import TimelinePrediction
from backend.app.services.early_warning_service import EarlyWarningService
from backend.app.services.workflow_service import WorkflowOptimizationService


class CaseDecisionService:
    def __init__(self):
        self.early_warning_service = EarlyWarningService()
        self.workflow_service = WorkflowOptimizationService()

    def get_case_decision(self, db: Session, case_id) -> dict:
        case = db.get(Case, case_id)

        if case is None:
            raise ValueError("Case not found")

        prioritization = (
            db.query(CasePrioritization)
            .filter(CasePrioritization.case_id == case_id)
            .order_by(desc(CasePrioritization.created_at))
            .first()
        )

        if prioritization is None:
            raise ValueError("No prioritization found for case")

        timeline = (
            db.query(TimelinePrediction)
            .filter(TimelinePrediction.case_id == case_id)
            .order_by(
                desc(TimelinePrediction.snapshot_date),
                desc(TimelinePrediction.created_at),
            )
            .first()
        )

        predicted_remaining_days = (
            timeline.predicted_remaining_duration_days
            if timeline is not None
            else 0.0
        )

        today = date.today()

        effective_filing_date = (
            case.filing_date
            or (
                case.created_at.date()
                if getattr(case, "created_at", None) is not None
                else today
            )
        )

        case_age_days = max(
            0,
            (today - effective_filing_date).days,
        )

        hearings = (
            db.query(Hearing)
            .filter(Hearing.case_id == case_id)
            .all()
        )

        hearing_count = len(hearings)

        valid_hearing_dates = [
            hearing.hearing_date
            for hearing in hearings
            if hearing.hearing_date is not None
        ]

        if valid_hearing_dates:
            latest_hearing_date = max(valid_hearing_dates)

            days_since_last_hearing = max(
                0,
                (today - latest_hearing_date).days,
            )
        else:
            days_since_last_hearing = case_age_days

        warning_result = self.early_warning_service.assess(
            case_age_days=case_age_days,
            predicted_remaining_days=predicted_remaining_days,
            days_since_last_hearing=days_since_last_hearing,
            hearing_count=hearing_count,
        )

        workflow_result = self.workflow_service.recommend(
            final_priority=prioritization.final_priority,
            risk_level=warning_result["risk_level"],
            case_age_days=case_age_days,
            days_since_last_hearing=days_since_last_hearing,
            predicted_remaining_days=predicted_remaining_days,
            hearing_count=hearing_count,
        )

        return {
            "case_id": str(case_id),
            "case_age_days": case_age_days,
            "hearing_count": hearing_count,
            "days_since_last_hearing": days_since_last_hearing,
            "merit_score": prioritization.merit_score,
            "urgency_score": prioritization.urgency_score,
            "merit_decision": prioritization.merit_decision,
            "urgency_priority": prioritization.urgency_priority,
            "final_priority": prioritization.final_priority,
            "predicted_remaining_days": round(
                predicted_remaining_days,
                2,
            ),
            "risk_level": warning_result["risk_level"],
            "warnings": warning_result["warnings"],
            "recommended_action": workflow_result["recommended_action"],
            "workflow_reason": workflow_result["reason"],
        }