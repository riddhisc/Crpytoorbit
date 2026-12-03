import { describe, expect, it } from "vitest";
import { saleRows } from "./AssetPage";
import type { AssetDetail } from "@/api/client";

describe("saleRows", () => {
  it("makes one row per lot slice with proportional proceeds", () => {
    const sales = [{ tx_id: "s", ts_utc: "2025-01-01T00:00:00Z", financial_year: "FY 2024-25", qty: "2", proceeds: "200", cost: "150", gain: "50", lots: [{ acquired_ts: "2024-01-01T00:00:00Z", qty: "1", cost: "60" }, { acquired_ts: "2024-02-01T00:00:00Z", qty: "1", cost: "90" }] }] as unknown as AssetDetail["sales"];
    const rows = saleRows(sales);
    expect(rows).toHaveLength(2);
    expect(rows[0].proceeds).toBe(100);
    expect(rows[0].gain).toBe(40);
  });
  it("keeps a sale with no lots as one row", () => {
    const rows = saleRows([{ tx_id: "s", ts_utc: "x", financial_year: "FY", qty: "1", proceeds: "5", cost: "3", gain: "2", lots: [] }] as unknown as AssetDetail["sales"]);
    expect(rows).toHaveLength(1);
  });
});
