from fastapi import APIRouter, Depends

from backend.app.auth.permissions import require_permission
from backend.app.models.user import User
from backend.app.schemas.merit import MeritScoreRequest, MeritScoreResponse
from backend.app.schemas.rbac import Permission
from backend.app.services.merit_service import MeritScoringService


router = APIRouter(prefix="/merit", tags=["Merit Scoring"])

merit_service = MeritScoringService()


@router.post("/score", response_model=MeritScoreResponse)
def calculate_merit_score(
    request: MeritScoreRequest,
    current_user: User = Depends(
        require_permission(Permission.SCORE_CASE)
    ),
):
    return merit_service.score(request)