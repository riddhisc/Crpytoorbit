import { Fragment, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { api, copyDiagnostics } from "@/api/client";
import { AppShell } from "@/components/shell/AppShell";
import { ErrorState, Skeleton } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { formatInr, formatQty } from "@/lib/format";

export function TaxPage() {
  const tax = useQuery({ queryKey: ["tax"], queryFn: ({ signal }) => api.tax(signal) });
  const navigate = useNavigate();
  const [open, setOpen] = useState<string | null>(null);
  const hasSales = (tax.data?.assets.length ?? 0) > 0;
  return (
    <AppShell title="Tax">
      <div className="mb-4 rounded-lg border border-warning/50 bg-raised p-3 text-sm">ESTIMATE, not tax advice. FIFO only. Losses are not offset against gains. Verify with a CA.</div>
      {tax.isLoading ? <Skeleton className="h-40" /> : null}
      {tax.isError ? <ErrorState message={(tax.error as Error).message} onRetry={() => void tax.refetch()} onCopy={() => void copyDiagnostics(tax.error)} /> : null}
      {tax.data && !hasSales ? (
        <div className="rounded-lg border border-line p-6 text-center" data-testid="tax-empty">
          <p className="font-medium">No sales to report yet</p>
          <p className="mt-1 text-sm text-muted">The estimate is built from SELL trades. Import your exchange files, or load the sample data, to see gains and tax here.</p>
          <div className="mt-4 flex justify-center">
            <Button variant="ghost" onClick={() => navigate("/import")}>Import your files</Button>
          </div>
        </div>
      ) : null}
      {tax.data && hasSales ? (
        <>
          <p className="mb-3 text-sm text-muted" title="First-in, first-out cost basis. Tax is 30% of positive per-trade gains. TDS is an informational 1% of sell value.">
            Rate {tax.data.tax_rate_pct}% · TDS reference {tax.data.tds_rate_pct}% · fees as cost: {String(tax.data.fees_as_cost)}
          </p>

          {tax.data.by_financial_year.length > 0 ? (
            <section className="mb-6" aria-labelledby="fy-heading">
              <h2 id="fy-heading" className="mb-1 text-lg">By financial year</h2>
              <p className="mb-2 text-sm text-muted">Indian tax years run 1 April to 31 March. Use the year you are filing for.</p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-muted">
                      <th scope="col">Year</th>
                      <th scope="col">Sales</th>
                      <th scope="col">Proceeds</th>
                      <th scope="col">Realized</th>
                      <th scope="col">Taxable</th>
                      <th scope="col">Estimated tax</th>
                      <th scope="col">TDS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tax.data.by_financial_year.map((year) => (
                      <tr key={year.financial_year} className="border-t border-line">
                        <th scope="row" className="py-2 text-left font-medium">{year.financial_year}</th>
                        <td className="num">{year.sales_count}</td>
                        <td className="num">{formatInr(year.proceeds_inr)}</td>
                        <td className="num">{formatInr(year.realized_gain_inr)}</td>
                        <td className="num">{formatInr(year.taxable_gain_inr)}</td>
                        <td className="num">{formatInr(year.estimated_tax_inr)}</td>
                        <td className="num">{formatInr(year.tds_inr)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}

          <h2 className="mb-2 text-lg">By asset, all years</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-muted"><th scope="col">Asset</th><th scope="col">Realized</th><th scope="col">Taxable</th><th scope="col">Estimated tax</th><th scope="col">TDS</th></tr></thead>
              <tbody>
                {tax.data.assets.map((asset) => (
                  <Fragment key={asset.asset}>
                    <tr className="border-t border-line">
                      <td>
                        <button
                          className="min-h-11"
                          aria-expanded={open === asset.asset}
                          onClick={() => setOpen(open === asset.asset ? null : asset.asset)}
                        >
                          {asset.asset}
                        </button>
                      </td>
                      <td className="num">{formatInr(asset.realized_gain_inr)}</td>
                      <td className="num">{formatInr(asset.taxable_gain_inr)}</td>
                      <td className="num">{formatInr(asset.estimated_tax_inr)}</td>
                      <td className="num">{formatInr(asset.tds_inr)}</td>
                    </tr>
                    {open === asset.asset ? (
                      <tr>
                        <td colSpan={5}>
                          {asset.sales.map((sale) => (
                            <div key={sale.tx_id} className="py-2 text-xs">
                              Sell {formatQty(sale.qty)} gain {formatInr(sale.gain)}
                              <ul>{sale.lots.map((lot, index) => <li key={index}>Lot {lot.acquired_ts || "unknown cost"} · {formatQty(lot.qty)} @ {formatInr(lot.unit_cost)}</li>)}</ul>
                            </div>
                          ))}
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                ))}
                <tr className="border-t border-line font-medium">
                  <td>Total</td>
                  <td className="num">{formatInr(tax.data.totals.realized_gain_inr)}</td>
                  <td className="num">{formatInr(tax.data.totals.taxable_gain_inr)}</td>
                  <td className="num">{formatInr(tax.data.totals.estimated_tax_inr)}</td>
                  <td className="num">{formatInr(tax.data.totals.tds_inr)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </AppShell>
  );
}
