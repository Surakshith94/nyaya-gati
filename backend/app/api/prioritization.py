from fastapi import APIRouter, Depends

from backend.app.auth.permissions import require_permission
from backend.app.models.user import User
from backend.app.schemas.prioritization import (
    CasePrioritizationRequest,
    CasePrioritizationResponse,
)
from backend.app.schemas.rbac import Permission
from backend.app.services.prioritization_service import CasePrioritizationService


router = APIRouter(
    prefix="/prioritization",
    tags=["Case Prioritization"],
)

prioritization_service = CasePrioritizationService()


@router.post(
    "/score",
    response_model=CasePrioritizationResponse,
)
def prioritize_case(
    request: CasePrioritizationRequest,
    current_user: User = Depends(
        require_permission(Permission.SCORE_CASE)
    ),
):
    return prioritization_service.prioritize(request)