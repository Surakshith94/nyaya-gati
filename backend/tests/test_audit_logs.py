from backend.app.models.audit_log import AuditLog
from backend.app.services.audit_log_service import AuditLogService


def test_create_audit_log(db_session):
    service = AuditLogService()

    log = service.create_log(
        db=db_session,
        user_id=None,
        action="CREATE",
        entity_type="CASE",
        entity_id="test-case-001",
        details="Test audit entry",
    )

    assert log.id is not None
    assert log.action == "CREATE"
    assert log.entity_type == "CASE"
    assert log.entity_id == "test-case-001"
    assert log.details == "Test audit entry"

def test_list_audit_logs_returns_newest_first(db_session):
    service = AuditLogService()

    service.create_log(
        db=db_session,
        user_id=None,
        action="CREATE",
        entity_type="CASE",
        entity_id="case-001",
    )

    service.create_log(
        db=db_session,
        user_id=None,
        action="UPDATE",
        entity_type="CASE",
        entity_id="case-001",
    )

    logs = service.list_logs(db=db_session)

    assert len(logs) >= 2
    assert logs[0].created_at >= logs[1].created_at
    assert logs[0].action == "UPDATE"
    assert logs[1].action == "CREATE"

def test_audit_logs_require_permission():
    from backend.app.schemas.rbac import Permission, UserRole
    from backend.app.services.rbac_service import RBACService

    service = RBACService()

    assert service.has_permission(
        UserRole.ADMIN,
        Permission.VIEW_AUDIT_LOGS,
    )

    assert service.has_permission(
        UserRole.JUDGE,
        Permission.VIEW_AUDIT_LOGS,
    )

    assert not service.has_permission(
        UserRole.CLERK,
        Permission.VIEW_AUDIT_LOGS,
    )