from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.app.auth.permissions import require_permission
from backend.app.db.session import get_db
from backend.app.models.user import User
from backend.app.schemas.rbac import Permission
from backend.app.schemas.user import UserCreateRequest, UserResponse
from backend.app.services.user_service import UserService


router = APIRouter(prefix="/users", tags=["Users"])

user_service = UserService()


@router.post("/", response_model=UserResponse)
def create_user(
    request: UserCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.MANAGE_USERS)
    ),
):
    user = user_service.create_user(
        db=db,
        username=request.username,
        password=request.password,
        role=request.role,
    )

    return UserResponse(
        id=str(user.id),
        username=user.username,
        role=user.role,
        is_active=user.is_active,
    )