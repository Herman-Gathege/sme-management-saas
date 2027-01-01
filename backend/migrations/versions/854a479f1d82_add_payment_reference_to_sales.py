"""add payment_reference to sales

Revision ID: 854a479f1d82
Revises: 498b5284b236
Create Date: 2027-01-01 08:50:00.000000

Adds an optional M-Pesa / bank / card transaction reference to sales.
Cash and credit sales keep NULL; no backfill required.
"""

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = "854a479f1d82"
down_revision = "498b5284b236"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "sales",
        sa.Column("payment_reference", sa.String(length=100), nullable=True),
    )


def downgrade():
    op.drop_column("sales", "payment_reference")