from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.auth.permissions import require_permission
from backend.app.db.session import get_db
from backend.app.models.user import User
from backend.app.schemas.fairness import (
    DemographicFairnessRequest,
    DemographicFairnessResponse,
    FairnessAuditRequest,
    FairnessAuditResponse,
)
from backend.app.schemas.rbac import Permission
from backend.app.services.audit_log_service import AuditLogService
from backend.app.services.fairness_service import FairnessService
from backend.app.services.notification_service import NotificationService


router = APIRouter(
    prefix="/fairness",
    tags=["Fairness"],
)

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
    try:
        disparate_impact = (
            fairness_service.calculate_disparate_impact(
                protected_positive_rate=(
                    request.protected_positive_rate
                ),
                reference_positive_rate=(
                    request.reference_positive_rate
                ),
            )
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        ) from exc

    alert = fairness_service.get_alert(
        disparate_impact
    )

    audit_log_service.create_log(
        db=db,
        user_id=current_user.id,
        action="AUDIT",
        entity_type="FAIRNESS",
        details=f"Fairness audit performed; alert={alert}",
    )

    return FairnessAuditResponse(
        disparate_impact=round(
            disparate_impact,
            4,
        ),
        alert=alert,
    )


@router.post(
    "/demographic-breakdown",
    response_model=DemographicFairnessResponse,
)
def demographic_fairness_breakdown(
    request: DemographicFairnessRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.VIEW_AUDIT_LOGS)
    ),
):
    try:
        result = (
            fairness_service.calculate_demographic_breakdown(
                groups=[
                    group.model_dump()
                    for group in request.groups
                ],
            )
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        ) from exc

    audit_log_service.create_log(
        db=db,
        user_id=current_user.id,
        action="AUDIT",
        entity_type="FAIRNESS_DEMOGRAPHIC",
        details=(
            "Demographic fairness breakdown performed; "
            f"overall_alert={result['overall_alert']}"
        ),
        
    )

    if result["overall_alert"]:
        NotificationService.create(
            db=db,
            user_id=current_user.id,
            notification_type="FAIRNESS_ALERT",
            title="Fairness Alert",
            message=(
                "Demographic fairness audit detected a disparate "
                "impact below the 0.80 threshold."
            ),
        )

    db.commit()

    return DemographicFairnessResponse(
        **result
    )
