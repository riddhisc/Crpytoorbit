import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { api, copyDiagnostics, type AssetDetail } from "@/api/client";
import { AppShell } from "@/components/shell/AppShell";
import { AssetIcon } from "@/components/ui/AssetIcon";
import { Card, EmptyState, ErrorState, LoadingBlock } from "@/components/ui/Card";
import { PrivacyBlur } from "@/components/ui/PrivacyBlur";
import { Table } from "@/components/ui/Table";
import { errorText } from "@/lib/errors";
import { pickFy } from "@/lib/fy";
import { formatDate, formatInr, formatInrWhole, formatQty, formatSignedInr } from "@/lib/format";
import { useUi } from "@/stores/ui";

type SaleRow = { id: string; sold: string; fy: string; from: string; qty: string; cost: number; proceeds: number; gain: number };

/** One row per slice of a sale: the lot it consumed, with that slice's cost, proceeds and gain. */
export function saleRows(sales: AssetDetail["sales"]): SaleRow[] {
  return sales.flatMap((sale, saleIndex) => {
    const saleQty = Number(sale.qty);
    const unitProceeds = saleQty ? Number(sale.proceeds) / saleQty : 0;
    if (sale.lots.length === 0) {
      return [
        { id: `${sale.tx_id}-${saleIndex}`, sold: sale.ts_utc, fy: sale.financial_year, from: "", qty: sale.qty, cost: Number(sale.cost), proceeds: Number(sale.proceeds), gain: Number(sale.gain) },
      ];
    }
    return sale.lots.map((lot, lotIndex) => {
      const proceeds = Number(lot.qty) * unitProceeds;
      const cost = Number(lot.cost);
      return { id: `${sale.tx_id}-${lotIndex}`, sold: sale.ts_utc, fy: sale.financial_year, from: lot.acquired_ts, qty: lot.qty, cost, proceeds, gain: proceeds - cost };
    });
  });
}

export function AssetPage() {
  const { asset = "" } = useParams();
  const storedFy = useUi((state) => state.fy);
  const query = useQuery({ queryKey: ["asset", asset], queryFn: ({ signal }) => api.asset(asset, signal) });

  let body: React.ReactNode;
  if (query.isLoading) {
    body = <LoadingBlock label="Loading this asset…" height={260} />;
  } else if (query.isError || !query.data) {
    body = (
      <ErrorState
        title={`We could not load ${asset}`}
        message={errorText(query.error)}
        hint="Check the asset symbol in the address, or go back to the dashboard and pick it from there."
        onRetry={() => void query.refetch()}
        onCopy={() => void copyDiagnostics(query.error)}
      />
    );
  } else {
    const d = query.data;
    const years = d.tax_by_year.map((year) => year.financial_year);
    const fy = pickFy(storedFy, years);
    const year = d.tax_by_year.find((item) => item.financial_year === fy);
    const rows = saleRows(d.sales);
    body = (
      <>
        <Link className="back" to="/">
          ← All assets
        </Link>
        {d.lots.length === 0 && d.sales.length === 0 ? (
          <Card wide>
            <EmptyState title={`No ${asset} records yet`} body="Import a file that contains this asset to see its purchase lots and sales." />
          </Card>
        ) : (
          <div className="grid">
            <Card>
              <h2>{d.name}</h2>
              <div className="cap">Balance</div>
              <div className="big md">
                <PrivacyBlur>{formatQty(d.balance, 4)}</PrivacyBlur> {d.asset}
              </div>
              <div className="row">
                <div className="stat">
                  Est. tax {fy ?? ""}
                  <br />
                  <b>
                    <PrivacyBlur>{formatInrWhole(year?.estimated_tax_inr ?? 0)}</PrivacyBlur>
                  </b>
                  {d.open_exceptions > 0 ? (
                    <>
                      <br />
                      <Link to={`/exceptions?asset=${encodeURIComponent(d.asset)}`} className="danger-text">
                        {d.open_exceptions} to review
                      </Link>
                    </>
                  ) : null}
                </div>
                <AssetIcon symbol={d.asset} />
              </div>
            </Card>
            <Card span2>
              <h2>Purchase lots</h2>
              <div className="cap">Oldest lots are used first when you sell</div>
              <Table
                caption={`${d.name} purchase lots`}
                rows={d.lots.map((lot) => ({ ...lot, id: lot.tx_id }))}
                empty={<p className="cap">No purchases recorded yet.</p>}
                columns={[
                  { key: "bought", header: "Bought", render: (lot) => formatDate(lot.acquired_ts) },
                  { key: "qty", header: "Quantity", numeric: true, render: (lot) => <PrivacyBlur>{formatQty(lot.qty)}</PrivacyBlur> },
                  { key: "price", header: "Price", numeric: true, render: (lot) => <PrivacyBlur>{formatInr(lot.unit_cost)}</PrivacyBlur> },
                  { key: "left", header: "Remaining", numeric: true, render: (lot) => <PrivacyBlur>{formatQty(lot.remaining, 4)}</PrivacyBlur> },
                ]}
              />
            </Card>
            <Card wide>
              <h2>Sales matched to lots</h2>
              <div className="cap">Each row is part of a sale and the purchase it used</div>
              <Table
                caption={`${d.name} sales matched to purchase lots`}
                rows={rows}
                empty={<p className="cap">No sales yet.</p>}
                columns={[
                  { key: "sold", header: "Sold", render: (row) => formatDate(row.sold) },
                  { key: "fy", header: "Year", render: (row) => row.fy },
                  { key: "from", header: "From lot", render: (row) => (row.from ? formatDate(row.from) : "No matching purchase") },
                  { key: "qty", header: "Quantity", numeric: true, render: (row) => <PrivacyBlur>{formatQty(row.qty, 4)}</PrivacyBlur> },
                  { key: "cost", header: "Cost", numeric: true, render: (row) => <PrivacyBlur>{formatInrWhole(row.cost)}</PrivacyBlur> },
                  { key: "proceeds", header: "Proceeds", numeric: true, render: (row) => <PrivacyBlur>{formatInrWhole(row.proceeds)}</PrivacyBlur> },
                  {
                    key: "gain",
                    header: "Gain",
                    numeric: true,
                    render: (row) => (
                      <span className={row.gain < 0 ? "neg" : "pos"}>
                        <PrivacyBlur>{formatSignedInr(row.gain)}</PrivacyBlur>
                      </span>
                    ),
                  },
                ]}
              />
              <p className="cap">Per-lot figures are rounded for display. The tax report has the exact sale totals.</p>
            </Card>
          </div>
        )}
      </>
    );
  }
  return <AppShell title={query.data ? query.data.name : asset}>{body}</AppShell>;
}
