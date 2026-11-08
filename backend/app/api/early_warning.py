from datetime import date
import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.auth.permissions import require_permission
from backend.app.db.dependencies import get_db
from backend.app.models.case import Case
from backend.app.models.hearing import Hearing
from backend.app.models.timeline_prediction import TimelinePrediction
from backend.app.models.user import User
from backend.app.schemas.rbac import Permission
from backend.app.services.early_warning_service import EarlyWarningService
from backend.app.services.audit_log_service import AuditLogService

router = APIRouter(
    prefix="/early-warning",
    tags=["Early Warning"],
)

early_warning_service = EarlyWarningService()
audit_log_service = AuditLogService()

@router.get("/cases/{case_id}")
def assess_case_early_warning(
    case_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.VIEW_TIMELINE)
    ),
):
    case = db.get(Case, case_id)

    if case is None:
        raise HTTPException(
            status_code=404,
            detail="Case not found",
        )

    today = date.today()

    if case.filing_date:
        case_age_days = (today - case.filing_date).days
    else:
        case_age_days = 0

    hearings = (
        db.query(Hearing)
        .filter(Hearing.case_id == case_id)
        .order_by(Hearing.hearing_date.desc())
        .all()
    )

    hearing_count = len(hearings)

    if hearings:
        days_since_last_hearing = (
            today - hearings[0].hearing_date
        ).days
    else:
        days_since_last_hearing = case_age_days

    latest_prediction = (
        db.query(TimelinePrediction)
        .filter(TimelinePrediction.case_id == case_id)
        .order_by(TimelinePrediction.snapshot_date.desc())
        .first()
    )

    predicted_remaining_days = (
        latest_prediction.predicted_remaining_duration_days
        if latest_prediction
        else 0
    )

    result = early_warning_service.assess(
        case_age_days=case_age_days,
        predicted_remaining_days=predicted_remaining_days,
        days_since_last_hearing=days_since_last_hearing,
        hearing_count=hearing_count,
    )
    audit_log_service.create_log(
        db=db,
        user_id=current_user.id,
        action="ASSESS",
        entity_type="EARLY_WARNING",
        entity_id=str(case_id),
        details=(
            f"Early warning assessed for case {case_id}. "
            f"Risk: {result['risk_level']}"
        ),
    )

    return {
        "case_id": str(case_id),
        "case_number": case.case_number,
        "case_age_days": case_age_days,
        "hearing_count": hearing_count,
        "days_since_last_hearing": days_since_last_hearing,
        "predicted_remaining_days": predicted_remaining_days,
        **result,
    }