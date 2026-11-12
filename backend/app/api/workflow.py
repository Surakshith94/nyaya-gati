from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.auth.permissions import require_permission
from backend.app.db.dependencies import get_db
from backend.app.models.case import Case
from backend.app.models.hearing import Hearing
from backend.app.models.prioritization import CasePrioritization
from backend.app.models.timeline_prediction import TimelinePrediction
from backend.app.models.user import User
from backend.app.schemas.rbac import Permission
from backend.app.services.audit_log_service import AuditLogService
from backend.app.services.early_warning_service import EarlyWarningService
from backend.app.services.workflow_service import WorkflowOptimizationService
from sqlalchemy import desc

router = APIRouter(
    prefix="/workflow",
    tags=["Workflow Optimization"],
)

workflow_service = WorkflowOptimizationService()
early_warning_service = EarlyWarningService()
audit_log_service = AuditLogService()


@router.get("/cases/{case_id}")
def get_workflow_recommendation(
    case_id: UUID,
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

    hearings = (
        db.query(Hearing)
        .filter(Hearing.case_id == case_id)
        .order_by(Hearing.hearing_date.desc())
        .all()
    )

    hearing_count = len(hearings)

    if hearings:
        latest_hearing_date = hearings[0].hearing_date
        days_since_last_hearing = (
            date.today() - latest_hearing_date
        ).days
    else:
        days_since_last_hearing = case_age_days

    if case.filing_date:
        case_age_days = (
            date.today() - case.filing_date
        ).days
    else:
        case_age_days = 0

    latest_prioritization = (
        db.query(CasePrioritization)
        .filter(CasePrioritization.case_id == case_id)
        .order_by(CasePrioritization.created_at.desc())
        .first()
    )

    if latest_prioritization is None:
        raise HTTPException(
            status_code=404,
            detail="No prioritization found for case",
        )

    latest_prediction = (
        db.query(TimelinePrediction)
        .filter(TimelinePrediction.case_id == case_id)
        .order_by(TimelinePrediction.snapshot_date.desc())
        .first()
    )

    predicted_remaining_days = (
        latest_prediction.predicted_remaining_duration_days
        if latest_prediction
        else 0.0
    )

    warning_result = early_warning_service.assess(
        case_age_days=case_age_days,
        predicted_remaining_days=predicted_remaining_days,
        days_since_last_hearing=days_since_last_hearing,
        hearing_count=hearing_count,
    )

    workflow_result = workflow_service.recommend(
        final_priority=latest_prioritization.final_priority,
        risk_level=warning_result["risk_level"],
        case_age_days=case_age_days,
        days_since_last_hearing=days_since_last_hearing,
        predicted_remaining_days=predicted_remaining_days,
        hearing_count=hearing_count,
    )

    audit_log_service.create_log(
        db=db,
        user_id=current_user.id,
        action="RECOMMEND",
        entity_type="WORKFLOW",
        entity_id=str(case_id),
        details=(
            f"Workflow recommendation generated for case {case_id}. "
            f"Action: {workflow_result['recommended_action']}"
        ),
    )

    return {
        "case_id": str(case_id),
        "case_number": case.case_number,
        "case_age_days": case_age_days,
        "hearing_count": hearing_count,
        "days_since_last_hearing": days_since_last_hearing,
        "predicted_remaining_days": round(
            predicted_remaining_days,
            2,
        ),
        "final_priority": latest_prioritization.final_priority,
        "risk_level": warning_result["risk_level"],
        "warnings": warning_result["warnings"],
        "recommended_action": workflow_result["recommended_action"],
        "reason": workflow_result["reason"],
    }

@router.get("/queue")
def get_workflow_queue(
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.VIEW_TIMELINE)
    ),
):
    cases = (
        db.query(Case)
        .filter(Case.status == "PENDING")
        .all()
    )

    queue_cases = []

    for case in cases:
        prioritization = (
            db.query(CasePrioritization)
            .filter(
                CasePrioritization.case_id == case.id
            )
            .order_by(
                desc(CasePrioritization.created_at)
            )
            .first()
        )

        if prioritization is None:
            continue

        hearings = (
            db.query(Hearing)
            .filter(Hearing.case_id == case.id)
            .order_by(Hearing.hearing_date.desc())
            .all()
        )

        hearing_count = len(hearings)

        case_age_days = (
            max(
                0,
                (date.today() - case.filing_date).days,
            )
            if case.filing_date
            else 0
        )

        if hearings:
            days_since_last_hearing = max(
                0,
                (
                    date.today()
                    - hearings[0].hearing_date
                ).days,
            )
        else:
            days_since_last_hearing = case_age_days

        prediction = (
            db.query(TimelinePrediction)
            .filter(
                TimelinePrediction.case_id == case.id
            )
            .order_by(
                TimelinePrediction.snapshot_date.desc()
            )
            .first()
        )

        predicted_remaining_days = (
            prediction.predicted_remaining_duration_days
            if prediction
            else 0.0
        )

        warning_result = early_warning_service.assess(
            case_age_days=case_age_days,
            predicted_remaining_days=predicted_remaining_days,
            days_since_last_hearing=days_since_last_hearing,
            hearing_count=hearing_count,
        )

        queue_cases.append(
            {
                "case_id": str(case.id),
                "case_number": case.case_number,
                "title": case.title,
                "merit_score": prioritization.merit_score,
                "urgency_score": prioritization.urgency_score,
                "final_priority": prioritization.final_priority,
                "risk_level": warning_result["risk_level"],
                "case_age_days": case_age_days,
                "hearing_count": hearing_count,
                "days_since_last_hearing": days_since_last_hearing,
                "predicted_remaining_days": round(
                    predicted_remaining_days,
                    2,
                ),
            }
        )

    ranked_cases = workflow_service.rank_queue(
        cases=queue_cases,
    )

    audit_log_service.create_log(
        db=db,
        user_id=current_user.id,
        action="QUEUE",
        entity_type="WORKFLOW",
        details=(
            f"Workflow queue generated for "
            f"{len(ranked_cases)} cases."
        ),
    )

    return {
        "total_cases": len(ranked_cases),
        "cases": ranked_cases,
    }