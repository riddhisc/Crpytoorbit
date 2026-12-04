"""Match-rate figures and the snapshot written after every reconcile run.

Headline definition (records-based): 100 minus the share of imported records that are tied to an
open exception. The older transfer-based figure is still reported next to it.
"""

from decimal import Decimal
from typing import Any

from sqlmodel import Session, col, func, select

from app.models import (
    CanonicalTx,
    ExceptionRecord,
    ExceptionRelatedTx,
    MatchedTransfer,
    MatchSnapshot,
)
from app.tenancy import owned

HUNDRED = Decimal("100")
CENT = Decimal("0.01")


def records_metrics(session: Session) -> dict[str, Any]:
    """Records-based match rate. An empty desk reports 0 records and 0 %, and the UI shows its
    empty state instead of the figure."""
    total = int(
        session.exec(
            select(func.count()).select_from(CanonicalTx).where(*owned(session, CanonicalTx))
        ).one()
    )
    open_ids = {
        str(row)
        for row in session.exec(
            select(ExceptionRecord.id).where(
                ExceptionRecord.status == "open", *owned(session, ExceptionRecord)
            )
        ).all()
    }
    tied: set[str] = set()
    if open_ids:
        for link in session.exec(
            select(ExceptionRelatedTx).where(*owned(session, ExceptionRelatedTx))
        ).all():
            if link.exception_id in open_ids:
                tied.add(link.tx_id)
    pct = Decimal("0")
    if total:
        pct = (HUNDRED - Decimal(len(tied)) / Decimal(total) * HUNDRED).quantize(CENT)
        pct = max(Decimal("0"), min(HUNDRED, pct))
    return {
        "total_records": total,
        "records_in_open_exceptions": len(tied),
        "records_matched_pct": pct,
        "open_exceptions": len(open_ids),
    }


def transfers_matched_pct(session: Session) -> Decimal:
    """Matched transfer legs divided by transfers. Same definition as Summary.matched_pct."""
    transfers = int(
        session.exec(
            select(func.count())
            .select_from(CanonicalTx)
            .where(
                CanonicalTx.excluded == False,  # noqa: E712
                col(CanonicalTx.kind).in_(["TRANSFER_IN", "TRANSFER_OUT"]),
                *owned(session, CanonicalTx),
            )
        ).one()
    )
    matched = int(
        session.exec(
            select(func.count())
            .select_from(MatchedTransfer)
            .where(*owned(session, MatchedTransfer))
        ).one()
    )
    if not transfers:
        return Decimal("0")
    return (Decimal(matched * 2) / Decimal(transfers) * HUNDRED).quantize(CENT)


def current_rate(session: Session) -> dict[str, Any]:
    metrics = records_metrics(session)
    return {**metrics, "transfers_matched_pct": transfers_matched_pct(session)}


def record_snapshot(session: Session, trigger: str = "reconcile") -> MatchSnapshot:
    """Append a reading. Called at the end of every reconcile run."""
    rate = current_rate(session)
    snapshot = MatchSnapshot(
        trigger=trigger,
        total_records=int(rate["total_records"]),
        records_in_open_exceptions=int(rate["records_in_open_exceptions"]),
        records_matched_pct=Decimal(str(rate["records_matched_pct"])),
        transfers_matched_pct=Decimal(str(rate["transfers_matched_pct"])),
        open_exceptions=int(rate["open_exceptions"]),
    )
    session.add(snapshot)
    session.commit()
    return snapshot


def history(session: Session, limit: int = 30) -> list[MatchSnapshot]:
    """The latest `limit` readings, oldest first, ready to plot."""
    rows = session.exec(
        select(MatchSnapshot)
        .where(*owned(session, MatchSnapshot))
        .order_by(col(MatchSnapshot.created_at).desc())
        .limit(limit)
    ).all()
    return list(reversed(rows))
