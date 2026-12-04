"""Profile fields on the user: display name and avatar.

Migration 0001 builds tables from the current models, so a brand-new database already has these
columns by the time this runs. Every step checks before it changes anything.
"""

import sqlalchemy as sa
from alembic import op
from app import models  # noqa: F401

revision = "0005_user_profile"
down_revision = "0004_password_reset"
branch_labels = None
depends_on = None

_COLUMNS = (
    ("display_name", sa.String()),
    ("avatar_mime", sa.String()),
    ("avatar_data", sa.LargeBinary()),
    ("avatar_updated_at", sa.DateTime()),
)


def upgrade() -> None:
    bind = op.get_bind()
    existing = {col["name"] for col in sa.inspect(bind).get_columns("app_user")}
    for name, kind in _COLUMNS:
        if name not in existing:
            op.add_column("app_user", sa.Column(name, kind, nullable=True))


def downgrade() -> None:
    # Forward-only, like the other migrations here. The columns are harmless to keep.
    raise NotImplementedError("0005_user_profile is forward-only.")
