import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api, copyDiagnostics, type AssetHolding } from "@/api/client";
import { AppShell } from "@/components/shell/AppShell";
import { AssetIcon } from "@/components/ui/AssetIcon";
import { Button, LinkButton, PlusButton } from "@/components/ui/Button";
import { Card, EmptyState, ErrorState, LoadingBlock } from "@/components/ui/Card";
import { Field } from "@/components/ui/Misc";
import { Modal } from "@/components/ui/Panel";
import { PlusIcon } from "@/components/ui/icons";
import { PrivacyBlur } from "@/components/ui/PrivacyBlur";
import { Sparkline } from "@/components/ui/Sparkline";
import { errorText } from "@/lib/errors";
import { pickFy } from "@/lib/fy";
import { formatInrWhole, formatPct, formatQty, plural } from "@/lib/format";
import { refreshDesk } from "@/lib/queries";
import { loadSampleData } from "@/lib/sample";
import { STARTER_VISIBLE, starterHoldings } from "@/lib/starter";
import { useUi } from "@/stores/ui";

function AssetCard({ item, fy, placeholder = false }: { item: AssetHolding; fy: string | null; placeholder?: boolean }) {
  const openImport = useUi((state) => state.openImport);
  return (
    <Card>
      <h3>
        <Link to={`/assets/${encodeURIComponent(item.asset)}`}>{item.name}</Link>
      </h3>
      <div className="cap">
        <PrivacyBlur>{formatQty(item.balance, 4)}</PrivacyBlur> {item.asset} &middot;{" "}
        {placeholder ? "no records yet" : item.open_exceptions > 0 ? <b className="danger-text">{item.open_exceptions} to review</b> : "all matched"}
      </div>
      <div className="row">
        <AssetIcon symbol={item.asset} />
        <div className="stat">
          Est. tax {fy ?? ""}
          <br />
          <b>
            <PrivacyBlur>{formatInrWhole(item.estimated_tax_inr)}</PrivacyBlur>
          </b>
        </div>
        <PlusButton label={`Import ${item.name} records`} icon={<PlusIcon />} onClick={() => openImport(`Add a ${item.name} export or wallet file.`)} />
      </div>
    </Card>
  );
}

export function DashboardPage() {
  const client = useQueryClient();
  const storedFy = useUi((state) => state.fy);
  const setFy = useUi((state) => state.setFy);
  const openImport = useUi((state) => state.openImport);
  const toast = useUi((state) => state.pushToast);
  const summary = useQuery({ queryKey: ["summary"], queryFn: ({ signal }) => api.summary(signal) });
  const rate = useQuery({ queryKey: ["match-rate"], queryFn: ({ signal }) => api.matchRate(30, signal) });
  const holdings = useQuery({ queryKey: ["holdings", storedFy], queryFn: ({ signal }) => api.holdings(storedFy, signal) });
  const sample = useQuery({ queryKey: ["demo-status"], queryFn: ({ signal }) => api.demoStatus(signal) });
  const [clearOpen, setClearOpen] = useState(false);
  const [showAllStarters, setShowAllStarters] = useState(false);

  async function loadSample() {
    if (await loadSampleData()) {
      await refreshDesk(client);
      toast("Sample data loaded. Review the exceptions.");
    }
  }

  async function clearSample() {
    try {
      await api.reset();
      setClearOpen(false);
      await refreshDesk(client);
      toast("Cleared. Your desk is empty again.");
    } catch (caught) {
      toast(`Could not clear the data. ${errorText(caught)}`);
    }
  }

  const failure = summary.error ?? holdings.error;
  let body: React.ReactNode = null;

  if (summary.isLoading || holdings.isLoading) {
    body = <LoadingBlock label="Loading your dashboard…" height={280} />;
  } else if (failure) {
    body = (
      <ErrorState
        title="We could not load your dashboard"
        message={errorText(failure)}
        hint="Check that the server is running and you are signed in, then retry."
        onRetry={() => {
          void summary.refetch();
          void holdings.refetch();
        }}
        onCopy={() => void copyDiagnostics(failure)}
      />
    );
  } else if (summary.data && holdings.data) {
    const s = summary.data;
    const h = holdings.data;
    if (s.total_records === 0 && h.items.length === 0) {
      body = (
        <>
          <Card wide className="empty-card">
            <EmptyState
              title="Your ledger is empty"
              body="Import an exchange CSV or wallet export to see your match rate and tax estimate, or explore with sample data."
              action={
                <>
                  <Button onClick={() => openImport()}>Import records</Button>
                  <Button variant="ghost" onClick={() => void loadSample()}>
                    Try with sample data
                  </Button>
                </>
              }
            />
          </Card>
          <h2 className="sr-only">Assets you can import</h2>
          <div className="grid starter">
            {starterHoldings()
              .slice(0, showAllStarters ? undefined : STARTER_VISIBLE)
              .map((item) => (
                <AssetCard key={item.asset} item={item} fy={null} placeholder />
              ))}
          </div>
          <div className="cta-row starter-more">
            <Button variant="ghost" aria-expanded={showAllStarters} onClick={() => setShowAllStarters(!showAllStarters)}>
              {showAllStarters ? "Show fewer assets" : "Show more assets"}
            </Button>
          </div>
        </>
      );
    } else {
      const open = s.open_exceptions;
      const live = Number(s.records_matched_pct);
      const history = (rate.data?.history ?? []).map((point) => Number(point.records_matched_pct));
      const series = history.length > 0 && Math.abs(history[history.length - 1] - live) < 0.005 ? history : [...history, live];
      const fy = pickFy(storedFy, h.financial_years) ?? h.financial_year;
      const sparkLabel = `Match rate over the last ${series.length} readings, from ${series[0].toFixed(1)}% to ${live.toFixed(1)}%`;
      body = (
        <>
          {sample.data?.loaded && summary.data.demo_mode ? (
            <div className="banner" role="status">
              <p>
                <b>You are looking at sample data.</b> Clear it before importing your own files, or the two will be mixed in your tax estimate.
              </p>
              <Button variant="ghost" onClick={() => setClearOpen(true)}>
                Clear sample data
              </Button>
            </div>
          ) : null}
          <Card wide className="status">
            <div>
              <div className="big" data-testid="match-rate">
                {formatPct(s.records_matched_pct)}
              </div>
              <p className="sentence">
                {open > 0
                  ? `${plural(open, "exception")} ${open === 1 ? "needs" : "need"} a decision before the tax numbers are final.`
                  : "Everything matches. Your tax report is ready."}
              </p>
              <p className="cap">
                Transfers matched: {formatPct(s.matched_pct)} &middot; {plural(s.total_records, "record")} imported
              </p>
              <div className="cta-row">
                {open > 0 ? <LinkButton to="/exceptions">Review {plural(open, "exception")}</LinkButton> : <LinkButton to="/tax">Open tax report</LinkButton>}
              </div>
            </div>
            <div>
              <p className="cap" style={{ margin: "0 0 6px" }}>
                Match rate by import
              </p>
              {rate.isError ? <p className="cap">The trend could not be loaded. Refresh to try again.</p> : <Sparkline values={series} label={sparkLabel} />}
            </div>
          </Card>
          {h.financial_years.length > 1 ? (
            <div className="filters">
              <Field label="Financial year">
                <select value={fy ?? ""} onChange={(event) => setFy(event.target.value)}>
                  {[...h.financial_years].sort().reverse().map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          ) : null}
          <h2 className="sr-only">Assets</h2>
          <div className="grid">
            {h.items.map((item) => (
              <AssetCard key={item.asset} item={item} fy={h.financial_year ?? fy} />
            ))}
          </div>
        </>
      );
    }
  }

  return (
    <AppShell title="Dashboard">
      {body}
      <Modal open={clearOpen} onOpenChange={setClearOpen} title="Clear sample data">
        <p>This erases everything on your desk: the sample files and any files of your own that you imported. It cannot be undone.</p>
        <div className="cta-row">
          <Button variant="ghost" onClick={() => setClearOpen(false)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={() => void clearSample()}>
            Erase everything
          </Button>
        </div>
      </Modal>
    </AppShell>
  );
}
