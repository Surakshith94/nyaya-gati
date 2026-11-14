import uuid
from datetime import date, datetime

from sqlalchemy import Date, DateTime, Float, ForeignKey, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from backend.app.db.base import Base


class TimelinePrediction(Base):
    __tablename__ = "timeline_predictions"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    case_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("cases.id"),
        nullable=False,
        index=True,
    )

    snapshot_date: Mapped[date] = mapped_column(
        Date,
        nullable=False,
    )

    predicted_total_duration_days: Mapped[float] = mapped_column(
        Float,
        nullable=False,
    )

    predicted_remaining_duration_days: Mapped[float] = mapped_column(
        Float,
        nullable=False,
    )
    
    confidence_interval_lower_days: Mapped[float] = mapped_column(
        Float,
        nullable=False,
    )

    confidence_interval_upper_days: Mapped[float] = mapped_column(
        Float,
        nullable=False,
    )

    confidence_level: Mapped[float] = mapped_column(
        Float,
        nullable=False,
        default=0.90,
    )

    estimated_disposal_date_lower: Mapped[date] = mapped_column(
        Date,
        nullable=False,
    )

    estimated_disposal_date_upper: Mapped[date] = mapped_column(
        Date,
        nullable=False,
    )

    estimated_disposal_date: Mapped[date] = mapped_column(
        Date,
        nullable=False,
    )

    model_name: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    model_version: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
        nullable=False,
    )