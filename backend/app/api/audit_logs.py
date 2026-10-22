from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.app.auth.permissions import require_permission
from backend.app.db.session import get_db
from backend.app.models.audit_log import AuditLog
from backend.app.schemas.audit_log import AuditLogResponse
from backend.app.schemas.rbac import Permission
from backend.app.services.audit_log_service import AuditLogService


router = APIRouter(prefix="/audit-logs", tags=["Audit Logs"])

audit_log_service = AuditLogService()


@router.get(
    "/",
    response_model=list[AuditLogResponse],
    dependencies=[Depends(require_permission(Permission.VIEW_AUDIT_LOGS))],
)
def list_audit_logs(
    limit: int = 100,
    db: Session = Depends(get_db),
):
    return audit_log_service.list_logs(
        db=db,
        limit=limit,
    )