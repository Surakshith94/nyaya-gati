from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.auth.permissions import require_permission
from backend.app.db.dependencies import get_db
from backend.app.models.user import User
from backend.app.schemas.rbac import Permission, UserRole, normalize_role
from backend.app.schemas.scheduling import SchedulingProposalRequest
from backend.app.services.audit_log_service import AuditLogService
from backend.app.services.scheduling_service import SchedulingService


router = APIRouter(
    prefix="/scheduling",
    tags=["Scheduling Optimization"],
)

scheduling_service = SchedulingService()
audit_log_service = AuditLogService()


@router.post("/propose")
def propose_schedule(
    request: SchedulingProposalRequest,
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
            detail="Judicial scheduling access required",
        )

    try:
        assignments = scheduling_service.propose_schedule(
            db=db,
            start_date=request.start_date,
            days=request.days,
            duration_minutes=request.duration_minutes,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )

    scheduled_count = sum(
        1
        for assignment in assignments
        if assignment["scheduled_start"] is not None
    )

    audit_log_service.create_log(
        db=db,
        user_id=current_user.id,
        action="SCHEDULE_PROPOSAL",
        entity_type="SCHEDULING",
        details=(
            f"Scheduling proposal generated for "
            f"{len(assignments)} cases. "
            f"{scheduled_count} cases assigned."
        ),
    )

    return {
        "start_date": request.start_date.isoformat(),
        "days": request.days,
        "duration_minutes": request.duration_minutes,
        "total_cases": len(assignments),
        "scheduled_cases": scheduled_count,
        "unscheduled_cases": (
            len(assignments) - scheduled_count
        ),
        "assignments": assignments,
    }
