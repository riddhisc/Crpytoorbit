import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api, copyDiagnostics } from "@/api/client";
import { AppShell } from "@/components/shell/AppShell";
import { Badge } from "@/components/ui/Badge";
import { btnClass } from "@/components/ui/Button";
import { Card, EmptyState, ErrorState, LoadingBlock } from "@/components/ui/Card";
import { Field } from "@/components/ui/Misc";
import { PrivacyBlur } from "@/components/ui/PrivacyBlur";
import { errorText } from "@/lib/errors";
import { chooseFy, fyOptions } from "@/lib/fy";
import { formatInrWhole, formatSignedInr, plural } from "@/lib/format";
import { emptyYear, selectYear } from "@/lib/tax";
import { useUi } from "@/stores/ui";

export function TaxPage() {
  const storedFy = useUi((state) => state.fy);
  const setFy = useUi((state) => state.setFy);
  const toast = useUi((state) => state.pushToast);
  const openImport = useUi((state) => state.openImport);
  const query = useQuery({ queryKey: ["tax"], queryFn: ({ signal }) => api.tax(null, signal) });

  let body: React.ReactNode;
  if (query.isLoading) {
    body = <LoadingBlock label="Loading your tax estimate…" height={260} />;
  } else if (query.isError || !query.data) {
    body = (
      <ErrorState
        title="We could not load the tax estimate"
        message={errorText(query.error)}
        hint="Check your connection and retry. Your records are not affected."
        onRetry={() => void query.refetch()}
        onCopy={() => void copyDiagnostics(query.error)}
      />
    );
  } else {
    const data = query.data;
    const years = data.by_financial_year.map((year) => year.financial_year);
    const options = fyOptions(years);
    const fy = chooseFy(storedFy, years, options);
    const selected = fy ? (selectYear(data, fy) ?? emptyYear(fy)) : null;
    const open = data.open_exceptions_affecting_estimate;
    const total = selected ? (
      <>
        <h3>Total estimate</h3>
        <div className="cap">
          {selected.financial_year}
          {selected.sales_count === 0 ? " · no sales in this year" : ""}
        </div>
        <div className="big md" data-testid="tax-total">
          <PrivacyBlur>{formatInrWhole(selected.estimated_tax_inr)}</PrivacyBlur>
        </div>
        <div className="cap">
          TDS <PrivacyBlur>{formatInrWhole(selected.tds_inr)}</PrivacyBlur> (informational)
        </div>
        <div className="cta-row" style={{ marginTop: "auto", paddingTop: 16 }}>
          <a className={btnClass()} href="/api/v1/export/ledger.csv" download onClick={() => toast("Ledger CSV export started")}>
            Export ledger
          </a>
          <a className={btnClass("ghost")} href="/api/v1/export/exceptions.csv" download onClick={() => toast("Exceptions CSV export started")}>
            Export exceptions
          </a>
          <a className={btnClass("ghost")} href="/api/v1/export/report.pdf" download onClick={() => toast("PDF report download started")}>
            PDF report
          </a>
        </div>
      </>
    ) : null;
    body = (
      <>
        {options.length > 0 ? (
          <div className="filters">
            <Field label="Financial year">
              <select value={fy ?? ""} onChange={(event) => setFy(event.target.value)}>
                {[...options].reverse().map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        ) : null}
        {open > 0 ? (
          <p className="banner" role="note">
            {plural(open, "open exception")} could change this estimate.
            <Link to="/exceptions">Review them first</Link>
          </p>
        ) : null}
        <div className="grid">
          {selected ? (
            <>
              {selected.assets.length === 0 ? (
                <Card wide className="tax-empty">
                  <div className="tax-empty-grid">
                    <div>{total}</div>
                    <div className="tax-empty-note">
                      <h3>{selected.sales_count === 0 ? "No sales in this year" : "Nothing to show"}</h3>
                      <p>Tax is estimated from your sales. Pick another financial year from the list above, or import your trades to see this one.</p>
                      <div className="cta-row">
                        <button type="button" className={btnClass("ghost")} onClick={() => openImport()}>
                          Import records
                        </button>
                      </div>
                    </div>
                  </div>
                </Card>
              ) : (
                <Card>{total}</Card>
              )}
              {selected.assets.map((row) => {
                const gain = Number(row.realized_gain_inr);
                const noTax = Number(row.taxable_gain_inr) === 0 && gain < 0;
                return (
                  <Card key={row.asset}>
                    <h3>
                      <Link to={`/assets/${encodeURIComponent(row.asset)}`}>{row.asset}</Link>
                    </h3>
                    <div className="cap">
                      Net {gain < 0 ? "loss" : "gain"} <PrivacyBlur>{formatSignedInr(gain)}</PrivacyBlur>
                    </div>
                    <div className="big sm">
                      <PrivacyBlur>{formatInrWhole(row.estimated_tax_inr)}</PrivacyBlur>
                    </div>
                    <div className="cap">
                      {noTax ? "No tax on a loss. Losses are not offset." : "Tax on gains"} &middot;{" "}
                      <Link className="link" to={`/assets/${encodeURIComponent(row.asset)}`}>
                        See lots
                      </Link>
                    </div>
                  </Card>
                );
              })}
            </>
          ) : (
            <Card wide>
              <EmptyState
                title={years.length ? "No sales in this year" : "No sales yet"}
                body="Tax is estimated from sales. Import your trades, or pick another financial year."
              />
            </Card>
          )}
          <Card wide auto>
            <h3>How this is calculated</h3>
            <p className="cap" style={{ maxWidth: "70ch" }}>
              Each sale uses your oldest purchase first (FIFO). The gain on a sale is its proceeds minus the cost of the purchases it used. Tax rate {data.tax_rate_pct}%, TDS rate {data.tds_rate_pct}%. These are settings, not legal advice: check the current rules before filing.
            </p>
            <ul className="rules" aria-label="Rules behind the estimate">
              {data.rules.map((rule) => (
                <li key={rule.key}>
                  <div className="rule-head">
                    <span>
                      <b>{rule.label}</b>: {rule.value}
                    </span>
                    <Badge tone={rule.applied ? "ok" : "neutral"}>{rule.applied ? "Applied" : "Informational, not applied"}</Badge>
                  </div>
                  <p className="cap">{rule.note}</p>
                  {rule.configurable_via ? (
                    <p className="cap">
                      Change with <code>{rule.configurable_via}</code>
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
            <p className="disclaimer">ESTIMATE, not tax advice.</p>
            <p className="cap">{data.disclaimer}</p>
          </Card>
        </div>
      </>
    );
  }
  return <AppShell title="Tax">{body}</AppShell>;
}
