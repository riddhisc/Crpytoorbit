"""Import preview (dry run): parse files and count what would happen. Nothing is saved."""

from __future__ import annotations

from collections import Counter
from typing import Any

from sqlmodel import Session, select

from app.config import get_settings
from app.connectors.registry import detect_connector, extract_headers
from app.errors import AppError
from app.models import ConnectorProfile, ImportBatch
from app.parsing import dec_str
from app.services.ingest import content_hash, decode_text

MAX_SAMPLE_ISSUES = 5


def preview_files(session: Session, files: list[tuple[str, bytes]]) -> dict[str, Any]:
    settings = get_settings()
    profiles = list(session.exec(select(ConnectorProfile)).all())
    known = {batch.content_sha256 for batch in session.exec(select(ImportBatch)).all()}
    results: list[dict[str, Any]] = []
    for filename, payload in files:
        if len(payload) > settings.max_upload_bytes:
            raise AppError(413, "FILE_TOO_LARGE", f"{filename} exceeds the upload size limit.")
        text = decode_text(payload)
        connector = detect_connector(filename, text, profiles)
        if connector is None:
            results.append(
                {
                    "filename": filename,
                    "status": "needs_mapping",
                    "headers": extract_headers(filename, text),
                }
            )
            continue
        drafts, issues = connector.parse(filename, text)
        if len(drafts) + len(issues) > settings.max_rows:
            raise AppError(413, "FILE_TOO_LARGE", "Row count exceeds the configured cap.")
        ready = [draft for draft in drafts if draft.qty > 0]
        negative = len(drafts) - len(ready)
        # A repeat is a trade with the same source, time, asset, side, quantity and price as an
        # earlier row. It is imported, then held out by reconcile and raised as an exception.
        seen: Counter[tuple[Any, ...]] = Counter()
        duplicates = 0
        for draft in ready:
            if draft.kind != "TRADE":
                continue
            key = (
                draft.source,
                draft.ts_utc.isoformat(),
                draft.asset,
                draft.side,
                dec_str(draft.qty),
                dec_str(draft.price_inr),
            )
            seen[key] += 1
            if seen[key] > 1:
                duplicates += 1
        errors = negative + sum(1 for issue in issues if issue.severity == "error")
        warnings = sum(1 for issue in issues if issue.severity != "error")
        results.append(
            {
                "filename": filename,
                "connector": connector.name,
                "confidence": connector.confidence,
                "status": "already_imported" if content_hash(payload) in known else "ready",
                "rows_ready": len(ready),
                "missing_fees": sum(1 for draft in ready if draft.fee_missing),
                "duplicates": duplicates,
                "errors": errors,
                "warnings": warnings,
                "sample_issues": [
                    {
                        "row_number": issue.row_number,
                        "reason": issue.reason,
                        "severity": issue.severity,
                    }
                    for issue in issues[:MAX_SAMPLE_ISSUES]
                ],
            }
        )
    can_import = any(
        item["status"] == "ready" and item.get("rows_ready", 0) > 0 for item in results
    )
    return {"files": results, "can_import": can_import}
