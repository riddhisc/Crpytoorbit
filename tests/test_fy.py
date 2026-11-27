"""Financial-year grouping for the tax estimate. Pure functions, no database."""

from dataclasses import dataclass
from datetime import UTC, datetime
from decimal import Decimal

from app.reconcile.fy import financial_year_label, summarize_by_financial_year


@dataclass
class _Sale:
    ts_utc: str
    proceeds: Decimal
    gain: Decimal


def test_financial_year_boundaries_use_indian_calendar() -> None:
    # 31 March 2025, 23:00 IST is still FY 2024-25.
    assert financial_year_label(datetime(2025, 3, 31, 17, 30, tzinfo=UTC)) == "FY 2024-25"
    # 31 March 2025 19:00 UTC is 1 April 2025, 00:30 IST: the new year has started.
    assert financial_year_label("2025-03-31T19:00:00+00:00") == "FY 2025-26"
    assert financial_year_label("2025-04-01T00:00:00+00:00") == "FY 2025-26"
    assert financial_year_label("2026-01-15T10:00:00+00:00") == "FY 2025-26"


def test_naive_timestamps_are_treated_as_utc() -> None:
    assert financial_year_label(datetime(2024, 4, 10)) == "FY 2024-25"


def test_summary_groups_sorts_and_does_not_offset_losses() -> None:
    sales = [
        _Sale("2025-05-01T00:00:00+00:00", Decimal("1000"), Decimal("400")),
        _Sale("2025-06-01T00:00:00+00:00", Decimal("500"), Decimal("-100")),
        _Sale("2024-05-01T00:00:00+00:00", Decimal("200"), Decimal("50")),
    ]
    rows = summarize_by_financial_year(sales, Decimal("30"), Decimal("1"))
    assert [row.financial_year for row in rows] == ["FY 2024-25", "FY 2025-26"]
    first, second = rows
    assert first.sales_count == 1
    assert first.taxable_gain_inr == Decimal("50.00")
    assert first.estimated_tax_inr == Decimal("15.00")
    assert second.sales_count == 2
    assert second.proceeds_inr == Decimal("1500.00")
    assert second.realized_gain_inr == Decimal("300.00")
    # The 100 loss does not reduce the taxable gain.
    assert second.taxable_gain_inr == Decimal("400.00")
    assert second.estimated_tax_inr == Decimal("120.00")
    assert second.tds_inr == Decimal("15.00")


def test_no_sales_gives_no_years() -> None:
    assert summarize_by_financial_year([], Decimal("30"), Decimal("1")) == []
