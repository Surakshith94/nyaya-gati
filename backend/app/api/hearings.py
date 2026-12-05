import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.app.auth.case_access import require_accessible_case
from backend.app.auth.permissions import require_permission
from backend.app.db.session import get_db
from backend.app.models.hearing import Hearing
from backend.app.models.user import User
from backend.app.schemas.hearing import (
    HearingCreateRequest,
    HearingResponse,
    HearingUpdateRequest,
)
from backend.app.schemas.rbac import Permission
from backend.app.services.audit_log_service import AuditLogService
from backend.app.services.hearing_service import (
    HearingSchedulingError,
    HearingService,
)
from backend.app.services.notification_service import NotificationService

router = APIRouter(prefix="/hearings", tags=["Hearings"])

hearing_service = HearingService()
audit_log_service = AuditLogService()
notification_service = NotificationService()


@router.post("/", response_model=HearingResponse)
def create_hearing(
    request: HearingCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.UPDATE_CASE)
    ),
):
    try:
        hearing = hearing_service.create_hearing(
            db=db,
            case_id=request.case_id,
            hearing_date=request.hearing_date,
            hearing_type=request.hearing_type,
            status=request.status,
            outcome=request.outcome,
            notes=request.notes,
            scheduled_start=request.scheduled_start,
            duration_minutes=request.duration_minutes,
            courtroom_id=request.courtroom_id,
            judge_id=request.judge_id,
        )
    except HearingSchedulingError as exc:
        raise HTTPException(
            status_code=409,
            detail=str(exc),
        )
    audit_log_service.create_log(
        db=db,
        user_id=current_user.id,
        action="CREATE",
        entity_type="HEARING",
        entity_id=str(hearing.id),
        details=f"Hearing created for case {hearing.case_id}",
    )

    notification_service.create(
        db=db,
        user_id=current_user.id,
        case_id=hearing.case_id,
        notification_type="HEARING_SCHEDULED",
        title="Hearing Scheduled",
        message=(
            f"Hearing scheduled for case {hearing.case_id} "
            f"on {hearing.hearing_date}."
        ),
    )

    db.commit()

    return hearing


@router.get(
    "/case/{case_id}",
    response_model=list[HearingResponse],
)
def list_case_hearings(
    case_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.VIEW_CASES)
    ),
):
    require_accessible_case(db, case_id, current_user)
    return hearing_service.list_hearings_for_case(
        db=db,
        case_id=case_id,
    )


@router.get(
    "/{hearing_id}",
    response_model=HearingResponse,
)
def get_hearing(
    hearing_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.VIEW_CASES)
    ),
):
    hearing = hearing_service.get_hearing(
        db=db,
        hearing_id=hearing_id,
    )

    if hearing is None:
        raise HTTPException(
            status_code=404,
            detail="Hearing not found",
        )

    require_accessible_case(db, hearing.case_id, current_user)
    return hearing


@router.put(
    "/{hearing_id}",
    response_model=HearingResponse,
)
def update_hearing(
    hearing_id: uuid.UUID,
    request: HearingUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.UPDATE_CASE)
    ),
):
    hearing = hearing_service.get_hearing(
        db=db,
        hearing_id=hearing_id,
    )

    if hearing is None:
        raise HTTPException(
            status_code=404,
            detail="Hearing not found",
        )

    require_accessible_case(db, hearing.case_id, current_user)
    try:
        updated_hearing = hearing_service.update_hearing(
            db=db,
            hearing=hearing,
            hearing_date=request.hearing_date,
            hearing_type=request.hearing_type,
            status=request.status,
            outcome=request.outcome,
            notes=request.notes,
            scheduled_start=request.scheduled_start,
            duration_minutes=request.duration_minutes,
            courtroom_id=request.courtroom_id,
            judge_id=request.judge_id,
        )
    except HearingSchedulingError as exc:
        raise HTTPException(
            status_code=409,
            detail=str(exc),
        )

    audit_log_service.create_log(
        db=db,
        user_id=current_user.id,
        action="UPDATE",
        entity_type="HEARING",
        entity_id=str(updated_hearing.id),
        details=f"Hearing for case {updated_hearing.case_id} updated",
    )

    return updated_hearing