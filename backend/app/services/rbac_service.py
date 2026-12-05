from backend.app.schemas.rbac import (
    Permission,
    ROLE_PERMISSIONS,
    UserRole,
    normalize_role,
)


class RBACService:
    def has_permission(
        self,
        role: str | UserRole,
        permission: Permission,
    ) -> bool:
        normalized_role = normalize_role(role)
        return (
            normalized_role is not None
            and permission in ROLE_PERMISSIONS.get(normalized_role, set())
        )