import pytest
from fastapi import HTTPException

from backend.app.auth.rbac import require_permission
from backend.app.schemas.rbac import Permission, UserRole


def test_allowed_permission():
    require_permission(
        UserRole.JUDGE,
        Permission.VIEW_CASES,
    )


def test_denied_permission():
    with pytest.raises(HTTPException) as exc:
        require_permission(
            UserRole.CLERK,
            Permission.SCORE_CASE,
        )

    assert exc.value.status_code == 403
    assert exc.value.detail == "Permission denied"


def test_admin_permission():
    require_permission(
        UserRole.ADMIN,
        Permission.MANAGE_USERS,
    )