import uuid
from datetime import datetime

from sqlalchemy import DateTime, Float, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from backend.app.db.base import Base


class CasePrioritization(Base):
    __tablename__ = "case_prioritizations"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    case_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        nullable=False,
        index=True,
    )

    merit_score: Mapped[float] = mapped_column(
        Float,
        nullable=False,
    )

    urgency_score: Mapped[float] = mapped_column(
        Float,
        nullable=False,
    )

    merit_decision: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
    )

    urgency_priority: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
    )

    final_priority: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
        nullable=False,
    )