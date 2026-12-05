from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.auth.dependencies import get_current_user
from backend.app.auth.jwt import create_access_token
from backend.app.auth.password import verify_password
from backend.app.db.session import get_db
from backend.app.models.user import User
from backend.app.schemas.auth import LoginRequest, LoginResponse
from backend.app.schemas.rbac import normalize_role
from backend.app.services.audit_log_service import AuditLogService

router = APIRouter(prefix="/auth", tags=["Authentication"])

audit_log_service = AuditLogService()


@router.post("/login", response_model=LoginResponse)
def login(
    request: LoginRequest,
    db: Session = Depends(get_db),
):
    user = (
        db.query(User)
        .filter(User.username == request.username)
        .first()
    )

    if user is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid username or password",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=403,
            detail="User account is inactive",
        )

    if not verify_password(request.password, user.password_hash):
        raise HTTPException(
            status_code=401,
            detail="Invalid username or password",
        )

    role = normalize_role(user.role)
    if role is None:
        raise HTTPException(status_code=403, detail="User role is not recognized")

    access_token = create_access_token(
        user_id=str(user.id),
        role=role.value,
    )

    audit_log_service.create_log(
        db=db,
        user_id=user.id,
        action="LOGIN",
        entity_type="USER",
        entity_id=str(user.id),
        details=f"User {user.username} logged in",
    )

    return LoginResponse(
        access_token=access_token,
        token_type="bearer",
    )


@router.get("/me")
def get_me(
    current_user: User = Depends(get_current_user),
):
    role = normalize_role(current_user.role)
    if role is None:
        raise HTTPException(status_code=403, detail="User role is not recognized")

    return {
        "id": str(current_user.id),
        "username": current_user.username,
        "role": role.value,
        "is_active": current_user.is_active,
    }