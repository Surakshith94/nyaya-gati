from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import desc
from sqlalchemy.orm import Session

from backend.app.auth.permissions import require_permission
from backend.app.db.session import get_db
from backend.app.models.case import Case
from backend.app.models.hearing import Hearing
from backend.app.models.petition import Petition
from backend.app.models.prioritization import CasePrioritization
from backend.app.models.timeline_prediction import TimelinePrediction
from backend.app.models.user import User
from backend.app.schemas.prioritization import (
    CasePrioritizationRecordResponse,
    CasePrioritizationRequest,
    CasePrioritizationResponse,
    InternalCasePrioritizationRequest,
)
from backend.app.schemas.rbac import Permission
from backend.app.services.audit_log_service import AuditLogService
from backend.app.services.case_merit_input_service import CaseMeritInputService
from backend.app.services.document_service import DocumentService
from backend.app.services.petition_merit_input_service import (
    PetitionMeritInputService,
)
from backend.app.services.pre_merit_urgency_service import (
    PreMeritUrgencyService,
)
from backend.app.services.prioritization_service import (
    CasePrioritizationService,
)


router = APIRouter(
    prefix="/prioritization",
    tags=["Case Prioritization"],
)

prioritization_service = CasePrioritizationService()
audit_log_service = AuditLogService()
petition_merit_input_service = PetitionMeritInputService()
case_merit_input_service = CaseMeritInputService()
pre_merit_urgency_service = PreMeritUrgencyService()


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
        case_age_days=request.case_age_days,
        days_since_last_hearing=request.days_since_last_hearing,
        hearing_count=request.hearing_count,
        predicted_remaining_days=request.predicted_remaining_days,
    )

    internal_request = InternalCasePrioritizationRequest(
        legal_relevance=merit_inputs.legal_relevance,
        factual_clarity=merit_inputs.factual_clarity,
        urgency=pre_merit_urgency,
        public_interest=merit_inputs.public_interest,
        procedural_completeness=merit_inputs.procedural_completeness,
        case_age_days=request.case_age_days,
        days_since_last_hearing=request.days_since_last_hearing,
        hearing_count=request.hearing_count,
        predicted_remaining_days=request.predicted_remaining_days,
    )

    result = prioritization_service.prioritize(internal_request)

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
        case_age_days=request.case_age_days,
        days_since_last_hearing=request.days_since_last_hearing,
        hearing_count=request.hearing_count,
        predicted_remaining_days=request.predicted_remaining_days,
    )

    internal_request = InternalCasePrioritizationRequest(
        legal_relevance=merit_inputs.legal_relevance,
        factual_clarity=merit_inputs.factual_clarity,
        urgency=pre_merit_urgency,
        public_interest=merit_inputs.public_interest,
        procedural_completeness=merit_inputs.procedural_completeness,
        case_age_days=request.case_age_days,
        days_since_last_hearing=request.days_since_last_hearing,
        hearing_count=request.hearing_count,
        predicted_remaining_days=request.predicted_remaining_days,
    )

    try:
        result = prioritization_service.prioritize_case(
            db=db,
            case_id=case_id,
            request=internal_request,
        )

        audit_log_service.create_log(
            db=db,
            user_id=current_user.id,
            action="SCORE",
            entity_type="CASE",
            entity_id=str(case_id),
            details="Case prioritization score generated",
        )

        return result

    except ValueError as exc:
        raise HTTPException(
            status_code=404,
            detail=str(exc),
        )


@router.post(
    "/cases/{case_id}/auto-score",
    response_model=CasePrioritizationRecordResponse,
)
def auto_prioritize_case(
    case_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.SCORE_CASE)
    ),
):
    case = db.get(Case, case_id)

    if case is None:
        raise HTTPException(
            status_code=404,
            detail="Case not found",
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

    latest_petition = (
        db.query(Petition)
        .filter(Petition.case_id == case.id)
        .order_by(desc(Petition.created_at))
        .first()
    )

    if latest_petition is not None:
        merit_inputs = petition_merit_input_service.calculate(
            legal_provisions=latest_petition.legal_provisions,
            legal_grounds=latest_petition.legal_grounds,
            legal_precedents=latest_petition.legal_precedents,
            factual_statement=latest_petition.factual_statement,
            supporting_documents=latest_petition.supporting_documents,
            affected_people_count=latest_petition.affected_people_count,
            public_service_impact=latest_petition.public_service_impact,
            public_safety_impact=latest_petition.public_safety_impact,
            public_resource_environment_impact=(
                latest_petition.public_resource_environment_impact
            ),
        )
    else:
        documents = DocumentService.list_case_documents(db, case.id)
        merit_inputs = case_merit_input_service.calculate(
            case=case,
            documents=documents,
        )

    pre_merit_urgency = pre_merit_urgency_service.calculate(
        case_age_days=case_age_days,
        days_since_last_hearing=days_since_last_hearing,
        hearing_count=hearing_count,
        predicted_remaining_days=predicted_remaining_days,
    )

    internal_request = InternalCasePrioritizationRequest(
        legal_relevance=merit_inputs.legal_relevance,
        factual_clarity=merit_inputs.factual_clarity,
        urgency=pre_merit_urgency,
        public_interest=merit_inputs.public_interest,
        procedural_completeness=merit_inputs.procedural_completeness,
        case_age_days=case_age_days,
        days_since_last_hearing=days_since_last_hearing,
        hearing_count=hearing_count,
        predicted_remaining_days=predicted_remaining_days,
    )

    result = prioritization_service.prioritize_case(
        db=db,
        case_id=case_id,
        request=internal_request,
    )

    audit_log_service.create_log(
        db=db,
        user_id=current_user.id,
        action="SCORE",
        entity_type="CASE",
        entity_id=str(case_id),
        details="Automatic case prioritization score generated",
    )

    return result


@router.get(
    "/cases/{case_id}/latest",
    response_model=CasePrioritizationRecordResponse,
)
def get_latest_prioritization(
    case_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.SCORE_CASE)
    ),
):
    result = (
        db.query(CasePrioritization)
        .filter(CasePrioritization.case_id == case_id)
        .order_by(desc(CasePrioritization.created_at))
        .first()
    )

    if result is None:
        raise HTTPException(
            status_code=404,
            detail="No prioritization found for this case",
        )

    return result
