"""Read models added for the Orbit Ledger screens: holdings, asset detail, tax extras, connections.

Nothing here changes how tax is calculated. It reuses compute_fifo and summarize_by_financial_year
and adds grouping, counts, and the list of rules behind the estimate.
"""

from __future__ import annotations

import re
from datetime import datetime
from decimal import Decimal
from typing import Any

from sqlmodel import Session, col, select

from app.config import Settings, get_settings
from app.errors import AppError
from app.models import (
    CanonicalTx,
    ExceptionRecord,
    ImportBatch,
    MatchedTransfer,
    WebhookConfig,
    WebhookDelivery,
)
from app.parsing import as_utc
from app.reconcile.fifo import Lot, TaxSummary, compute_fifo
from app.reconcile.fy import financial_year_label, summarize_by_financial_year
from app.reconcile.matcher import TransferMatch
from app.repositories.analytics import holdings
from app.services.assets import asset_name

# Open exception types that can move the tax estimate. MISSING_FEE only counts when fees are
# treated as part of the cost.
TAX_AFFECTING_TYPES = {
    "UNMATCHED_WITHDRAWAL",
    "UNMATCHED_DEPOSIT",
    "NEGATIVE_BALANCE",
    "DUPLICATE_TRADE",
    "PRICE_DEVIATION",
    "LARGE_TRANSFER_UNEXPLAINED",
}

_FY_PATTERN = re.compile(r"^(?:FY )?(\d{4})-(\d{2})$")


def normalize_fy(value: str) -> str:
    """Accept "FY 2024-25" or "2024-25" and return the label used everywhere else."""
    match = _FY_PATTERN.match(value.strip())
    if match is None:
        raise AppError(422, "VALIDATION_ERROR", "Financial year must look like FY 2024-25.")
    start, end = int(match.group(1)), int(match.group(2))
    if (start + 1) % 100 != end:
        raise AppError(422, "VALIDATION_ERROR", "Financial year must look like FY 2024-25.")
    return f"FY {start}-{match.group(2)}"


def load_fifo(
    session: Session, lot_book: dict[str, list[tuple[Lot, Decimal]]] | None = None
) -> dict[str, TaxSummary]:
    """Run the FIFO engine on this user's transactions, the same way /tax does."""
    settings = get_settings()
    txs = list(session.exec(select(CanonicalTx)).all())
    by_id = {tx.id: tx for tx in txs}
    matches = []
    for row in session.exec(select(MatchedTransfer)).all():
        out_tx = by_id.get(row.out_tx_id)
        in_tx = by_id.get(row.in_tx_id)
        if out_tx and in_tx:
            matches.append(TransferMatch(out_tx, in_tx, row.match_kind, Decimal(str(row.fee_qty))))
    return compute_fifo(txs, matches, settings, lot_book=lot_book)


def _year_dict(item: Any) -> dict[str, Any]:
    return {
        "financial_year": item.financial_year,
        "sales_count": item.sales_count,
        "proceeds_inr": item.proceeds_inr,
        "realized_gain_inr": item.realized_gain_inr,
        "taxable_gain_inr": item.taxable_gain_inr,
        "estimated_tax_inr": item.estimated_tax_inr,
        "tds_inr": item.tds_inr,
    }


def _open_exceptions(session: Session) -> list[ExceptionRecord]:
    return list(session.exec(select(ExceptionRecord).where(ExceptionRecord.status == "open")).all())


def tax_rules(settings: Settings) -> list[dict[str, Any]]:
    """The rules behind the estimate. `applied` says whether the engine really uses the rule."""
    return [
        {
            "key": "flat_rate",
            "label": "Tax rate on gains",
            "value": f"{settings.tax_rate_pct}%",
            "applied": True,
            "configurable_via": "TAX_RATE_PCT",
            "note": "Flat rate on the gain from each sale. Surcharge and 4% health and "
            "education cess are not included, so the real figure can be higher.",
        },
        {
            "key": "cost_only",
            "label": "What counts as cost",
            "value": "Purchase cost only"
            + (", plus buy-side fees" if settings.fees_as_cost else ""),
            "applied": True,
            "configurable_via": "FEES_AS_COST",
            "note": "As we read the rule, only the cost of acquisition is deductible, with no "
            "other expense or allowance. Fees are included only if FEES_AS_COST is on.",
        },
        {
            "key": "no_loss_offset",
            "label": "Losses",
            "value": "Not offset",
            "applied": True,
            "configurable_via": None,
            "note": "Each sale with a gain is taxed on its own. A loss on one sale does not "
            "reduce tax on another and is not carried forward. This is built into the engine "
            "and is not configurable yet.",
        },
        {
            "key": "tds",
            "label": "TDS on sales",
            "value": f"{settings.tds_rate_pct}% of sale proceeds",
            "applied": False,
            "configurable_via": "TDS_RATE_PCT",
            "note": "Shown for reference only. It is not subtracted from the estimate, and the "
            "yearly thresholds (Rs 50,000 for specified persons, Rs 10,000 for others) are not "
            "applied, so the figure can be higher than what was actually deducted.",
        },
    ]


def tax_extras(
    session: Session,
    computed: dict[str, TaxSummary],
    all_sales: list[Any],
    settings: Settings,
    fy: str | None,
) -> dict[str, Any]:
    """Fields added to the /tax response. Existing fields are untouched."""
    by_asset_year: list[dict[str, Any]] = []
    for asset, report in sorted(computed.items()):
        for item in summarize_by_financial_year(
            report.sales, settings.tax_rate_pct, settings.tds_rate_pct
        ):
            by_asset_year.append({"asset": asset, **_year_dict(item)})

    open_rows = _open_exceptions(session)
    affecting = [
        row
        for row in open_rows
        if row.type in TAX_AFFECTING_TYPES or (row.type == "MISSING_FEE" and settings.fees_as_cost)
    ]
    per_asset: dict[str, int] = {}
    for row in affecting:
        if row.asset:
            per_asset[row.asset] = per_asset.get(row.asset, 0) + 1

    selected: dict[str, Any] | None = None
    if fy:
        label = normalize_fy(fy)
        totals = {
            item.financial_year: item
            for item in summarize_by_financial_year(
                all_sales, settings.tax_rate_pct, settings.tds_rate_pct
            )
        }
        year = totals.get(label)
        zero = Decimal("0.00")
        selected = {
            "financial_year": label,
            "sales_count": year.sales_count if year else 0,
            "proceeds_inr": year.proceeds_inr if year else zero,
            "realized_gain_inr": year.realized_gain_inr if year else zero,
            "taxable_gain_inr": year.taxable_gain_inr if year else zero,
            "estimated_tax_inr": year.estimated_tax_inr if year else zero,
            "tds_inr": year.tds_inr if year else zero,
            "assets": [row for row in by_asset_year if row["financial_year"] == label],
        }
    return {
        "by_asset_financial_year": by_asset_year,
        "open_exceptions_affecting_estimate": len(affecting),
        "open_exceptions_by_asset": per_asset,
        "rules": tax_rules(settings),
        "selected_year": selected,
    }


def holdings_summary(session: Session, fy: str | None) -> dict[str, Any]:
    settings = get_settings()
    computed = load_fifo(session)
    years = sorted(
        {
            financial_year_label(sale.ts_utc)
            for report in computed.values()
            for sale in report.sales
        },
        reverse=True,
    )
    selected = normalize_fy(fy) if fy else (years[0] if years else None)
    open_by_asset: dict[str, int] = {}
    for row in _open_exceptions(session):
        if row.asset:
            open_by_asset[row.asset] = open_by_asset.get(row.asset, 0) + 1
    items = []
    for held in holdings(session):
        asset = str(held["asset"])
        report = computed.get(asset)
        tax = Decimal("0.00")
        net = Decimal("0.00")
        if report is not None and selected is not None:
            sales = [s for s in report.sales if financial_year_label(s.ts_utc) == selected]
            for item in summarize_by_financial_year(
                sales, settings.tax_rate_pct, settings.tds_rate_pct
            ):
                tax += item.estimated_tax_inr
                net += item.realized_gain_inr
        items.append(
            {
                "asset": asset,
                "name": asset_name(asset),
                "balance": Decimal(str(held["qty"])),
                "open_exceptions": open_by_asset.get(asset, 0),
                "estimated_tax_inr": tax,
                "net_gain_inr": net,
            }
        )
    return {"financial_year": selected, "financial_years": years, "items": items}


def asset_detail(session: Session, asset: str) -> dict[str, Any]:
    settings = get_settings()
    symbol = asset.upper()
    lot_book: dict[str, list[tuple[Lot, Decimal]]] = {}
    computed = load_fifo(session, lot_book)
    balances = {str(item["asset"]): Decimal(str(item["qty"])) for item in holdings(session)}
    if symbol not in balances and symbol not in computed and symbol not in lot_book:
        raise AppError(
            404, "NOT_FOUND", f"No records for {symbol}. Import a file that includes it."
        )
    report = computed.get(symbol)
    sales_out: list[dict[str, Any]] = []
    tax_by_year: list[dict[str, Any]] = []
    if report is not None:
        for sale in report.sales:
            sales_out.append(
                {
                    "tx_id": sale.tx_id,
                    "ts_utc": sale.ts_utc,
                    "qty": sale.qty,
                    "proceeds": sale.proceeds,
                    "cost": sale.cost,
                    "gain": sale.gain,
                    "financial_year": financial_year_label(sale.ts_utc),
                    "lots": [
                        {
                            "acquired_ts": lot.acquired_ts,
                            "qty": lot.qty,
                            "unit_cost": lot.unit_cost,
                            "cost": lot.cost,
                        }
                        for lot in sale.lots
                    ],
                }
            )
        tax_by_year = [
            _year_dict(item)
            for item in summarize_by_financial_year(
                report.sales, settings.tax_rate_pct, settings.tds_rate_pct
            )
        ]
    lots = [
        {
            "tx_id": lot.tx_id,
            "acquired_ts": lot.ts_utc,
            "qty": original,
            "unit_cost": lot.unit_cost,
            "remaining": max(lot.qty, Decimal("0")),
        }
        for lot, original in sorted(lot_book.get(symbol, []), key=lambda pair: pair[0].ts_utc)
    ]
    open_count = sum(1 for row in _open_exceptions(session) if row.asset == symbol)
    return {
        "asset": symbol,
        "name": asset_name(symbol),
        "balance": balances.get(symbol, Decimal("0")),
        "open_exceptions": open_count,
        "financial_years": sorted({row["financial_year"] for row in sales_out}, reverse=True),
        "lots": lots,
        "sales": sales_out,
        "tax_by_year": tax_by_year,
    }


_BUILTIN = (("wazirx", "WazirX"), ("binance", "Binance"), ("wallet", "Wallet"))


def connections(session: Session) -> dict[str, Any]:
    """One card per connector: the built-in ones always, custom ones once something was imported."""
    batches = list(
        session.exec(
            select(ImportBatch)
            .where(ImportBatch.status == "done")
            .order_by(col(ImportBatch.created_at).desc())
        ).all()
    )
    records: dict[str, int] = {}
    for source in session.exec(select(CanonicalTx.source)).all():
        records[str(source)] = records.get(str(source), 0) + 1

    latest: dict[str, ImportBatch] = {}
    files: dict[str, int] = {}
    for batch in batches:
        key = batch.connector or "unknown"
        files[key] = files.get(key, 0) + 1
        latest.setdefault(key, batch)

    def card(key: str, label: str, kind: str) -> dict[str, Any]:
        last = latest.get(key)
        return {
            "key": key,
            "label": label,
            "kind": kind,
            "last_import_at": as_utc(last.created_at) if last else None,
            "last_filename": last.filename if last else None,
            "files_imported": files.get(key, 0),
            "records": records.get(key, 0),
        }

    builtin_keys = {key for key, _ in _BUILTIN}
    cards = [card(key, label, "builtin") for key, label in _BUILTIN]
    extra_keys = sorted((set(files) | set(records)) - builtin_keys - {"unknown", "webhook"})
    cards.extend(card(key, key.title(), "custom") for key in extra_keys)
    if "webhook" in files or "webhook" in records:
        cards.append(card("webhook", "Inbound webhook", "webhook"))

    config = session.exec(select(WebhookConfig)).first()
    delivery = session.exec(
        select(WebhookDelivery).order_by(col(WebhookDelivery.created_at).desc())
    ).first()
    last_at: datetime | None = as_utc(delivery.created_at) if delivery else None
    return {
        "connectors": cards,
        "webhook": {
            "enabled": bool(config and config.enabled),
            "url_set": bool(config and config.url),
            "last_delivery_status": delivery.status if delivery else None,
            "last_delivery_at": last_at,
        },
    }
