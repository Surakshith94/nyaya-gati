from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from backend.app.auth.permissions import require_permission
from backend.app.db.dependencies import get_db
from backend.app.models.case import Case
from backend.app.models.user import User
from backend.app.schemas.rbac import Permission
from backend.app.services.audit_log_service import AuditLogService
from backend.app.services.what_if_service import WhatIfService


router = APIRouter(
    prefix="/what-if",
    tags=["What-if Analysis"],
)

what_if_service = WhatIfService()
audit_log_service = AuditLogService()


class WhatIfRequest(BaseModel):
    current_merit_score: float = Field(ge=0, le=1)
    current_urgency_score: float = Field(ge=0, le=1)
    new_merit_score: float = Field(ge=0, le=1)
    new_urgency_score: float = Field(ge=0, le=1)


@router.post("/cases/{case_id}")
def run_what_if(
    case_id: UUID,
    request: WhatIfRequest,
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

    result = what_if_service.compare(
        current_merit_score=request.current_merit_score,
        current_urgency_score=request.current_urgency_score,
        new_merit_score=request.new_merit_score,
        new_urgency_score=request.new_urgency_score,
    )

    audit_log_service.create_log(
        db=db,
        user_id=current_user.id,
        action="COMPARE",
        entity_type="WHAT_IF",
        entity_id=str(case_id),
        details=(
            f"What-if analysis run for case {case_id}. "
            f"New priority: {result['new_priority']}"
        ),
    )

    return {
        "case_id": str(case_id),
        "case_number": case.case_number,
        **result,
    }