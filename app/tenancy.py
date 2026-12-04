"""Per-user data isolation, enforced in one place.

Every table that holds a person's data has a ``user_id`` column. A session that belongs to a user
carries that id in ``session.info``; two hooks then do the work so individual queries cannot forget:

* every ORM SELECT gets ``user_id = <that user>`` added for each tenant table it touches, and
* every new row is stamped with that user's id when it is flushed.

Sessions without a tenant id (health checks, sign-in, migrations) are not filtered. They are created
only through ``system_session`` and never serve data routes.

Raw SQL and bulk deletes do not pass through the SELECT hook, so those call sites filter by hand.
"""

from __future__ import annotations

from typing import Any

from sqlalchemy import delete, event
from sqlalchemy.orm import Session as SASession
from sqlalchemy.orm import with_loader_criteria

from app.models import (
    CanonicalTx,
    ConnectorProfile,
    ExceptionRecord,
    ExceptionRelatedTx,
    IdempotencyKey,
    ImportBatch,
    ImportIssue,
    Job,
    MatchedTransfer,
    MatchSnapshot,
    ResolutionEvent,
    WebhookConfig,
    WebhookDelivery,
)

TENANT_KEY = "tenant_id"
ACTOR_KEY = "actor"
LOCAL_USER_ID = "local"

# Children first, so a purge never leaves a row pointing at a deleted parent.
TENANT_MODELS: tuple[type, ...] = (
    MatchSnapshot,
    ResolutionEvent,
    ExceptionRelatedTx,
    MatchedTransfer,
    ImportIssue,
    WebhookDelivery,
    ExceptionRecord,
    CanonicalTx,
    ImportBatch,
    Job,
    IdempotencyKey,
    ConnectorProfile,
    WebhookConfig,
)

_installed = False


def tenant_id(session: Any) -> str | None:
    """The user this session belongs to, or None for an unscoped system session."""
    value = session.info.get(TENANT_KEY)
    return value if isinstance(value, str) and value else None


def require_tenant(session: Any) -> str:
    """For code that must never run unscoped, such as hand-written SQL."""
    value = tenant_id(session)
    if value is None:
        raise RuntimeError("This operation needs a session that belongs to a user.")
    return value


def owned(session: Any, model: Any) -> list[Any]:
    """Explicit ownership criteria, as a second guard next to the automatic hook.

    Empty for an unscoped system session. Use as ``select(Model).where(*owned(session, Model))``.
    """
    tenant = tenant_id(session)
    return [] if tenant is None else [model.user_id == tenant]


def get_owned(session: Any, model: Any, key: Any) -> Any:
    """``session.get`` that also refuses a row owned by someone else, whatever the hook does."""
    row = session.get(model, key)
    tenant = tenant_id(session)
    if row is not None and tenant is not None and getattr(row, "user_id", tenant) != tenant:
        return None
    return row


def purge_tenant(session: Any, user_id: str) -> None:
    """Delete every row a user owns. The caller commits."""
    for model in TENANT_MODELS:
        session.execute(delete(model).where(model.user_id == user_id))  # type: ignore[attr-defined]


def install() -> None:
    """Register the session hooks once per process."""
    global _installed
    if _installed:
        return
    _installed = True

    @event.listens_for(SASession, "do_orm_execute")
    def _scope_reads(state: Any) -> None:
        tenant = tenant_id(state.session)
        if tenant is None:
            return
        if not state.is_select or state.is_column_load or state.is_relationship_load:
            return
        state.statement = state.statement.options(
            *[
                with_loader_criteria(model, model.user_id == tenant, include_aliases=True)  # type: ignore[attr-defined]
                for model in TENANT_MODELS
            ]
        )

    @event.listens_for(SASession, "before_flush")
    def _stamp_writes(session: Any, _context: Any, _instances: Any) -> None:
        tenant = tenant_id(session)
        if tenant is None:
            return
        for obj in session.new:
            if not isinstance(obj, TENANT_MODELS):
                continue
            row: Any = obj
            owner = getattr(row, "user_id", "")
            if not owner:
                row.user_id = tenant
            elif owner != tenant:
                raise PermissionError("Refusing to write a row that belongs to another user.")


install()
