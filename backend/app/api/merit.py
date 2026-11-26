from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.auth.permissions import require_permission
from backend.app.db.session import get_db
from backend.app.models.case import Case
from backend.app.models.hearing import Hearing
from backend.app.models.timeline_prediction import TimelinePrediction
from backend.app.models.user import User
from backend.app.schemas.merit import (
    CaseMeritScoreResponse,
    MeritScoreRequest,
    MeritScoreResponse,
)
from backend.app.schemas.rbac import Permission
from backend.app.services.case_merit_input_service import CaseMeritInputService
from backend.app.services.document_service import DocumentService
from backend.app.services.merit_service import MeritScoringService
from backend.app.services.pre_merit_urgency_service import (
    PreMeritUrgencyService,
)


router = APIRouter(prefix="/merit", tags=["Merit Scoring"])

merit_service = MeritScoringService()
case_merit_input_service = CaseMeritInputService()
pre_merit_urgency_service = PreMeritUrgencyService()


@router.post("/score", response_model=MeritScoreResponse)
def calculate_merit_score(
    request: MeritScoreRequest,
    current_user: User = Depends(
        require_permission(Permission.SCORE_CASE)
    ),
):
    return merit_service.score(request)


@router.post("/cases/{case_id}/score")
def score_case(
    case_id: UUID,
    request: MeritScoreRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.SCORE_CASE)
    ),
):
    try:
        return merit_service.score_case(db, case_id, request)
    except ValueError as exc:
        raise HTTPException(
            status_code=404,
            detail=str(exc),
        )


@router.post(
    "/cases/{case_id}/auto-score",
    response_model=CaseMeritScoreResponse,
)
def auto_score_case(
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

    documents = DocumentService.list_case_documents(db, case.id)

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

    case_inputs = case_merit_input_service.calculate(
        case=case,
        documents=documents,
    )

    pre_merit_urgency = pre_merit_urgency_service.calculate(
        case_age_days=case_age_days,
        days_since_last_hearing=days_since_last_hearing,
        hearing_count=hearing_count,
        predicted_remaining_days=predicted_remaining_days,
    )

    merit_request = MeritScoreRequest(
        legal_relevance=case_inputs.legal_relevance,
        factual_clarity=case_inputs.factual_clarity,
        urgency=pre_merit_urgency,
        public_interest=case_inputs.public_interest,
        procedural_completeness=case_inputs.procedural_completeness,
    )

    return merit_service.score_case(db, case_id, merit_request)
