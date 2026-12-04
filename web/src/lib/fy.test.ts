import { describe, expect, it } from "vitest";
import { chooseFy, fyLabel, fyOptions, fyStartYear, pickFy } from "./fy";
import { emptyYear, selectYear } from "./tax";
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

describe("financial year options", () => {
  it("labels years", () => {
    expect(fyLabel(2024)).toBe("FY 2024-25");
    expect(fyLabel(2099)).toBe("FY 2099-00");
  });
  it("starts the year in April", () => {
    expect(fyStartYear(new Date(2026, 11, 4))).toBe(2026);
    expect(fyStartYear(new Date(2026, 2, 31))).toBe(2025);
    expect(fyStartYear(new Date(2026, 3, 1))).toBe(2026);
  });
  it("lists every year from FY 2022-23 to now, even with no data", () => {
    expect(fyOptions([], new Date(2026, 11, 4))).toEqual([
      "FY 2022-23", "FY 2023-24", "FY 2024-25", "FY 2025-26", "FY 2026-27",
    ]);
  });
  it("widens to cover data outside that range", () => {
    expect(fyOptions(["FY 2021-22"], new Date(2023, 5, 1))[0]).toBe("FY 2021-22");
    expect(fyOptions(["FY 2030-31"], new Date(2026, 5, 1)).at(-1)).toBe("FY 2030-31");
  });
  it("chooses a stored year, else the latest with data, else the current one", () => {
    const options = fyOptions(["FY 2024-25"], new Date(2026, 11, 4));
    expect(chooseFy("FY 2023-24", ["FY 2024-25"], options)).toBe("FY 2023-24");
    expect(chooseFy("FY 1999-00", ["FY 2024-25"], options)).toBe("FY 2024-25");
    expect(chooseFy(null, [], options)).toBe("FY 2026-27");
  });
  it("makes a zero year", () => {
    expect(emptyYear("FY 2023-24")).toMatchObject({ financial_year: "FY 2023-24", sales_count: 0, estimated_tax_inr: "0", assets: [] });
  });
});
