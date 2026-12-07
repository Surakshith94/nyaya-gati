from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.app.auth.permissions import require_permission
from backend.app.db.session import get_db
from backend.app.models.user import User
from backend.app.schemas.rbac import Permission, UserRole, normalize_role
from backend.app.schemas.user import UserCreateRequest, UserResponse
from backend.app.services.audit_log_service import AuditLogService
from backend.app.services.user_service import UserService


router = APIRouter(prefix="/users", tags=["Users"])

user_service = UserService()
audit_log_service = AuditLogService()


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

    audit_log_service.create_log(
        db=db,
        user_id=current_user.id,
        action="CREATE",
        entity_type="USER",
        entity_id=str(user.id),
        details=f"User {user.username} created",
    )

    return UserResponse(
        id=str(user.id),
        username=user.username,
        role=user.role,
        is_active=user.is_active,
    )

@router.get("/", response_model=list[UserResponse])
def list_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.MANAGE_USERS)
    ),
):
    users = user_service.list_users(db=db)

    return [
        UserResponse(
            id=str(user.id),
            username=user.username,
            role=user.role,
            is_active=user.is_active,
        )
        for user in users
    ]

@router.get("/assignable", response_model=list[UserResponse])
def list_assignable_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permission(Permission.CREATE_CASE)
    ),
):
    users = user_service.list_users(db=db)
    return [
        UserResponse(
            id=str(user.id),
            username=user.username,
            role=user.role,
            is_active=user.is_active,
        )
        for user in users
        if user.is_active and normalize_role(user.role) in {UserRole.LAWYER, UserRole.LITIGANT}
    ]
