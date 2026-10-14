from backend.app.schemas.rbac import (
    Permission,
    ROLE_PERMISSIONS,
    UserRole,
)


class RBACService:
    def has_permission(
        self,
        role: UserRole,
        permission: Permission,
    ) -> bool:
        return permission in ROLE_PERMISSIONS.get(role, set())