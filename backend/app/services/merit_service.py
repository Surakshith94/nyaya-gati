from backend.app.schemas.merit import MeritScoreRequest


class MeritScoringService:
    WEIGHTS = {
        "legal_relevance": 0.30,
        "factual_clarity": 0.20,
        "urgency": 0.20,
        "public_interest": 0.15,
        "procedural_completeness": 0.15,
    }

    def score(self, request: MeritScoreRequest) -> dict:
        score = (
            request.legal_relevance * self.WEIGHTS["legal_relevance"]
            + request.factual_clarity * self.WEIGHTS["factual_clarity"]
            + request.urgency * self.WEIGHTS["urgency"]
            + request.public_interest * self.WEIGHTS["public_interest"]
            + request.procedural_completeness
            * self.WEIGHTS["procedural_completeness"]
        )

        score = round(score, 4)

        if score >= 0.75:
            decision = "HIGH_MERIT"
        elif score >= 0.50:
            decision = "MODERATE_MERIT"
        else:
            decision = "LOW_MERIT"

        return {
            "merit_score": score,
            "decision": decision,
        }