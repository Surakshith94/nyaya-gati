"""add lawyer assignment to cases

Revision ID: a813c54d2e90
Revises: 6ce7a3ca1203
Create Date: 2026-12-04

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "a813c54d2e90"
down_revision: Union[str, Sequence[str], None] = "6ce7a3ca1203"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "cases",
        sa.Column("lawyer_id", sa.UUID(), nullable=True),
    )
    op.create_foreign_key(
        "fk_cases_lawyer_id_users",
        "cases",
        "users",
        ["lawyer_id"],
        ["id"],
    )
    op.create_index(
        op.f("ix_cases_lawyer_id"),
        "cases",
        ["lawyer_id"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_cases_lawyer_id"), table_name="cases")
    op.drop_constraint("fk_cases_lawyer_id_users", "cases", type_="foreignkey")
    op.drop_column("cases", "lawyer_id")
