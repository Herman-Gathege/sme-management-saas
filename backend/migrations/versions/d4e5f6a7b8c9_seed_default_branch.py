"""Seed default branch and device per organization

Revision ID: d4e5f6a7b8c9
Revises: f1a2b3c4d5e6
Create Date: 2026-12-31 22:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


revision = 'd4e5f6a7b8c9'
down_revision = 'f1a2b3c4d5e6'
branch_labels = None
depends_on = None


def upgrade():
    # Seed one default branch per organization that has none
    op.execute("""
        INSERT INTO branches (organization_id, name, is_active, created_at)
        SELECT o.id, o.name || ' - Main Branch', TRUE, NOW()
        FROM organizations o
        WHERE NOT EXISTS (
            SELECT 1 FROM branches b WHERE b.organization_id = o.id
        )
    """)

    # Seed one default device per branch that has none
    op.execute("""
        INSERT INTO devices (branch_id, device_serial, is_active, created_at)
        SELECT b.id, 'POS-1', TRUE, NOW()
        FROM branches b
        WHERE NOT EXISTS (
            SELECT 1 FROM devices d WHERE d.branch_id = b.id
        )
    """)

    # Backfill users.branch_id for owner/staff users missing it
    op.execute("""
        UPDATE users
        SET branch_id = (
            SELECT b.id FROM branches b
            WHERE b.organization_id = users.organization_id
            ORDER BY b.id LIMIT 1
        )
        WHERE branch_id IS NULL
          AND organization_id IS NOT NULL
          AND role IN ('owner', 'staff')
    """)


def downgrade():
    # Remove seeded branches/devices by name/serial heuristic
    op.execute("DELETE FROM devices WHERE device_serial = 'POS-1'")
    op.execute("DELETE FROM branches WHERE name LIKE '% - Main Branch'")
