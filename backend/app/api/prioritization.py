from fastapi import APIRouter, Depends

from backend.app.auth.permissions import require_permission
from backend.app.models.user import User
from backend.app.schemas.prioritization import (
    CasePrioritizationRecordResponse,
    CasePrioritizationRequest,
    CasePrioritizationResponse,
)
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from backend.app.schemas.rbac import Permission
from sqlalchemy.orm import Session

from backend.app.db.session import get_db
from backend.app.services.audit_log_service import AuditLogService
from backend.app.services.prioritization_service import CasePrioritizationService


router = APIRouter(
    prefix="/prioritization",
    tags=["Case Prioritization"],
)

prioritization_service = CasePrioritizationService()
audit_log_service = AuditLogService()


@router.post(
    "/score",
    response_model=CasePrioritizationResponse,
)
def prioritize_case(
    request: CasePrioritizationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.SCORE_CASE)
    ),
):
    result = prioritization_service.prioritize(request)

    audit_log_service.create_log(
        db=db,
        user_id=current_user.id,
        action="SCORE",
        entity_type="CASE",
        details="Case prioritization score generated",
    )

    return result

@router.post(
    "/cases/{case_id}/score",
    response_model=CasePrioritizationRecordResponse,
)
def prioritize_case_for_case(
    case_id: UUID,
    request: CasePrioritizationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.SCORE_CASE)
    ),
):
    try:
        return prioritization_service.prioritize_case(
            db,
            case_id,
            request,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=404,
            detail=str(exc),
        )