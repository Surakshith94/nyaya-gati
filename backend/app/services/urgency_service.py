from backend.app.schemas.urgency import UrgencyScoreRequest


class UrgencyScoringService:
    WEIGHTS = {
        "merit_score": 0.25,
        "case_age": 0.20,
        "hearing_delay": 0.25,
        "hearing_frequency": 0.10,
        "predicted_remaining": 0.20,
    }

    def score(self, request: UrgencyScoreRequest) -> dict:
        case_age_score = min(request.case_age_days / 1825, 1.0)
        hearing_delay_score = min(
            request.days_since_last_hearing / 180, 1.0
        )
        hearing_frequency_score = max(
            0.0,
            1.0 - min(request.hearing_count / 20, 1.0),
        )
        remaining_score = min(
            request.predicted_remaining_days / 365, 1.0
        )

        urgency_score = (
            request.merit_score * self.WEIGHTS["merit_score"]
            + case_age_score * self.WEIGHTS["case_age"]
            + hearing_delay_score * self.WEIGHTS["hearing_delay"]
            + hearing_frequency_score * self.WEIGHTS["hearing_frequency"]
            + remaining_score * self.WEIGHTS["predicted_remaining"]
        )

        urgency_score = round(min(max(urgency_score, 0.0), 1.0), 4)

        if urgency_score >= 0.75:
            priority = "CRITICAL"
        elif urgency_score >= 0.50:
            priority = "HIGH"
        elif urgency_score >= 0.25:
            priority = "MODERATE"
        else:
            priority = "LOW"

        return {
            "urgency_score": urgency_score,
            "priority": priority,
        }