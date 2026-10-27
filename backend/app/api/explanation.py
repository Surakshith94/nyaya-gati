from fastapi import APIRouter, Depends

from backend.app.auth.permissions import require_permission
from backend.app.models.user import User
from backend.app.schemas.explanation import CaseExplanationResponse
from backend.app.schemas.merit import MeritScoreRequest
from backend.app.schemas.rbac import Permission
from backend.app.schemas.urgency import UrgencyScoreRequest
from backend.app.services.explanation_service import ExplanationService
from sqlalchemy.orm import Session

from backend.app.db.session import get_db
from backend.app.services.audit_log_service import AuditLogService


router = APIRouter(
    prefix="/explanation",
    tags=["Explainable AI"],
)

explanation_service = ExplanationService()
audit_log_service = AuditLogService()

@router.post(
    "/score",
    response_model=CaseExplanationResponse,
)
def explain_case(
    merit_request: MeritScoreRequest,
    urgency_request: UrgencyScoreRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.VIEW_EXPLANATION)
    ),
):
    result = explanation_service.explain(
        merit_request,
        urgency_request,
    )

    audit_log_service.create_log(
        db=db,
        user_id=current_user.id,
        action="EXPLAIN",
        entity_type="CASE",
        details="Case explanation generated",
    )

    return result