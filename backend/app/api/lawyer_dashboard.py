from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.app.auth.permissions import require_permission
from backend.app.db.dependencies import get_db
from backend.app.models.user import User
from backend.app.schemas.lawyer_dashboard import LawyerDashboardResponse
from backend.app.schemas.rbac import Permission, UserRole, normalize_role
from backend.app.services.lawyer_dashboard_service import (
    LawyerDashboardService,
)


router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"],
)

lawyer_dashboard_service = LawyerDashboardService()


@router.get(
    "/lawyer",
    response_model=LawyerDashboardResponse,
)
def get_lawyer_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.VIEW_CASES)
    ),
):
    if normalize_role(current_user.role) != UserRole.LAWYER:
        from fastapi import HTTPException

        raise HTTPException(
            status_code=403,
            detail="Lawyer dashboard access required",
        )

    return lawyer_dashboard_service.get_dashboard(
        db=db,
        lawyer_id=current_user.id,
    )