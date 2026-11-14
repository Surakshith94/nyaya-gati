from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.app.auth.permissions import require_permission
from backend.app.db.dependencies import get_db
from backend.app.models.user import User
from backend.app.schemas.dashboard import JudgeDashboardResponse
from backend.app.schemas.rbac import Permission
from backend.app.services.dashboard_service import DashboardService


router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"],
)

dashboard_service = DashboardService()


@router.get(
    "/judge",
    response_model=JudgeDashboardResponse,
)
def get_judge_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.VIEW_CASES)
    ),
):
    return dashboard_service.get_judge_dashboard(db=db)