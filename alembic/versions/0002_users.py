"""Accounts and per-user data.

Adds the app_user and auth_session tables and a user_id column on every table that holds a
person's data. Rows that already exist are given the owner "local", which is the single user of
single-user mode, so nothing is lost on an existing install.

Migration 0001 builds tables from the current models, so a brand-new database already has all of
this by the time this runs. Every step therefore checks before it changes anything.
"""

import sqlalchemy as sa
from alembic import op
from app import models  # noqa: F401
from sqlmodel import SQLModel

revision = "0002_users"
down_revision = "0001_initial"
branch_labels = None
depends_on = None

TENANT_TABLES = (
    "import_batch",
    "canonical_tx",
    "import_issue",
    "exception_record",
    "exception_related_tx",
    "matched_transfer",
    "resolution_event",
    "connector_profile",
    "webhook_config",
    "webhook_delivery",
    "job",
    "idempotency_key",
)


def _indexes(bind: sa.engine.Connection, table: str) -> dict[str, dict]:
    return {item["name"]: item for item in sa.inspect(bind).get_indexes(table)}


def upgrade() -> None:
    bind = op.get_bind()

    for name in ("app_user", "auth_session"):
        SQLModel.metadata.tables[name].create(bind, checkfirst=True)

    for table in TENANT_TABLES:
        columns = {col["name"] for col in sa.inspect(bind).get_columns(table)}
        if "user_id" not in columns:
            op.add_column(
                table,
                sa.Column("user_id", sa.String(), nullable=False, server_default="local"),
            )
        if f"ix_{table}_user_id" not in _indexes(bind, table):
            op.create_index(f"ix_{table}_user_id", table, ["user_id"])

    # A fingerprint was unique across the whole table. It must be unique per user instead.
    existing = _indexes(bind, "exception_record")
    if "ix_exception_fingerprint" in existing:
        op.drop_index("ix_exception_fingerprint", table_name="exception_record")
    if "ix_exception_user_fingerprint" not in existing:
        op.create_index(
            "ix_exception_user_fingerprint",
            "exception_record",
            ["user_id", "fingerprint"],
            unique=True,
        )

    # Same for saved column mappings: unique per user, not across everyone.
    existing = _indexes(bind, "connector_profile")
    old = existing.get("ix_connector_profile_header_signature")
    if old is not None and old.get("unique"):
        op.drop_index("ix_connector_profile_header_signature", table_name="connector_profile")
        op.create_index(
            "ix_connector_profile_header_signature", "connector_profile", ["header_signature"]
        )
    if "ix_connector_user_signature" not in existing:
        op.create_index(
            "ix_connector_user_signature",
            "connector_profile",
            ["user_id", "header_signature"],
            unique=True,
        )


def downgrade() -> None:
    # Forward-only. Dropping user_id would merge every person's data into one pile.
    raise NotImplementedError("0002_users cannot be reversed without destroying data ownership.")
