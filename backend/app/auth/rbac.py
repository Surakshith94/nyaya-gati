from fastapi import HTTPException

from backend.app.schemas.rbac import Permission, UserRole
from backend.app.services.rbac_service import RBACService


rbac_service = RBACService()


def require_permission(
    role: UserRole,
    permission: Permission,
) -> None:
    if not rbac_service.has_permission(role, permission):
        raise HTTPException(
            status_code=403,
            detail="Permission denied",
        )