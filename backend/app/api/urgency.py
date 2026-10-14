from fastapi import APIRouter, Depends

from backend.app.auth.permissions import require_permission
from backend.app.models.user import User
from backend.app.schemas.rbac import Permission
from backend.app.schemas.urgency import (
    UrgencyScoreRequest,
    UrgencyScoreResponse,
)
from backend.app.services.urgency_service import UrgencyScoringService


router = APIRouter(prefix="/urgency", tags=["Urgency Prioritization"])

urgency_service = UrgencyScoringService()


@router.post("/score", response_model=UrgencyScoreResponse)
def calculate_urgency_score(
    request: UrgencyScoreRequest,
    current_user: User = Depends(
        require_permission(Permission.SCORE_CASE)
    ),
):
    return urgency_service.score(request)