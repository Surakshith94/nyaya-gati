from uuid import UUID

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from backend.app.models.notification import Notification


class NotificationService:
    @staticmethod
    def create(
        db: Session,
        *,
        user_id: UUID,
        notification_type: str,
        title: str,
        message: str,
        case_id: UUID | None = None,
    ) -> Notification:
        notification = Notification(
            user_id=user_id,
            case_id=case_id,
            notification_type=notification_type,
            title=title,
            message=message,
            is_read=False,
        )

        db.add(notification)
        db.flush()

        return notification

    @staticmethod
    def get_for_user(
        db: Session,
        *,
        user_id: UUID,
        unread_only: bool = False,
        limit: int = 50,
    ) -> list[Notification]:
        query = (
            select(Notification)
            .where(Notification.user_id == user_id)
            .order_by(Notification.created_at.desc())
            .limit(limit)
        )

        if unread_only:
            query = query.where(Notification.is_read.is_(False))

        return list(db.scalars(query).all())

    @staticmethod
    def get_unread_count(
        db: Session,
        *,
        user_id: UUID,
    ) -> int:
        query = select(Notification).where(
            Notification.user_id == user_id,
            Notification.is_read.is_(False),
        )

        return len(db.scalars(query).all())

    @staticmethod
    def mark_as_read(
        db: Session,
        *,
        notification_id: UUID,
        user_id: UUID,
    ) -> Notification | None:
        notification = db.scalar(
            select(Notification).where(
                Notification.id == notification_id,
                Notification.user_id == user_id,
            )
        )

        if notification is None:
            return None

        notification.is_read = True
        db.flush()

        return notification

    @staticmethod
    def mark_all_as_read(
        db: Session,
        *,
        user_id: UUID,
    ) -> int:
        result = db.execute(
            update(Notification)
            .where(
                Notification.user_id == user_id,
                Notification.is_read.is_(False),
            )
            .values(is_read=True)
        )

        db.flush()

        return result.rowcount