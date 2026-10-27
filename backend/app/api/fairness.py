from fastapi import APIRouter, Depends
from backend.app.auth.permissions import require_permission
from backend.app.models.user import User
from backend.app.schemas.rbac import Permission
from sqlalchemy.orm import Session

from backend.app.schemas.fairness import (
    FairnessAuditRequest,
    FairnessAuditResponse,
)
from backend.app.services.audit_log_service import AuditLogService
from backend.app.services.fairness_service import FairnessService
from backend.app.db.session import get_db

router = APIRouter(prefix="/fairness", tags=["Fairness"])

fairness_service = FairnessService()
audit_log_service = AuditLogService()


@router.post(
    "/audit",
    response_model=FairnessAuditResponse,
)
def audit_fairness(
    request: FairnessAuditRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.VIEW_AUDIT_LOGS)
    ),
):
    disparate_impact = fairness_service.calculate_disparate_impact(
        protected_positive_rate=request.protected_positive_rate,
        reference_positive_rate=request.reference_positive_rate,
    )

    alert = fairness_service.get_alert(disparate_impact)

    audit_log_service.create_log(
        db=db,
        user_id=current_user.id,
        action="AUDIT",
        entity_type="FAIRNESS",
        details=f"Fairness audit performed; alert={alert}",
    )

    return FairnessAuditResponse(
        disparate_impact=round(disparate_impact, 4),
        alert=alert,
    )