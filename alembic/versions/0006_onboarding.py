"""When the person finished the first-time tour.

Migration 0001 builds tables from the current models, so a brand-new database already has this
column by the time this runs. The step checks before it changes anything.
"""

import sqlalchemy as sa
from alembic import op
from app import models  # noqa: F401

revision = "0006_onboarding"
down_revision = "0005_user_profile"
branch_labels = None
depends_on = None

_COLUMNS = (("onboarded_at", sa.DateTime()),)


def upgrade() -> None:
    bind = op.get_bind()
    existing = {col["name"] for col in sa.inspect(bind).get_columns("app_user")}
    for name, kind in _COLUMNS:
        if name not in existing:
            op.add_column("app_user", sa.Column(name, kind, nullable=True))


def downgrade() -> None:
    # Forward-only, like the other migrations here. The columns are harmless to keep.
    raise NotImplementedError("0006_onboarding is forward-only.")
