import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.auth.permissions import require_permission
from backend.app.db.session import get_db
from backend.app.models.user import User
from backend.app.schemas.petition import (
    PetitionCreateRequest,
    PetitionResponse,
    PetitionUpdateRequest,
)
from backend.app.schemas.rbac import Permission
from backend.app.services.audit_log_service import AuditLogService
from backend.app.services.petition_service import PetitionService
from backend.app.services.notification_service import NotificationService

router = APIRouter(prefix="/petitions", tags=["Petitions"])

petition_service = PetitionService()
audit_log_service = AuditLogService()
notification_service = NotificationService()

@router.post("/", response_model=PetitionResponse)
def create_petition(
    request: PetitionCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.CREATE_CASE)
    ),
):
    petition = petition_service.create_petition(
        db=db,
        case_id=request.case_id,
        petition_number=request.petition_number,
        petition_type=request.petition_type,
        title=request.title,
        description=request.description,
    )

    audit_log_service.create_log(
        db=db,
        user_id=current_user.id,
        action="CREATE",
        entity_type="PETITION",
        entity_id=str(petition.id),
        details=f"Petition {petition.petition_number} created",
    )
    notification_service.create(
        db=db,
        user_id=current_user.id,
        case_id=petition.case_id,
        notification_type="PETITION_SUBMITTED",
        title="Petition Submitted",
        message=(
            f"Petition {petition.petition_number} "
            f"has been submitted."
        ),
    )
    db.commit()



    return petition

@router.get(
    "/case/{case_id}",
    response_model=list[PetitionResponse],
)
def list_case_petitions(
    case_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.VIEW_CASES)
    ),
):
    return petition_service.list_petitions_for_case(
        db=db,
        case_id=case_id,
    )


@router.get(
    "/{petition_id}",
    response_model=PetitionResponse,
)
def get_petition(
    petition_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.VIEW_CASES)
    ),
):
    petition = petition_service.get_petition(
        db=db,
        petition_id=petition_id,
    )

    if petition is None:
        raise HTTPException(
            status_code=404,
            detail="Petition not found",
        )

    return petition


@router.put(
    "/{petition_id}",
    response_model=PetitionResponse,
)
def update_petition(
    petition_id: uuid.UUID,
    request: PetitionUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.UPDATE_CASE)
    ),
):
    petition = petition_service.get_petition(
        db=db,
        petition_id=petition_id,
    )

    if petition is None:
        raise HTTPException(
            status_code=404,
            detail="Petition not found",
        )

    updated_petition = petition_service.update_petition(
        db=db,
        petition=petition,
        petition_type=request.petition_type,
        title=request.title,
        description=request.description,
        status=request.status,
        rejection_reason=request.rejection_reason,
    )

    audit_log_service.create_log(
        db=db,
        user_id=current_user.id,
        action="UPDATE",
        entity_type="PETITION",
        entity_id=str(updated_petition.id),
        details=f"Petition {updated_petition.petition_number} updated",
    )

    if updated_petition.status == "REJECTED":
        notification_service.create(
            db=db,
            user_id=current_user.id,
            case_id=updated_petition.case_id,
            notification_type="PETITION_REJECTED",
            title="Petition Rejected",
            message=(
                f"Petition {updated_petition.petition_number} "
                f"has been rejected."
            ),
        )

        db.commit()

        return updated_petition

@router.post(
    "/{petition_id}/resubmit",
    response_model=PetitionResponse,
)
def resubmit_petition(
    petition_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.CREATE_CASE)
    ),
):
    petition = petition_service.get_petition(
        db=db,
        petition_id=petition_id,
    )

    if petition is None:
        raise HTTPException(
            status_code=404,
            detail="Petition not found",
        )

    try:
        updated_petition = petition_service.resubmit_petition(
            db=db,
            petition=petition,
        )

        audit_log_service.create_log(
            db=db,
            user_id=current_user.id,
            action="RESUBMIT",
            entity_type="PETITION",
            entity_id=str(updated_petition.id),
            details=f"Petition {updated_petition.petition_number} resubmitted",
        )

        notification_service.create(
            db=db,
            user_id=current_user.id,
            case_id=updated_petition.case_id,
            notification_type="PETITION_RESUBMITTED",
            title="Petition Resubmitted",
            message=(
                f"Petition {updated_petition.petition_number} "
                f"has been resubmitted."
            ),
        )

        db.commit()


        return updated_petition
    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )