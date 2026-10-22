from fastapi import APIRouter

from backend.app.schemas.fairness import (
    FairnessAuditRequest,
    FairnessAuditResponse,
)
from backend.app.services.fairness_service import FairnessService


router = APIRouter(prefix="/fairness", tags=["Fairness"])

fairness_service = FairnessService()


@router.post(
    "/audit",
    response_model=FairnessAuditResponse,
)
def audit_fairness(
    request: FairnessAuditRequest,
):
    disparate_impact = fairness_service.calculate_disparate_impact(
        protected_positive_rate=request.protected_positive_rate,
        reference_positive_rate=request.reference_positive_rate,
    )

    return FairnessAuditResponse(
        disparate_impact=round(disparate_impact, 4),
        alert=fairness_service.get_alert(disparate_impact),
    )