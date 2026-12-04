import type { TaxResponse, TaxYearSelection } from "@/api/client";

/**
 * One financial year's totals and per-asset rows. Uses the server's `selected_year` when it is for the
 * requested year; otherwise builds the same thing from the per-year and per-asset-per-year lists.
 */
export function selectYear(data: TaxResponse, fy: string | null): TaxYearSelection | null {
  if (!fy) return null;
  if (data.selected_year && data.selected_year.financial_year === fy) return data.selected_year;
  const year = data.by_financial_year.find((item) => item.financial_year === fy);
  if (!year) return null;
  return {
    financial_year: fy,
    sales_count: year.sales_count,
    proceeds_inr: year.proceeds_inr,
    realized_gain_inr: year.realized_gain_inr,
    taxable_gain_inr: year.taxable_gain_inr,
    estimated_tax_inr: year.estimated_tax_inr,
    tds_inr: year.tds_inr,
    assets: data.by_asset_financial_year.filter((row) => row.financial_year === fy),
  };
}

/** A year with no sales, so the page can still show it as zero instead of hiding it. */
export function emptyYear(fy: string): TaxYearSelection {
  return {
    financial_year: fy,
    sales_count: 0,
    proceeds_inr: "0",
    realized_gain_inr: "0",
    taxable_gain_inr: "0",
    estimated_tax_inr: "0",
    tds_inr: "0",
    assets: [],
  };
}
