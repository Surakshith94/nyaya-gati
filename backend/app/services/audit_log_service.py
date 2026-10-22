from uuid import UUID

from sqlalchemy.orm import Session

from backend.app.models.audit_log import AuditLog


class AuditLogService:

    def create_log(
        self,
        db: Session,
        user_id: UUID | None,
        action: str,
        entity_type: str,
        entity_id: str | None = None,
        details: str | None = None,
    ) -> AuditLog:
        log = AuditLog(
            user_id=user_id,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            details=details,
        )

        db.add(log)
        db.commit()
        db.refresh(log)

        return log

    def list_logs(
        self,
        db: Session,
        limit: int = 100,
    ) -> list[AuditLog]:
        return (
            db.query(AuditLog)
            .order_by(AuditLog.created_at.desc())
            .limit(limit)
            .all()
        )