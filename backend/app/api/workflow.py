from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import desc
from sqlalchemy.orm import Session

from backend.app.auth.case_access import require_accessible_case
from backend.app.auth.permissions import require_permission
from backend.app.db.dependencies import get_db
from backend.app.models.case import Case
from backend.app.models.hearing import Hearing
from backend.app.models.prioritization import CasePrioritization
from backend.app.models.timeline_prediction import TimelinePrediction
from backend.app.models.user import User
from backend.app.schemas.rbac import Permission, UserRole, normalize_role
from backend.app.services.audit_log_service import AuditLogService
from backend.app.services.case_decision_service import CaseDecisionService
from backend.app.services.early_warning_service import EarlyWarningService
from backend.app.services.workflow_service import WorkflowOptimizationService


router = APIRouter(
    prefix="/workflow",
    tags=["Workflow Optimization"],
)

case_decision_service = CaseDecisionService()
early_warning_service = EarlyWarningService()
workflow_service = WorkflowOptimizationService()
audit_log_service = AuditLogService()


@router.get("/cases/{case_id}")
def get_workflow_recommendation(
    case_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.VIEW_TIMELINE)
    ),
):
    case = require_accessible_case(db, case_id, current_user)

    try:
        decision = case_decision_service.get_case_decision(
            db=db,
            case_id=case_id,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=404,
            detail=str(exc),
        )

    audit_log_service.create_log(
        db=db,
        user_id=current_user.id,
        action="RECOMMEND",
        entity_type="WORKFLOW",
        entity_id=str(case_id),
        details=(
            f"Workflow recommendation generated for case {case_id}. "
            f"Action: {decision['recommended_action']}"
        ),
    )

    return {
        "case_id": str(case_id),
        "case_number": case.case_number,
        "case_age_days": decision["case_age_days"],
        "hearing_count": decision["hearing_count"],
        "days_since_last_hearing": decision["days_since_last_hearing"],
        "predicted_remaining_days": decision["predicted_remaining_days"],
        "final_priority": decision["final_priority"],
        "risk_level": decision["risk_level"],
        "warnings": decision["warnings"],
        "recommended_action": decision["recommended_action"],
        "reason": decision["workflow_reason"],
    }

@router.get("/queue")
def get_workflow_queue(
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.VIEW_TIMELINE)
    ),
):
    if normalize_role(current_user.role) not in {
        UserRole.JUDGE,
        UserRole.ADMIN,
        UserRole.REGISTRAR,
    }:
        raise HTTPException(
            status_code=403,
            detail="Judicial cause-list access required",
        )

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