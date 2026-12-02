"""Persist exception status changes and the audit trail."""

from sqlmodel import Session, select

from app.errors import AppError
from app.models import CanonicalTx, ExceptionRecord, ExceptionRelatedTx, ResolutionEvent, utcnow
from app.services.reasons import find_option
from app.tenancy import get_owned

ALLOWED = {"open", "resolved", "ignored"}


def apply_status(
    session: Session,
    exc: ExceptionRecord,
    status: str,
    note: str,
    actor: str,
    reason_code: str | None = None,
) -> ExceptionRecord:
    if status not in ALLOWED:
        raise AppError(422, "VALIDATION_ERROR", "Status must be open, resolved, or ignored.")
    if reason_code:
        option = find_option(exc.type, reason_code)
        if option is None or option.status != status:
            raise AppError(
                422,
                "VALIDATION_ERROR",
                f"'{reason_code}' is not a valid reason to set this {exc.type} exception to "
                f"{status}.",
            )
        # The label doubles as the note when the person typed none, so the audit log reads well.
        note = note.strip() or option.label
    if status == "open":
        reason_code = None
    if status in {"resolved", "ignored"} and not note.strip():
        raise AppError(
            422, "VALIDATION_ERROR", "A note is required to resolve or ignore an exception."
        )
    previous = exc.status
    exc.status = status
    exc.resolution_note = note.strip() or None
    exc.reason_code = reason_code
    exc.resolved_at = utcnow() if status != "open" else None
    exc.updated_at = utcnow()
    session.add(exc)
    session.add(
        ResolutionEvent(
            exception_id=exc.id,
            from_status=previous,
            to_status=status,
            note=exc.resolution_note,
            reason_code=reason_code,
            actor=actor,
        )
    )
    if exc.type == "DUPLICATE_TRADE":
        _sync_duplicate_flag(session, exc, status)
    session.commit()
    session.refresh(exc)
    return exc


def _sync_duplicate_flag(session: Session, exc: ExceptionRecord, status: str) -> None:
    links = session.exec(
        select(ExceptionRelatedTx).where(ExceptionRelatedTx.exception_id == exc.id)
    ).all()
    txs = [get_owned(session, CanonicalTx, link.tx_id) for link in links]
    present = [tx for tx in txs if tx is not None]
    if len(present) < 2:
        return
    secondary = sorted(present, key=lambda tx: tx.source_row)[-1]
    secondary.excluded = status != "resolved"
    session.add(secondary)
