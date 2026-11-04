from backend.app.schemas.explanation import ExplanationFactor
from backend.app.schemas.merit import MeritScoreRequest
from backend.app.schemas.urgency import UrgencyScoreRequest
from backend.app.services.merit_service import MeritScoringService
from backend.app.services.urgency_service import UrgencyScoringService
from sqlalchemy.orm import Session

from backend.app.models.case import Case
from backend.app.models.explanation import CaseExplanation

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