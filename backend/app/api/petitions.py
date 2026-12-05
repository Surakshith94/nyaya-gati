import uuid

from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.auth.case_access import require_accessible_case
from backend.app.auth.permissions import require_permission
from backend.app.db.session import get_db
from backend.app.models.case import Case
from backend.app.models.hearing import Hearing
from backend.app.models.prioritization import CasePrioritization
from backend.app.models.timeline_prediction import TimelinePrediction
from backend.app.models.user import User
from backend.app.schemas.petition import (
    PetitionCreateRequest,
    PetitionIntakeRequest,
    PetitionIntakeResponse,
    PetitionResponse,
    PetitionUpdateRequest,
)

from backend.app.schemas.prioritization import InternalCasePrioritizationRequest
from backend.app.schemas.rbac import Permission
from backend.app.services.audit_log_service import AuditLogService
from backend.app.services.notification_service import NotificationService
from backend.app.services.petition_merit_input_service import (
    PetitionMeritInputService,
)
from backend.app.services.petition_service import PetitionService
from backend.app.services.pre_merit_urgency_service import (
    PreMeritUrgencyService,
)
from backend.app.services.prioritization_service import (
    CasePrioritizationService,
)

router = APIRouter(prefix="/petitions", tags=["Petitions"])

petition_service = PetitionService()
audit_log_service = AuditLogService()
notification_service = NotificationService()
prioritization_service = CasePrioritizationService()
petition_merit_input_service = PetitionMeritInputService()
pre_merit_urgency_service = PreMeritUrgencyService()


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
    require_accessible_case(db, case_id, current_user)
    return petition_service.list_petitions_for_case(
        db=db,
        case_id=case_id,
    )


@router.post(
    "/intake",
    status_code=201,
    response_model=PetitionIntakeResponse,
)
def intake_petition(
    request: PetitionIntakeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.CREATE_CASE)
    ),
):
    case = require_accessible_case(db, request.case_id, current_user)

    petition = petition_service.create_petition(
        db=db,
        case_id=request.case_id,
        petition_number=request.petition_number,
        petition_type=request.petition_type,
        title=request.title,
        description=request.description,
        legal_provisions=request.legal_provisions,
        legal_grounds=request.legal_grounds,
        legal_precedents=request.legal_precedents,
        factual_statement=request.factual_statement,
        supporting_documents=request.supporting_documents,
        affected_people_count=request.affected_people_count,
        public_service_impact=request.public_service_impact,
        public_safety_impact=request.public_safety_impact,
        public_resource_environment_impact=(
            request.public_resource_environment_impact
        ),
    )

    hearings = (
        db.query(Hearing)
        .filter(Hearing.case_id == case.id)
        .all()
    )

    hearing_count = len(hearings)

    if hearings:
        latest_hearing_date = max(
            hearing.hearing_date for hearing in hearings
        )

        days_since_last_hearing = max(
            0,
            (date.today() - latest_hearing_date).days,
        )

    elif case.filing_date:
        days_since_last_hearing = max(
            0,
            (date.today() - case.filing_date).days,
        )

    else:
        days_since_last_hearing = 0

    case_age_days = (
        max(0, (date.today() - case.filing_date).days)
        if case.filing_date
        else 0
    )

    timeline = (
        db.query(TimelinePrediction)
        .filter(TimelinePrediction.case_id == case.id)
        .order_by(
            TimelinePrediction.snapshot_date.desc(),
            TimelinePrediction.created_at.desc(),
        )
        .first()
    )

    predicted_remaining_days = (
        timeline.predicted_remaining_duration_days
        if timeline
        else 0.0
    )

    merit_inputs = petition_merit_input_service.calculate(
        legal_provisions=request.legal_provisions,
        legal_grounds=request.legal_grounds,
        legal_precedents=request.legal_precedents,
        factual_statement=request.factual_statement,
        supporting_documents=request.supporting_documents,
        affected_people_count=request.affected_people_count,
        public_service_impact=request.public_service_impact,
        public_safety_impact=request.public_safety_impact,
        public_resource_environment_impact=(
            request.public_resource_environment_impact
        ),
    )

    pre_merit_urgency = pre_merit_urgency_service.calculate(
        case_age_days=case_age_days,
        days_since_last_hearing=days_since_last_hearing,
        hearing_count=hearing_count,
        predicted_remaining_days=predicted_remaining_days,
    )

    prioritization = prioritization_service.prioritize_case(
        db=db,
        case_id=case.id,
        request=InternalCasePrioritizationRequest(
            legal_relevance=merit_inputs.legal_relevance,
            factual_clarity=merit_inputs.factual_clarity,
            urgency=pre_merit_urgency,
            public_interest=merit_inputs.public_interest,
            procedural_completeness=(
                merit_inputs.procedural_completeness
            ),
            case_age_days=case_age_days,
            days_since_last_hearing=days_since_last_hearing,
            hearing_count=hearing_count,
            predicted_remaining_days=predicted_remaining_days,
        ),
    )

    audit_log_service.create_log(
        db=db,
        user_id=current_user.id,
        action="CREATE",
        entity_type="PETITION_INTAKE",
        entity_id=str(petition.id),
        details=(
            f"Petition {petition.petition_number} submitted "
            f"and case priority calculated as "
            f"{prioritization.final_priority}"
        ),
    )

    notification_service.create(
        db=db,
        user_id=current_user.id,
        case_id=petition.case_id,
        notification_type="PETITION_SUBMITTED",
        title="Petition Submitted",
        message=(
            f"Petition {petition.petition_number} "
            f"has been submitted and prioritized."
        ),
    )

    db.commit()

    return {
        "petition": petition,
        "prioritization": prioritization,
    }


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

    require_accessible_case(db, petition.case_id, current_user)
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

    require_accessible_case(db, petition.case_id, current_user)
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

    require_accessible_case(db, petition.case_id, current_user)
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
            details=(
                f"Petition {updated_petition.petition_number} "
                f"resubmitted"
            ),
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