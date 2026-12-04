import type { EvidenceRow, ExceptionDetail } from "@/api/client";
import { formatDate, formatInr, formatInrWhole, formatQty, titleCase } from "@/lib/format";

export type RecordLine = { text: string; sensitive?: boolean };
export type RecordBox = { heading: string; title: string; lines: RecordLine[] };
export type RecordPair = { a: RecordBox | null; b: RecordBox | null; showMissing: boolean };

/** Exception types where "the other side" is a matching record that should exist but does not. */
const MATCH_TYPES = new Set(["UNMATCHED_WITHDRAWAL", "UNMATCHED_DEPOSIT", "LARGE_TRANSFER_UNEXPLAINED"]);

function whatHappened(row: EvidenceRow): string {
  if (row.kind === "TRADE") return (row.side ?? "trade").toLowerCase();
  if (row.kind === "TRANSFER_OUT") return "withdrawal";
  if (row.kind === "TRANSFER_IN") return "deposit";
  return row.kind.toLowerCase();
}

export function describeEvidence(row: EvidenceRow, heading: string): RecordBox {
  const lines: RecordLine[] = [{ text: formatDate(row.ts_utc) }, { text: `${formatQty(row.qty)} ${row.asset}`, sensitive: true }];
  if (row.price_inr !== null && row.price_inr !== undefined) lines.push({ text: `at ${formatInr(row.price_inr)}`, sensitive: true });
  return { heading, title: `${titleCase(row.source)} ${whatHappened(row)}`, lines };
}

/** The two boxes shown side by side in the review panel. */
export function recordPair(detail: ExceptionDetail): RecordPair {
  const first = detail.evidence[0];
  const second = detail.evidence[1];
  const a = first ? describeEvidence(first, "This record") : null;
  let b: RecordBox | null = null;
  if (second) {
    b = describeEvidence(second, second.role === "closest_candidate" ? "Closest candidate (not a match)" : "Other record");
  } else if (detail.type === "NEGATIVE_BALANCE" && typeof detail.details.balance_after === "string") {
    b = {
      heading: "Balance after this record",
      title: "Running balance",
      lines: [{ text: `${formatQty(detail.details.balance_after)} ${detail.asset ?? ""}`.trim(), sensitive: true }],
    };
  } else if (detail.type === "PRICE_DEVIATION" && typeof detail.details.market_price === "string") {
    b = {
      heading: "Market price that day",
      title: "Reference price",
      lines: [{ text: `${formatInr(detail.details.market_price)} per ${detail.asset ?? "unit"}`, sensitive: true }],
    };
  }
  return { a, b, showMissing: b === null && MATCH_TYPES.has(detail.type) };
}

export { formatInrWhole };
