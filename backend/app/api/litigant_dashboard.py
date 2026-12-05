from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.auth.permissions import require_permission
from backend.app.db.session import get_db
from backend.app.models.user import User
from backend.app.schemas.rbac import Permission, UserRole, normalize_role
from backend.app.schemas.litigant_dashboard import LitigantDashboardResponse
from backend.app.services.litigant_dashboard_service import LitigantDashboardService


router = APIRouter(
    prefix="/dashboard/litigant",
    tags=["Litigant Dashboard"],
)

dashboard_service = LitigantDashboardService()


@router.get(
    "",
    response_model=LitigantDashboardResponse,
)
def get_litigant_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.VIEW_CASES)
    ),
):
    if normalize_role(current_user.role) != UserRole.LITIGANT:
        raise HTTPException(
            status_code=403,
            detail="Litigant role required",
        )

    return dashboard_service.get_dashboard(
        db=db,
        litigant_id=current_user.id,
    )