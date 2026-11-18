"""add petition merit inputs

Revision ID: 6ce7a3ca1203
Revises: 84ab45b08789
Create Date: 2026-11-18 09:47:05.971136

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '6ce7a3ca1203'
down_revision: Union[str, Sequence[str], None] = '84ab45b08789'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "petitions",
        sa.Column("legal_provisions", sa.Text(), nullable=True),
    )
    op.add_column(
        "petitions",
        sa.Column("legal_grounds", sa.Text(), nullable=True),
    )
    op.add_column(
        "petitions",
        sa.Column("legal_precedents", sa.Text(), nullable=True),
    )
    op.add_column(
        "petitions",
        sa.Column("factual_statement", sa.Text(), nullable=True),
    )
    op.add_column(
        "petitions",
        sa.Column("supporting_documents", sa.Text(), nullable=True),
    )
    op.add_column(
        "petitions",
        sa.Column("affected_people_count", sa.Integer(), nullable=True),
    )
    op.add_column(
        "petitions",
        sa.Column("public_service_impact", sa.Boolean(), nullable=True),
    )
    op.add_column(
        "petitions",
        sa.Column("public_safety_impact", sa.Boolean(), nullable=True),
    )
    op.add_column(
        "petitions",
        sa.Column("public_resource_environment_impact", sa.Boolean(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("petitions", "public_resource_environment_impact")
    op.drop_column("petitions", "public_safety_impact")
    op.drop_column("petitions", "public_service_impact")
    op.drop_column("petitions", "affected_people_count")
    op.drop_column("petitions", "supporting_documents")
    op.drop_column("petitions", "factual_statement")
    op.drop_column("petitions", "legal_precedents")
    op.drop_column("petitions", "legal_grounds")
    op.drop_column("petitions", "legal_provisions")
