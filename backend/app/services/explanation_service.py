from backend.app.schemas.explanation import ExplanationFactor
from backend.app.schemas.merit import MeritScoreRequest
from backend.app.schemas.urgency import UrgencyScoreRequest
from backend.app.services.merit_service import MeritScoringService
from backend.app.services.urgency_service import UrgencyScoringService
from backend.app.services.case_decision_service import CaseDecisionService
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
        decision_service = CaseDecisionService()
        decision = decision_service.get_case_decision(db, case_id)

        timeline_service = TimelinePredictionService()
        timeline_model_importance = (
            timeline_service.get_feature_importance()
        )

        factors = [
            ExplanationFactor(
                feature="merit_score",
                value=decision["merit_score"],
                contribution=0.0,
                explanation=(
                    f"Merit score is {decision['merit_score']:.2f}, "
                    f"resulting in {decision['merit_decision']}."
                ),
            ),
            ExplanationFactor(
                feature="urgency_score",
                value=decision["urgency_score"],
                contribution=0.0,
                explanation=(
                    f"Urgency score is {decision['urgency_score']:.2f}, "
                    f"resulting in {decision['urgency_priority']}."
                ),
            ),
            ExplanationFactor(
                feature="case_age_days",
                value=float(decision["case_age_days"]),
                contribution=0.0,
                explanation=(
                    f"Case has been pending for "
                    f"{decision['case_age_days']} days."
                ),
            ),
            ExplanationFactor(
                feature="hearing_count",
                value=float(decision["hearing_count"]),
                contribution=0.0,
                explanation=(
                    f"Case has {decision['hearing_count']} "
                    f"recorded hearing(s)."
                ),
            ),
            ExplanationFactor(
                feature="days_since_last_hearing",
                value=float(decision["days_since_last_hearing"]),
                contribution=0.0,
                explanation=(
                    f"{decision['days_since_last_hearing']} days have "
                    f"passed since the latest hearing."
                ),
            ),
            ExplanationFactor(
                feature="predicted_remaining_days",
                value=float(decision["predicted_remaining_days"]),
                contribution=0.0,
                explanation=(
                    "Timeline ML predicts approximately "
                    f"{decision['predicted_remaining_days']:.2f} "
                    "remaining days."
                ),
            ),
        ]

        warning_text = (
            "No early-warning indicators were triggered."
            if not decision["warnings"]
            else " ".join(decision["warnings"])
        )

        summary = (
            f"NYAYA-GATI assigned {decision['final_priority']} priority "
            f"with a merit score of {decision['merit_score']:.2f} "
            f"and urgency score of {decision['urgency_score']:.2f}. "
            f"The predicted remaining duration is "
            f"{decision['predicted_remaining_days']:.2f} days. "
            f"Early-warning risk is {decision['risk_level']}. "
            f"Recommended workflow action is "
            f"{decision['recommended_action']}. "
            f"{warning_text}"
        )

        return {
            "case_id": decision["case_id"],
            "merit_score": decision["merit_score"],
            "urgency_score": decision["urgency_score"],
            "final_priority": decision["final_priority"],
            "risk_level": decision["risk_level"],
            "warnings": decision["warnings"],
            "recommended_action": decision["recommended_action"],
            "workflow_reason": decision["workflow_reason"],
            "predicted_remaining_days": decision["predicted_remaining_days"],
            "timeline_model_importance": timeline_model_importance,
            "factors": factors,
            "summary": summary,
        }