from fastapi import APIRouter

from backend.app.schemas.urgency import (
    UrgencyScoreRequest,
    UrgencyScoreResponse,
)
from backend.app.services.urgency_service import UrgencyScoringService


router = APIRouter(prefix="/urgency", tags=["Urgency Prioritization"])

urgency_service = UrgencyScoringService()


@router.post("/score", response_model=UrgencyScoreResponse)
def calculate_urgency_score(request: UrgencyScoreRequest):
    return urgency_service.score(request)