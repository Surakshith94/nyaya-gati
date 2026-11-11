from backend.app.schemas.explanation import ExplanationFactor
from backend.app.schemas.merit import MeritScoreRequest
from backend.app.schemas.urgency import UrgencyScoreRequest
from backend.app.services.merit_service import MeritScoringService
from backend.app.services.urgency_service import UrgencyScoringService
from sqlalchemy.orm import Session

from backend.app.models.case import Case
from backend.app.models.explanation import CaseExplanation
from backend.app.services.timeline_service import TimelinePredictionService

class ExplanationService:
    def __init__(self):
        self.merit_service = MeritScoringService()
        self.urgency_service = UrgencyScoringService()

    def explain(
        self,
        merit_request: MeritScoreRequest,
        urgency_request: UrgencyScoreRequest,
    ) -> dict:
        merit_result = self.merit_service.score(merit_request)

        urgency_request = urgency_request.model_copy(
            update={"merit_score": merit_result["merit_score"]}
        )

        urgency_result = self.urgency_service.score(urgency_request)

        factors = [
            ExplanationFactor(
                feature="legal_relevance",
                value=merit_request.legal_relevance,
                contribution=round(
                    merit_request.legal_relevance * 0.30, 4
                ),
                explanation="Higher legal relevance increases merit.",
            ),
            ExplanationFactor(
                feature="factual_clarity",
                value=merit_request.factual_clarity,
                contribution=round(
                    merit_request.factual_clarity * 0.20, 4
                ),
                explanation="Clearer facts increase merit.",
            ),
            ExplanationFactor(
                feature="urgency",
                value=merit_request.urgency,
                contribution=round(
                    merit_request.urgency * 0.20, 4
                ),
                explanation="Higher urgency increases merit.",
            ),
            ExplanationFactor(
                feature="public_interest",
                value=merit_request.public_interest,
                contribution=round(
                    merit_request.public_interest * 0.15, 4
                ),
                explanation="Higher public interest increases merit.",
            ),
            ExplanationFactor(
                feature="procedural_completeness",
                value=merit_request.procedural_completeness,
                contribution=round(
                    merit_request.procedural_completeness * 0.15, 4
                ),
                explanation="Greater procedural completeness increases merit.",
            ),
        ]

        if urgency_result["priority"] == "CRITICAL":
            final_priority = "CRITICAL"
        elif (
            urgency_result["priority"] == "HIGH"
            or merit_result["decision"] == "HIGH_MERIT"
        ):
            final_priority = "HIGH"
        elif urgency_result["priority"] == "MODERATE":
            final_priority = "MODERATE"
        else:
            final_priority = "LOW"

        summary = (
            f"Final priority is {final_priority} with a "
            f"merit score of {merit_result['merit_score']:.2f} "
            f"and urgency score of {urgency_result['urgency_score']:.2f}."
        )

        return {
            "merit_score": merit_result["merit_score"],
            "urgency_score": urgency_result["urgency_score"],
            "final_priority": final_priority,
            "factors": factors,
            "summary": summary,
        }

    def explain_case(
        self,
        db: Session,
        case_id,
        merit_request: MeritScoreRequest,
        urgency_request: UrgencyScoreRequest,
    ) -> dict:
        case = db.get(Case, case_id)

        if case is None:
            raise ValueError("Case not found")

        result = self.explain(
            merit_request,
            urgency_request,
        )

        explanation = CaseExplanation(
            case_id=case_id,
            merit_score=result["merit_score"],
            urgency_score=result["urgency_score"],
            final_priority=result["final_priority"],
            summary=result["summary"],
        )

        db.add(explanation)
        db.commit()
        db.refresh(explanation)

        return {
            "id": str(explanation.id),
            "case_id": str(case_id),
            "merit_score": result["merit_score"],
            "urgency_score": result["urgency_score"],
            "final_priority": result["final_priority"],
            "factors": result["factors"],
            "summary": result["summary"],
            "created_at": explanation.created_at,
        }

    def explain_case_decision(
        self,
        db: Session,
        case_id,
    ) -> dict:
        from datetime import date

        from backend.app.models.prioritization import CasePrioritization
        from backend.app.models.timeline_prediction import TimelinePrediction
        from backend.app.services.early_warning_service import EarlyWarningService
        from backend.app.services.workflow_service import WorkflowOptimizationService
        from sqlalchemy import desc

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

        timeline_service = TimelinePredictionService()
        timeline_model_importance = (
            timeline_service.get_feature_importance()
        )

        today = date.today()
        case_age_days = max(
            0,
            (today - case.filing_date).days,
        )

        from backend.app.models.hearing import Hearing

        hearings = (
            db.query(Hearing)
            .filter(Hearing.case_id == case_id)
            .all()
        )

        hearing_count = len(hearings)

        if hearings:
            latest_hearing_date = max(
                hearing.hearing_date for hearing in hearings
            )
            days_since_last_hearing = max(
                0,
                (today - latest_hearing_date).days,
            )
        else:
            days_since_last_hearing = case_age_days

        early_warning_service = EarlyWarningService()

        warning_result = early_warning_service.assess(
            case_age_days=case_age_days,
            predicted_remaining_days=predicted_remaining_days,
            days_since_last_hearing=days_since_last_hearing,
            hearing_count=hearing_count,
        )

        workflow_service = WorkflowOptimizationService()

        workflow_result = workflow_service.recommend(
            final_priority=prioritization.final_priority,
            risk_level=warning_result["risk_level"],
            case_age_days=case_age_days,
            days_since_last_hearing=days_since_last_hearing,
            predicted_remaining_days=predicted_remaining_days,
            hearing_count=hearing_count,
        )

        factors = [
            ExplanationFactor(
                feature="merit_score",
                value=prioritization.merit_score,
                contribution=0.0,
                explanation=(
                    f"Merit score is {prioritization.merit_score:.2f}, "
                    f"resulting in {prioritization.merit_decision}."
                ),
            ),
            ExplanationFactor(
                feature="urgency_score",
                value=prioritization.urgency_score,
                contribution=0.0,
                explanation=(
                    f"Urgency score is {prioritization.urgency_score:.2f}, "
                    f"resulting in {prioritization.urgency_priority}."
                ),
            ),
            ExplanationFactor(
                feature="case_age_days",
                value=float(case_age_days),
                contribution=0.0,
                explanation=(
                    f"Case has been pending for {case_age_days} days."
                ),
            ),
            ExplanationFactor(
                feature="hearing_count",
                value=float(hearing_count),
                contribution=0.0,
                explanation=(
                    f"Case has {hearing_count} recorded hearing(s)."
                ),
            ),
            ExplanationFactor(
                feature="days_since_last_hearing",
                value=float(days_since_last_hearing),
                contribution=0.0,
                explanation=(
                    f"{days_since_last_hearing} days have passed "
                    f"since the latest hearing."
                ),
            ),
            ExplanationFactor(
                feature="predicted_remaining_days",
                value=float(predicted_remaining_days),
                contribution=0.0,
                explanation=(
                    f"Timeline ML predicts approximately "
                    f"{predicted_remaining_days:.2f} remaining days."
                ),
            ),
        ]

        warning_text = (
            "No early-warning indicators were triggered."
            if not warning_result["warnings"]
            else " ".join(warning_result["warnings"])
        )

        summary = (
            f"NYAYA-GATI assigned {prioritization.final_priority} priority "
            f"with a merit score of {prioritization.merit_score:.2f} "
            f"and urgency score of {prioritization.urgency_score:.2f}. "
            f"The predicted remaining duration is "
            f"{predicted_remaining_days:.2f} days. "
            f"Early-warning risk is {warning_result['risk_level']}. "
            f"Recommended workflow action is "
            f"{workflow_result['recommended_action']}. "
            f"{warning_text}"
        )

        return {
            "case_id": str(case_id),
            "merit_score": prioritization.merit_score,
            "urgency_score": prioritization.urgency_score,
            "final_priority": prioritization.final_priority,
            "risk_level": warning_result["risk_level"],
            "warnings": warning_result["warnings"],
            "recommended_action": workflow_result["recommended_action"],
            "workflow_reason": workflow_result["reason"],
            "predicted_remaining_days": round(
                predicted_remaining_days,
                2,
            ),
            "timeline_model_importance": timeline_model_importance,
            "factors": factors,
            "summary": summary,
        }