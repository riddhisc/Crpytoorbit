import { describe, expect, it } from "vitest";
import { recordPair } from "./pair";
import type { ExceptionDetail } from "@/api/client";

const row = { kind: "TRANSFER_OUT", source: "wazirx", asset: "BTC", qty: "0.5", ts_utc: "2024-06-03T10:00:00Z", price_inr: null, side: null };

describe("recordPair", () => {
  it("shows the dashed missing box for match types with one record", () => {
    const pair = recordPair({ type: "UNMATCHED_WITHDRAWAL", evidence: [row] } as unknown as ExceptionDetail);
    expect(pair.a?.title).toBe("Wazirx withdrawal");
    expect(pair.b).toBeNull();
    expect(pair.showMissing).toBe(true);
  });
  it("does not show the missing box for other types", () => {
    const pair = recordPair({ type: "MISSING_FEE", evidence: [row] } as unknown as ExceptionDetail);
    expect(pair.showMissing).toBe(false);
  });
});
