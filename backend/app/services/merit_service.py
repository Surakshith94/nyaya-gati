from sqlalchemy.orm import Session

from backend.app.models.case import Case
from backend.app.models.merit_score import MeritScore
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

    def score_case(
        self,
        db: Session,
        case_id,
        request: MeritScoreRequest,
    ) -> MeritScore:
        case = db.get(Case, case_id)

        if case is None:
            raise ValueError("Case not found")

        result = self.score(request)

        merit_score = MeritScore(
            case_id=case_id,
            legal_relevance=request.legal_relevance,
            factual_clarity=request.factual_clarity,
            urgency=request.urgency,
            public_interest=request.public_interest,
            procedural_completeness=request.procedural_completeness,
            merit_score=result["merit_score"],
            decision=result["decision"],
        )

        db.add(merit_score)
        db.commit()
        db.refresh(merit_score)

        return merit_score