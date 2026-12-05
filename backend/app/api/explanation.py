from fastapi import APIRouter, Depends

from backend.app.auth.permissions import require_permission
from backend.app.models import explanation
from backend.app.models.user import User
from backend.app.schemas.explanation import CaseExplanationResponse
from backend.app.schemas.merit import MeritScoreRequest
from backend.app.schemas.rbac import Permission
from backend.app.schemas.urgency import UrgencyScoreRequest
from backend.app.services.explanation_service import ExplanationService
from sqlalchemy.orm import Session
from uuid import UUID

from fastapi import HTTPException
from backend.app.db.session import get_db
from backend.app.auth.case_access import require_accessible_case
from backend.app.services.audit_log_service import AuditLogService
from backend.app.services.notification_service import NotificationService

router = APIRouter(
    prefix="/explanation",
    tags=["Explainable AI"],
)

explanation_service = ExplanationService()
audit_log_service = AuditLogService()

@router.post(
    "/score",
    response_model=CaseExplanationResponse,
)
def explain_case(
    merit_request: MeritScoreRequest,
    urgency_request: UrgencyScoreRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.VIEW_EXPLANATION)
    ),
):
    result = explanation_service.explain(
        merit_request,
        urgency_request,
    )

    audit_log_service.create_log(
        db=db,
        user_id=current_user.id,
        action="EXPLAIN",
        entity_type="CASE",
        details="Case explanation generated",
    )

    return result

@router.post(
    "/cases/{case_id}/score",
    response_model=CaseExplanationResponse,
)
def explain_case_for_case(
    case_id: UUID,
    merit_request: MeritScoreRequest,
    urgency_request: UrgencyScoreRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.VIEW_EXPLANATION)
    ),
):
    require_accessible_case(db, case_id, current_user)
    try:
        result = explanation_service.explain_case(
            db,
            case_id,
            merit_request,
            urgency_request,
        )

        return result

    except ValueError as exc:
        raise HTTPException(
            status_code=404,
            detail=str(exc),
        )


@router.get(
    "/cases/{case_id}/decision",
)
def explain_case_decision(
    case_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.VIEW_EXPLANATION)
    ),
):
    require_accessible_case(db, case_id, current_user)
    try:
        result = explanation_service.explain_case_decision(
            db,
            case_id,
        )
        
        if (
            result["final_priority"] in {"CRITICAL", "HIGH"}
            or result["risk_level"] == "HIGH"
        ):
            NotificationService.create(
                db,
                user_id=current_user.id,
                case_id=case_id,
                notification_type="CASE_ALERT",
                title="Case requires attention",
                message=(
                    f"Case has {result['final_priority']} priority "
                    f"and {result['risk_level']} early-warning risk. "
                    f"Recommended action: "
                    f"{result['recommended_action']}."
                ),
            )
            db.commit()

        audit_log_service.create_log(
            db=db,
            user_id=current_user.id,
            action="EXPLAIN",
            entity_type="CASE",
            entity_id=case_id,
            details="Unified case decision explanation generated",
        )

        return result

    except ValueError as exc:
        raise HTTPException(
            status_code=404,
            detail=str(exc),
        )