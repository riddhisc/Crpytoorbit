import { describe, expect, it } from "vitest";
import { pickFy } from "./fy";
import { selectYear } from "./tax";
import type { TaxResponse } from "@/api/client";

describe("pickFy", () => {
  it("keeps a valid choice, else the latest year", () => {
    expect(pickFy("FY 2024-25", ["FY 2024-25", "FY 2025-26"])).toBe("FY 2024-25");
    expect(pickFy("FY 2019-20", ["FY 2024-25", "FY 2025-26"])).toBe("FY 2025-26");
    expect(pickFy(null, [])).toBeNull();
  });
});

describe("selectYear", () => {
  const data = {
    selected_year: null,
    by_financial_year: [{ financial_year: "FY 2024-25", sales_count: 2, proceeds_inr: "10", realized_gain_inr: "4", taxable_gain_inr: "4", estimated_tax_inr: "1.2", tds_inr: "0.1" }],
    by_asset_financial_year: [
      { financial_year: "FY 2024-25", asset: "BTC" },
      { financial_year: "FY 2025-26", asset: "ETH" },
    ],
  } as unknown as TaxResponse;
  it("builds a year from the lists", () => {
    const year = selectYear(data, "FY 2024-25");
    expect(year?.sales_count).toBe(2);
    expect(year?.assets).toHaveLength(1);
  });
  it("returns null for unknown years", () => {
    expect(selectYear(data, "FY 2030-31")).toBeNull();
    expect(selectYear(data, null)).toBeNull();
  });
});
