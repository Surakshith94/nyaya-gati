from backend.app.schemas.rbac import Permission, UserRole
from backend.app.services.rbac_service import RBACService


def test_admin_has_all_permissions():
    service = RBACService()

    for permission in Permission:
        assert service.has_permission(
            UserRole.ADMIN,
            permission,
        )


def test_judge_permissions():
    service = RBACService()

    assert service.has_permission(
        UserRole.JUDGE,
        Permission.VIEW_CASES,
    )

    assert service.has_permission(
        UserRole.JUDGE,
        Permission.SCORE_CASE,
    )

    assert service.has_permission(
        UserRole.JUDGE,
        Permission.VIEW_EXPLANATION,
    )

    assert not service.has_permission(
        UserRole.JUDGE,
        Permission.CREATE_CASE,
    )

    assert not service.has_permission(
        UserRole.JUDGE,
        Permission.MANAGE_USERS,
    )


def test_clerk_permissions():
    service = RBACService()

    assert service.has_permission(
        UserRole.CLERK,
        Permission.VIEW_CASES,
    )

    assert service.has_permission(
        UserRole.CLERK,
        Permission.CREATE_CASE,
    )

    assert service.has_permission(
        UserRole.CLERK,
        Permission.UPDATE_CASE,
    )

    assert not service.has_permission(
        UserRole.CLERK,
        Permission.SCORE_CASE,
    )

    assert not service.has_permission(
        UserRole.CLERK,
        Permission.MANAGE_USERS,
    )


def test_registrar_permissions():
    service = RBACService()

    assert service.has_permission(
        UserRole.REGISTRAR,
        Permission.CREATE_CASE,
    )

    assert service.has_permission(
        UserRole.REGISTRAR,
        Permission.SCORE_CASE,
    )

    assert service.has_permission(
        UserRole.REGISTRAR,
        Permission.VIEW_EXPLANATION,
    )

    assert not service.has_permission(
        UserRole.REGISTRAR,
        Permission.MANAGE_USERS,
    )