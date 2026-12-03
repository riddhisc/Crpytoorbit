"""Endpoints and rules added for the Orbit Ledger screens.

Every test starts from a clean desk so it does not depend on what ran before it.
"""

import re
from decimal import Decimal
from pathlib import Path

import pytest
from app.db import head_revision
from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parents[1]
SAMPLE = ROOT / "sample-data"
API = "/api/v1"


@pytest.fixture
def desk(client: TestClient) -> TestClient:
    """A client whose desk is empty."""
    assert client.post(f"{API}/reset").status_code == 200
    return client


@pytest.fixture
def loaded(desk: TestClient) -> TestClient:
    """A client whose desk holds the bundled sample files."""
    assert desk.post(f"{API}/demo/load").status_code == 200
    return desk


def _close(left: Decimal | str, right: Decimal | str, parts: int = 1) -> bool:
    """Equal up to paise rounding. The engine rounds each sale, year and asset separately, so sums of
    rounded parts can differ from a rounded whole by one paisa per part."""
    return abs(Decimal(str(left)) - Decimal(str(right))) <= Decimal("0.01") * max(parts, 1)


def _upload(files: list[tuple[str, bytes]]) -> list[tuple[str, tuple[str, bytes, str]]]:
    return [("files", (name, payload, "text/csv")) for name, payload in files]


def _sample(name: str) -> tuple[str, bytes]:
    return name, (SAMPLE / name).read_bytes()


def _ledger_rows(client: TestClient) -> dict[str, dict]:
    page = client.get(f"{API}/ledger", params={"page_size": 200}).json()
    return {row["id"]: row for row in page["items"]}


# ---------- /ready follows the migration scripts ----------


def test_ready_follows_alembic_head(client: TestClient) -> None:
    versions = ROOT / "alembic" / "versions"
    revisions: dict[str, str | None] = {}
    for path in versions.glob("*.py"):
        text = path.read_text()
        revision = re.search(r'^revision = "([^"]+)"', text, re.M)
        down = re.search(r'^down_revision = (?:"([^"]+)"|None)', text, re.M)
        assert revision is not None and down is not None
        revisions[revision.group(1)] = down.group(1)
    parents = {parent for parent in revisions.values() if parent}
    heads = [revision for revision in revisions if revision not in parents]
    assert heads == [head_revision()]
    ready = client.get("/ready")
    assert ready.status_code == 200
    assert ready.json()["revision"] == head_revision()


def test_health_has_no_hard_coded_revision() -> None:
    source = (ROOT / "app" / "routers" / "health.py").read_text()
    assert "HEAD_REVISION" not in source
    assert '"0002_users"' not in source


# ---------- match rate ----------


def test_match_rate_is_records_based_and_keeps_the_old_figure(loaded: TestClient) -> None:
    summary = loaded.get(f"{API}/summary").json()
    total = summary["total_records"]
    tied = summary["records_in_open_exceptions"]
    assert total > 0
    assert 0 < tied <= total
    expected = (Decimal(100) - Decimal(tied) / Decimal(total) * 100).quantize(Decimal("0.01"))
    assert Decimal(summary["records_matched_pct"]) == expected
    # The transfer-based figure keeps its field and its value.
    assert summary["matched_pct"] == "50.00"
    rate = loaded.get(f"{API}/match-rate").json()
    assert rate["records_matched_pct"] == summary["records_matched_pct"]
    assert rate["transfers_matched_pct"] == summary["matched_pct"]
    assert rate["open_exceptions"] == summary["open_exceptions"]


def test_snapshot_is_written_by_reconcile_and_cleared_by_reset(desk: TestClient) -> None:
    empty = desk.get(f"{API}/match-rate").json()
    assert empty["history"] == []
    assert empty["total_records"] == 0
    assert Decimal(empty["records_matched_pct"]) == 0
    desk.post(f"{API}/demo/load")
    rate = desk.get(f"{API}/match-rate").json()
    assert len(rate["history"]) >= 1
    last = rate["history"][-1]
    assert last["records_matched_pct"] == rate["records_matched_pct"]
    assert last["total_records"] == rate["total_records"]
    assert last["trigger"] == "reconcile"
    stamps = [item["created_at"] for item in rate["history"]]
    assert stamps == sorted(stamps)
    desk.post(f"{API}/reset")
    assert desk.get(f"{API}/match-rate").json()["history"] == []


def test_resolving_raises_the_live_match_rate(loaded: TestClient) -> None:
    before = Decimal(loaded.get(f"{API}/summary").json()["records_matched_pct"])
    target = loaded.get(f"{API}/exceptions", params={"type": "MISSING_FEE"}).json()["items"][0]
    done = loaded.patch(
        f"{API}/exceptions/{target['id']}",
        json={"status": "resolved", "resolution_note": "Fee was waived."},
    )
    assert done.status_code == 200
    after = Decimal(loaded.get(f"{API}/summary").json()["records_matched_pct"])
    assert after > before
    assert Decimal(loaded.get(f"{API}/match-rate").json()["records_matched_pct"]) == after


def test_match_rate_limit_is_validated(desk: TestClient) -> None:
    assert desk.get(f"{API}/match-rate", params={"limit": 0}).status_code == 422
    assert desk.get(f"{API}/match-rate", params={"limit": 500}).status_code == 422


# ---------- holdings ----------


def test_holdings_lists_assets_with_open_counts(loaded: TestClient) -> None:
    body = loaded.get(f"{API}/holdings").json()
    assert body["items"], "sample data has holdings"
    assert body["financial_year"] in body["financial_years"]
    summary = loaded.get(f"{API}/summary").json()
    balances = {row["asset"]: row for row in summary["holdings"]}
    for item in body["items"]:
        assert set(item) >= {"asset", "name", "balance", "open_exceptions", "estimated_tax_inr"}
        assert item["name"]
        assert Decimal(item["balance"]) == Decimal(balances[item["asset"]]["qty"])
    by_asset = {item["asset"]: item["open_exceptions"] for item in body["items"]}
    for row in summary["holdings"]:
        assert by_asset[row["asset"]] == row["open_exceptions"]
    assert {item["name"] for item in body["items"] if item["asset"] == "BTC"} <= {"Bitcoin"}


def test_holdings_for_a_year_without_sales_is_zero_not_an_error(loaded: TestClient) -> None:
    body = loaded.get(f"{API}/holdings", params={"fy": "FY 2010-11"}).json()
    assert body["financial_year"] == "FY 2010-11"
    assert all(Decimal(item["estimated_tax_inr"]) == 0 for item in body["items"])
    assert loaded.get(f"{API}/holdings", params={"fy": "last year"}).status_code == 422


def test_holdings_tax_matches_the_tax_report(loaded: TestClient) -> None:
    tax = loaded.get(f"{API}/tax").json()
    for year in tax["by_financial_year"]:
        held = loaded.get(f"{API}/holdings", params={"fy": year["financial_year"]}).json()
        total = sum((Decimal(item["estimated_tax_inr"]) for item in held["items"]), Decimal(0))
        assert _close(total, year["estimated_tax_inr"], len(held["items"]))


# ---------- asset detail: FIFO lots ----------


def test_asset_detail_lots_and_sales_add_up(loaded: TestClient) -> None:
    tax = loaded.get(f"{API}/tax").json()
    sold_assets = {row["asset"] for row in tax["by_asset_financial_year"]}
    assert sold_assets, "sample data has sales"
    total_gain = Decimal(0)
    for asset in sold_assets:
        detail = loaded.get(f"{API}/assets/{asset}").json()
        assert detail["asset"] == asset
        assert detail["lots"] and detail["sales"]
        for lot in detail["lots"]:
            assert Decimal(0) <= Decimal(lot["remaining"]) <= Decimal(lot["qty"])
        for sale in detail["sales"]:
            assert sale["financial_year"].startswith("FY ")
            assert sale["lots"], "every sale names the lots it used"
            lot_cost = sum((Decimal(use["cost"]) for use in sale["lots"]), Decimal(0))
            assert _close(lot_cost, sale["cost"], len(sale["lots"]))
            assert _close(Decimal(sale["proceeds"]) - Decimal(sale["cost"]), sale["gain"], 2)
            total_gain += Decimal(sale["gain"])
        years = {row["financial_year"] for row in detail["tax_by_year"]}
        assert years == set(detail["financial_years"])
    # The detail pages describe the same sales as /tax, with nothing added or lost.
    sale_count = sum(row["sales_count"] for row in tax["by_asset_financial_year"])
    assert _close(total_gain, tax["totals"]["realized_gain_inr"], sale_count)


def test_asset_detail_is_case_insensitive_and_404s_for_unknown(loaded: TestClient) -> None:
    assert loaded.get(f"{API}/assets/btc").status_code == 200
    missing = loaded.get(f"{API}/assets/NOPE")
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "NOT_FOUND"


def test_lot_tracking_does_not_change_tax(loaded: TestClient) -> None:
    """Asking for lots runs the same engine. Calling it both ways gives identical numbers."""
    from app.config import get_settings
    from app.db import session_scope
    from app.models import CanonicalTx, MatchedTransfer
    from app.reconcile.fifo import compute_fifo
    from app.reconcile.matcher import TransferMatch
    from sqlmodel import select

    with session_scope() as session:
        txs = list(session.exec(select(CanonicalTx)).all())
        by_id = {tx.id: tx for tx in txs}
        matches = [
            TransferMatch(
                by_id[row.out_tx_id],
                by_id[row.in_tx_id],
                row.match_kind,
                Decimal(str(row.fee_qty)),
            )
            for row in session.exec(select(MatchedTransfer)).all()
            if row.out_tx_id in by_id and row.in_tx_id in by_id
        ]
        settings = get_settings()
        plain = compute_fifo(txs, matches, settings)
        book: dict = {}
        tracked = compute_fifo(txs, matches, settings, lot_book=book)
    assert book
    assert plain.keys() == tracked.keys()
    for asset, report in plain.items():
        other = tracked[asset]
        assert report.estimated_tax == other.estimated_tax
        assert report.net_gain == other.net_gain
        assert report.taxable_gain == other.taxable_gain
        assert report.tds == other.tds
        assert [(s.tx_id, s.gain, s.cost) for s in report.sales] == [
            (s.tx_id, s.gain, s.cost) for s in other.sales
        ]


# ---------- tax: per-asset years, selected year, open exceptions ----------


def test_tax_keeps_its_shape_and_adds_per_asset_years(loaded: TestClient) -> None:
    tax = loaded.get(f"{API}/tax").json()
    assert {"assets", "totals", "by_financial_year", "tax_rate_pct", "tds_rate_pct"} <= set(tax)
    assert tax["tax_rate_pct"] == "30"
    assert "ESTIMATE" in tax["disclaimer"]
    assert tax["selected_year"] is None
    for year in tax["by_financial_year"]:
        rows = [
            r
            for r in tax["by_asset_financial_year"]
            if r["financial_year"] == year["financial_year"]
        ]
        assert rows
        assert _close(
            sum(Decimal(r["estimated_tax_inr"]) for r in rows), year["estimated_tax_inr"], len(rows)
        )
        assert sum(r["sales_count"] for r in rows) == year["sales_count"]


def test_tax_fy_parameter_selects_a_year(loaded: TestClient) -> None:
    tax = loaded.get(f"{API}/tax").json()
    year = tax["by_financial_year"][0]
    picked = loaded.get(f"{API}/tax", params={"fy": year["financial_year"]}).json()
    selected = picked["selected_year"]
    assert selected["financial_year"] == year["financial_year"]
    assert selected["estimated_tax_inr"] == year["estimated_tax_inr"]
    assert {row["asset"] for row in selected["assets"]} == {
        row["asset"]
        for row in tax["by_asset_financial_year"]
        if row["financial_year"] == year["financial_year"]
    }
    short = year["financial_year"].removeprefix("FY ")
    assert (
        loaded.get(f"{API}/tax", params={"fy": short}).json()["selected_year"]["financial_year"]
        == year["financial_year"]
    )
    empty = loaded.get(f"{API}/tax", params={"fy": "FY 2010-11"}).json()["selected_year"]
    assert empty["sales_count"] == 0 and Decimal(empty["estimated_tax_inr"]) == 0
    assert empty["assets"] == []
    assert loaded.get(f"{API}/tax", params={"fy": "2024"}).status_code == 422
    # Existing fields do not change when a year is selected.
    for key in ("assets", "totals", "by_financial_year"):
        assert picked[key] == tax[key]


def test_tax_counts_open_exceptions_that_could_change_the_estimate(loaded: TestClient) -> None:
    tax = loaded.get(f"{API}/tax").json()
    items = loaded.get(f"{API}/exceptions", params={"status": "open", "page_size": 200}).json()[
        "items"
    ]
    affecting = {
        "UNMATCHED_WITHDRAWAL",
        "UNMATCHED_DEPOSIT",
        "NEGATIVE_BALANCE",
        "DUPLICATE_TRADE",
        "PRICE_DEVIATION",
        "LARGE_TRANSFER_UNEXPLAINED",
    }
    if tax["rules"] and any(
        rule["key"] == "cost_only" and "fees" in rule["value"] for rule in tax["rules"]
    ):
        affecting.add("MISSING_FEE")
    expected = [item for item in items if item["type"] in affecting]
    assert tax["open_exceptions_affecting_estimate"] == len(expected)
    assert sum(tax["open_exceptions_by_asset"].values()) <= len(expected)
    # Resolving one lowers the count.
    if expected:
        loaded.patch(
            f"{API}/exceptions/{expected[0]['id']}",
            json={"status": "ignored", "resolution_note": "Checked."},
        )
        again = loaded.get(f"{API}/tax").json()
        assert again["open_exceptions_affecting_estimate"] == len(expected) - 1


def test_tax_rules_are_listed_with_their_status(loaded: TestClient) -> None:
    rules = {rule["key"]: rule for rule in loaded.get(f"{API}/tax").json()["rules"]}
    assert {"flat_rate", "cost_only", "no_loss_offset", "tds"} <= set(rules)
    assert rules["flat_rate"]["value"] == "30%"
    assert rules["flat_rate"]["configurable_via"] == "TAX_RATE_PCT"
    assert rules["tds"]["applied"] is False
    assert rules["no_loss_offset"]["applied"] is True


# ---------- import preview (dry run) ----------


def test_preview_saves_nothing(desk: TestClient) -> None:
    files = [
        _sample(n) for n in ("wazirx_trades.csv", "binance_trades.csv", "wallet_transfers.json")
    ]
    body = desk.post(f"{API}/imports/preview", files=_upload(files)).json()
    assert body["can_import"] is True
    by_name = {item["filename"]: item for item in body["files"]}
    assert by_name["wazirx_trades.csv"]["connector"] == "wazirx"
    assert by_name["binance_trades.csv"]["connector"] == "binance"
    assert by_name["wallet_transfers.json"]["connector"] == "wallet"
    for item in body["files"]:
        assert item["status"] == "ready"
        assert item["rows_ready"] > 0
    # The bundled WazirX file repeats its first row.
    assert by_name["wazirx_trades.csv"]["duplicates"] >= 1
    # Nothing was stored.
    assert desk.get(f"{API}/ledger").json()["total"] == 0
    assert desk.get(f"{API}/summary").json()["total_records"] == 0
    cards = {c["key"]: c for c in desk.get(f"{API}/connections").json()["connectors"]}
    assert all(card["files_imported"] == 0 for card in cards.values())
    assert desk.get(f"{API}/match-rate").json()["history"] == []


def test_preview_flags_unknown_files_and_repeat_imports(desk: TestClient) -> None:
    odd = ("odd.csv", b"alpha,beta,gamma\n1,2,3\n")
    body = desk.post(f"{API}/imports/preview", files=_upload([odd])).json()
    only = body["files"][0]
    assert only["status"] == "needs_mapping"
    assert only["connector"] is None
    assert only["headers"] == ["alpha", "beta", "gamma"]
    assert body["can_import"] is False
    desk.post(f"{API}/demo/load")
    again = desk.post(f"{API}/imports/preview", files=_upload([_sample("wazirx_trades.csv")]))
    assert again.json()["files"][0]["status"] == "already_imported"
    assert again.json()["can_import"] is False


def test_preview_counts_missing_fees_and_errors(desk: TestClient) -> None:
    csv = (
        b"Date,Market,Side,Price (INR),Volume,Total (INR),Fee,Fee Currency\n"
        b"2024-06-03 10:15:00,BTC/INR,Buy,5580000,0.02,111600,111.6,INR\n"
        b"2024-06-04 10:15:00,BTC/INR,Buy,5580000,0.02,111600,,\n"
        b"not-a-date,BTC/INR,Buy,5580000,0.02,111600,1,INR\n"
    )
    item = desk.post(f"{API}/imports/preview", files=_upload([("w.csv", csv)])).json()["files"][0]
    assert item["connector"] == "wazirx"
    assert item["missing_fees"] >= 1
    assert item["errors"] + item["warnings"] >= 1
    assert item["sample_issues"]


def test_preview_rejects_an_empty_request(desk: TestClient) -> None:
    assert desk.post(f"{API}/imports/preview").status_code == 422


# ---------- connections ----------


def test_connections_show_last_import_and_counts(desk: TestClient) -> None:
    before = desk.get(f"{API}/connections").json()
    assert {c["key"] for c in before["connectors"]} >= {"wazirx", "binance", "wallet"}
    assert all(c["records"] == 0 and c["last_import_at"] is None for c in before["connectors"])
    assert before["webhook"]["url_set"] is False
    desk.post(f"{API}/demo/load")
    after = {c["key"]: c for c in desk.get(f"{API}/connections").json()["connectors"]}
    for key, filename in (
        ("wazirx", "wazirx_trades.csv"),
        ("binance", "binance_trades.csv"),
        ("wallet", "wallet_transfers.json"),
    ):
        assert after[key]["records"] > 0
        assert after[key]["files_imported"] == 1
        assert after[key]["last_filename"] == filename
        assert after[key]["last_import_at"] is not None
    assert (
        sum(c["records"] for c in after.values())
        == desk.get(f"{API}/summary").json()["total_records"]
    )


# ---------- resolution reasons (Option A: honest, no ledger change implied) ----------


def _first_of(client: TestClient, kind: str) -> dict:
    items = client.get(f"{API}/exceptions", params={"type": kind}).json()["items"]
    assert items, f"sample data should contain a {kind} exception"
    return items[0]


def test_detail_offers_only_honest_options(loaded: TestClient) -> None:
    forbidden = ("link transfer", "add fee", "edit price", "edit quantity")
    for item in loaded.get(f"{API}/exceptions", params={"page_size": 200}).json()["items"]:
        detail = loaded.get(f"{API}/exceptions/{item['id']}").json()
        options = detail["resolution_options"]
        assert options
        assert {o["status"] for o in options} <= {"resolved", "ignored"}
        for option in options:
            assert not any(word in option["label"].lower() for word in forbidden)
            assert option["effect"]
            if item["type"] != "DUPLICATE_TRADE":
                assert option["changes_ledger"] is False
                assert "do not change" in option["effect"]


def test_reason_is_saved_with_the_status_and_labels_the_note(loaded: TestClient) -> None:
    target = _first_of(loaded, "MISSING_FEE")
    detail = loaded.get(f"{API}/exceptions/{target['id']}").json()
    option = next(o for o in detail["resolution_options"] if o["code"] == "fee_not_charged")
    assert option["label"] == "Fee not charged"
    done = loaded.patch(
        f"{API}/exceptions/{target['id']}",
        json={"status": option["status"], "reason_code": option["code"], "resolution_note": ""},
    ).json()
    assert done["status"] == "resolved"
    assert done["reason_code"] == "fee_not_charged"
    assert done["resolution_note"] == "Fee not charged"
    history = loaded.get(f"{API}/exceptions/{target['id']}").json()["history"]
    assert history[0]["reason_code"] == "fee_not_charged"
    audit = loaded.get(f"{API}/audit-log").json()["items"]
    assert any(row.get("reason_code") == "fee_not_charged" for row in audit)
    # A typed note is kept as written.
    for item in loaded.get(f"{API}/exceptions", params={"status": "open"}).json()["items"]:
        extra = loaded.get(f"{API}/exceptions/{item['id']}").json()
        choice = next((o for o in extra["resolution_options"] if o["status"] == "resolved"), None)
        if choice is None or item["type"] == "DUPLICATE_TRADE":
            continue
        typed = loaded.patch(
            f"{API}/exceptions/{item['id']}",
            json={
                "status": "resolved",
                "reason_code": choice["code"],
                "resolution_note": "Matches my statement.",
            },
        ).json()
        assert typed["resolution_note"] == "Matches my statement."
        assert typed["reason_code"] == choice["code"]
        break
    # Reopening clears the reason but keeps the history.
    reopened = loaded.patch(
        f"{API}/exceptions/{target['id']}", json={"status": "open", "resolution_note": ""}
    ).json()
    assert reopened["status"] == "open" and reopened["reason_code"] is None
    assert len(loaded.get(f"{API}/exceptions/{target['id']}").json()["history"]) == 2


def test_reason_must_belong_to_the_exception_and_status(loaded: TestClient) -> None:
    target = _first_of(loaded, "MISSING_FEE")
    url = f"{API}/exceptions/{target['id']}"
    wrong_status = loaded.patch(
        url, json={"status": "ignored", "reason_code": "fee_not_charged", "resolution_note": "x"}
    )
    assert wrong_status.status_code == 422
    wrong_type = loaded.patch(
        url, json={"status": "resolved", "reason_code": "both_trades_real", "resolution_note": "x"}
    )
    assert wrong_type.status_code == 422
    assert loaded.get(url).json()["status"] == "open"
    # The old contract still holds: no reason and no note is refused.
    assert loaded.patch(url, json={"status": "resolved"}).status_code == 422
    assert (
        loaded.patch(url, json={"status": "resolved", "resolution_note": "ok"}).status_code == 200
    )


# ---------- duplicate trades: what resolving means ----------
#
# Intended behaviour, stated here so it cannot drift:
#   * a repeated trade is imported but held out of the ledger and tax estimate while the exception is
#     open or ignored ("duplicate export, keep it out");
#   * resolving it means "both trades are real", so the second row goes back in;
#   * reopening holds it out again.
# The code always worked this way. Only the suggested-fix wording said the opposite.


def _duplicate_pair(client: TestClient) -> tuple[dict, list[str]]:
    exception = _first_of(client, "DUPLICATE_TRADE")
    detail = client.get(f"{API}/exceptions/{exception['id']}").json()
    return detail, [row["id"] for row in detail["evidence"]]


def _held_out(client: TestClient, ids: list[str]) -> list[str]:
    rows = _ledger_rows(client)
    return [tx_id for tx_id in ids if rows[tx_id]["excluded"]]


def test_duplicate_is_held_out_until_resolved(loaded: TestClient) -> None:
    detail, ids = _duplicate_pair(loaded)
    assert len(ids) == 2
    assert len(_held_out(loaded, ids)) == 1
    url = f"{API}/exceptions/{detail['id']}"
    loaded.patch(
        url,
        json={"status": "resolved", "reason_code": "both_trades_real", "resolution_note": ""},
    )
    assert _held_out(loaded, ids) == []
    loaded.patch(url, json={"status": "open", "resolution_note": ""})
    assert len(_held_out(loaded, ids)) == 1
    loaded.patch(
        url,
        json={"status": "ignored", "reason_code": "duplicate_export", "resolution_note": ""},
    )
    assert len(_held_out(loaded, ids)) == 1
    # A new import run must not undo the decision either way.
    loaded.post(f"{API}/demo/load")
    assert len(_held_out(loaded, ids)) == 1


def test_duplicate_suggested_fix_matches_the_behaviour(loaded: TestClient) -> None:
    detail, _ids = _duplicate_pair(loaded)
    text = detail["suggested_fix"]
    labels = {o["code"]: o["label"] for o in detail["resolution_options"]}
    assert labels["both_trades_real"] in text
    assert labels["duplicate_export"] in text
    assert "Resolve to keep it out" not in text
    effects = {o["code"]: o for o in detail["resolution_options"]}
    assert effects["both_trades_real"]["changes_ledger"] is True
    assert effects["duplicate_export"]["changes_ledger"] is True


def test_resolving_a_duplicate_changes_the_tax_estimate_only_for_that_trade(
    loaded: TestClient,
) -> None:
    detail, ids = _duplicate_pair(loaded)
    before = loaded.get(f"{API}/holdings").json()["items"]
    loaded.patch(
        f"{API}/exceptions/{detail['id']}",
        json={"status": "resolved", "reason_code": "both_trades_real", "resolution_note": ""},
    )
    after = loaded.get(f"{API}/holdings").json()["items"]
    changed = {
        a["asset"]
        for a, b in zip(
            sorted(after, key=lambda x: x["asset"]),
            sorted(before, key=lambda x: x["asset"]),
            strict=True,
        )
        if a["balance"] != b["balance"]
    }
    assert changed == {detail["asset"]}
    assert ids


# ---------- tenancy ----------


def test_snapshots_are_tenant_scoped_models() -> None:
    from app.models import MatchSnapshot
    from app.tenancy import TENANT_MODELS

    assert MatchSnapshot in TENANT_MODELS


def test_demo_status_follows_load_and_reset(desk: TestClient) -> None:
    assert desk.get(f"{API}/demo/status").json() == {"loaded": False}
    assert desk.post(f"{API}/demo/load").status_code == 200
    assert desk.get(f"{API}/demo/status").json() == {"loaded": True}
    assert desk.post(f"{API}/reset").status_code == 200
    assert desk.get(f"{API}/demo/status").json() == {"loaded": False}
