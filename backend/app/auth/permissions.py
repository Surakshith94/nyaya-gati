from fastapi import Depends, HTTPException

from backend.app.auth.dependencies import get_current_user
from backend.app.models.user import User
from backend.app.schemas.rbac import Permission
from backend.app.services.rbac_service import RBACService

rbac_service = RBACService()


def require_permission(permission: Permission):
    def permission_checker(
        current_user: User = Depends(get_current_user),
    ) -> User:
        if not rbac_service.has_permission(
            current_user.role,
            permission,
        ):
            raise HTTPException(
                status_code=403,
                detail="Permission denied",
            )

        return current_user

    return permission_checker