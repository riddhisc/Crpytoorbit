"""Indian financial-year (April to March) grouping for the tax estimate.

Kept free of framework imports so it can be tested in isolation. Sales are duck-typed:
any object with `ts_utc` (ISO string or datetime), `proceeds` and `gain` works.
"""

from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta, timezone
from decimal import ROUND_HALF_UP, Decimal
from typing import Any

IST = timezone(timedelta(hours=5, minutes=30))
PAISA = Decimal("0.01")


@dataclass
class FinancialYearSummary:
    financial_year: str
    sales_count: int
    proceeds_inr: Decimal
    realized_gain_inr: Decimal
    taxable_gain_inr: Decimal
    estimated_tax_inr: Decimal
    tds_inr: Decimal


def _q(value: Decimal) -> Decimal:
    return value.quantize(PAISA, rounding=ROUND_HALF_UP)


def _as_datetime(value: str | datetime) -> datetime:
    parsed = datetime.fromisoformat(value) if isinstance(value, str) else value
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=UTC)
    return parsed


def financial_year_label(when: str | datetime) -> str:
    """Return e.g. "FY 2024-25" for a moment, judged on the Indian calendar date (IST)."""
    local = _as_datetime(when).astimezone(IST)
    start = local.year if local.month >= 4 else local.year - 1
    return f"FY {start}-{str(start + 1)[-2:]}"


def summarize_by_financial_year(
    sales: Iterable[Any], tax_rate_pct: Decimal, tds_rate_pct: Decimal
) -> list[FinancialYearSummary]:
    """Group sales by financial year, oldest first.

    Matches the whole-period rule used elsewhere: only positive per-sale gains are taxed,
    losses are not offset, and TDS is an informational percentage of sale proceeds.
    """
    buckets: dict[str, list[Any]] = {}
    for sale in sales:
        buckets.setdefault(financial_year_label(sale.ts_utc), []).append(sale)
    rate = tax_rate_pct / Decimal("100")
    tds_rate = tds_rate_pct / Decimal("100")
    result: list[FinancialYearSummary] = []
    for label in sorted(buckets):
        group = buckets[label]
        proceeds = sum((Decimal(str(item.proceeds)) for item in group), Decimal("0"))
        net = sum((Decimal(str(item.gain)) for item in group), Decimal("0"))
        taxable = sum(
            (Decimal(str(item.gain)) for item in group if Decimal(str(item.gain)) > 0),
            Decimal("0"),
        )
        result.append(
            FinancialYearSummary(
                financial_year=label,
                sales_count=len(group),
                proceeds_inr=_q(proceeds),
                realized_gain_inr=_q(net),
                taxable_gain_inr=_q(taxable),
                estimated_tax_inr=_q(taxable * rate),
                tds_inr=_q(proceeds * tds_rate),
            )
        )
    return result
