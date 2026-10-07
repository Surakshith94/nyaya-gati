from backend.app.schemas.prioritization import CasePrioritizationRequest
from backend.app.schemas.merit import MeritScoreRequest
from backend.app.schemas.urgency import UrgencyScoreRequest
from backend.app.services.merit_service import MeritScoringService
from backend.app.services.urgency_service import UrgencyScoringService


class CasePrioritizationService:
    def __init__(self):
        self.merit_service = MeritScoringService()
        self.urgency_service = UrgencyScoringService()

    def prioritize(self, request: CasePrioritizationRequest) -> dict:
        merit_result = self.merit_service.score(
            MeritScoreRequest(
                legal_relevance=request.legal_relevance,
                factual_clarity=request.factual_clarity,
                urgency=request.urgency,
                public_interest=request.public_interest,
                procedural_completeness=request.procedural_completeness,
            )
        )

        urgency_result = self.urgency_service.score(
            UrgencyScoreRequest(
                merit_score=merit_result["merit_score"],
                case_age_days=request.case_age_days,
                days_since_last_hearing=request.days_since_last_hearing,
                hearing_count=request.hearing_count,
                predicted_remaining_days=request.predicted_remaining_days,
            )
        )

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

        return {
            "merit_score": merit_result["merit_score"],
            "urgency_score": urgency_result["urgency_score"],
            "merit_decision": merit_result["decision"],
            "urgency_priority": urgency_result["priority"],
            "final_priority": final_priority,
        }