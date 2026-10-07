from fastapi import APIRouter

from backend.app.schemas.prioritization import (
    CasePrioritizationRequest,
    CasePrioritizationResponse,
)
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
def prioritize_case(request: CasePrioritizationRequest):
    return prioritization_service.prioritize(request)