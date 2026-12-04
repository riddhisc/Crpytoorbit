"""Password reset links.

Adds the password_reset table. Migration 0001 builds tables from the current models, so a brand-new
database already has it; the create therefore checks first.
"""

from alembic import op
from app import models  # noqa: F401
from sqlmodel import SQLModel

revision = "0004_password_reset"
down_revision = "0003_match_snapshots"
branch_labels = None
depends_on = None


def upgrade() -> None:
    SQLModel.metadata.tables["password_reset"].create(op.get_bind(), checkfirst=True)


def downgrade() -> None:
    raise NotImplementedError("0004_password_reset is forward-only.")
