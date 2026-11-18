from datetime import datetime
from uuid import UUID, uuid4

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID as PGUUID
from sqlalchemy.orm import Mapped, mapped_column

from backend.app.db.base import Base


class Petition(Base):
    __tablename__ = "petitions"

    id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )

    case_id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True),
        ForeignKey("cases.id"),
        nullable=False,
        index=True,
    )

    petition_number: Mapped[str] = mapped_column(
        String(50),
        unique=True,
        index=True,
        nullable=False,
    )

    petition_type: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    title: Mapped[str] = mapped_column(
        String(500),
        nullable=False,
    )

    description: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )
    
    legal_provisions: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    legal_grounds: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    legal_precedents: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    factual_statement: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    supporting_documents: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    affected_people_count: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True,
    )

    public_service_impact: Mapped[bool | None] = mapped_column(
        Boolean,
        nullable=True,
    )

    public_safety_impact: Mapped[bool | None] = mapped_column(
        Boolean,
        nullable=True,
    )

    public_resource_environment_impact: Mapped[bool | None] = mapped_column(
        Boolean,
        nullable=True,
    )

    status: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        default="SUBMITTED",
    )

    rejection_reason: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    resubmission_count: Mapped[int] = mapped_column(
        default=0,
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=datetime.utcnow,
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
    )