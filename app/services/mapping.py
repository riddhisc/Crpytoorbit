"""Suggest a column mapping from header names and a few sample values."""

from __future__ import annotations

import re
from typing import Any

from rapidfuzz import fuzz

from app.parsing import parse_datetime, parse_decimal

SYNONYMS: dict[str, list[str]] = {
    "ts": ["date", "time", "trade time", "timestamp", "date(utc)", "datetime"],
    "asset": ["coin", "asset", "symbol", "currency", "token", "market"],
    "side": ["side", "direction", "type", "buy/sell"],
    "qty": ["volume", "units", "executed", "quantity", "qty", "amount", "size"],
    "price": ["price", "rate", "price (inr)", "trade price"],
    "fee": ["fee", "charge", "commission", "fees"],
    "fee_asset": ["fee currency", "fee coin", "fee asset"],
    "tx_hash": ["txhash", "txid", "hash", "transaction hash"],
    "pair": ["pair", "market", "symbol"],
}


def suggest_mapping(headers: list[str], sample_rows: list[dict[str, str]]) -> list[dict[str, Any]]:
    suggestions: list[dict[str, Any]] = []
    used: set[str] = set()
    for field, synonyms in SYNONYMS.items():
        best_header = ""
        best_score = 0.0
        for header in headers:
            score = max(fuzz.token_set_ratio(header.lower(), synonym) for synonym in synonyms)
            score = max(score, fuzz.ratio(header.lower(), field.replace("_", " ")))
            sniffed = _sniff_boost(field, header, sample_rows)
            score = min(100, score + sniffed)
            if score > best_score:
                best_score = score
                best_header = header
        if best_score >= 55 and best_header not in used:
            used.add(best_header)
            suggestions.append(
                {
                    "field": field,
                    "header": best_header,
                    "confidence": best_score / 100,
                    "source": "fuzzy",
                }
            )
    return suggestions


def _sniff_boost(field: str, header: str, rows: list[dict[str, str]]) -> int:
    values = [row.get(header, "") for row in rows[:5] if row.get(header, "").strip()]
    if not values:
        return 0
    if field == "ts":
        hits = 0
        for value in values:
            try:
                parse_datetime(value)
                hits += 1
            except ValueError:
                pass
        return 25 if hits >= max(1, len(values) // 2) else 0
    if field in {"qty", "price", "fee"}:
        hits = sum(1 for value in values if _is_number(value))
        return 15 if hits >= max(1, len(values) // 2) else 0
    if field == "asset":
        hits = sum(1 for value in values if re.fullmatch(r"[A-Za-z]{2,10}", value.strip()))
        return 20 if hits >= max(1, len(values) // 2) else 0
    return 0


def _is_number(value: str) -> bool:
    try:
        parse_decimal(value)
    except ValueError:
        return False
    return True
