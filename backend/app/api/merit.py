from fastapi import APIRouter

from backend.app.schemas.merit import MeritScoreRequest, MeritScoreResponse
from backend.app.services.merit_service import MeritScoringService


router = APIRouter(prefix="/merit", tags=["Merit Scoring"])

merit_service = MeritScoringService()


@router.post("/score", response_model=MeritScoreResponse)
def calculate_merit_score(request: MeritScoreRequest):
    return merit_service.score(request)