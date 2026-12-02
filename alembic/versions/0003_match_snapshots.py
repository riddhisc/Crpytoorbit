"""Match-rate snapshots and structured resolution reasons.

Adds the match_snapshot table (one row per reconcile run, for the dashboard sparkline) and a
nullable reason_code column on exception_record and resolution_event.

Migration 0001 builds tables from the current models, so a brand-new database already has all of
this by the time this runs. Every step therefore checks before it changes anything.
"""

import sqlalchemy as sa
from alembic import op
from app import models  # noqa: F401
from sqlmodel import SQLModel

revision = "0003_match_snapshots"
down_revision = "0002_users"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    SQLModel.metadata.tables["match_snapshot"].create(bind, checkfirst=True)
    for table in ("exception_record", "resolution_event"):
        columns = {col["name"] for col in sa.inspect(bind).get_columns(table)}
        if "reason_code" not in columns:
            op.add_column(table, sa.Column("reason_code", sa.String(), nullable=True))


def downgrade() -> None:
    # Forward-only, like 0002. The data is cheap to rebuild, but the columns are harmless to keep.
    raise NotImplementedError("0003_match_snapshots is forward-only.")
