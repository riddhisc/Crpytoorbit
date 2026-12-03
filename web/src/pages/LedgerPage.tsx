import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { api, copyDiagnostics } from "@/api/client";
import type { LedgerRow } from "@/api/client";
import { AppShell } from "@/components/shell/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, EmptyState, ErrorState, LoadingBlock } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Panel";
import { CopyButton, Field } from "@/components/ui/Misc";
import { PrivacyBlur } from "@/components/ui/PrivacyBlur";
import { Pagination, Table } from "@/components/ui/Table";
import { errorText } from "@/lib/errors";
import { formatInr, formatLocal, formatQty, formatUtc } from "@/lib/format";

export function LedgerPage() {
  const [params, setParams] = useSearchParams();
  const [raw, setRaw] = useState<string | null>(null);
  const query = params.toString();
  const list = useQuery({ queryKey: ["ledger", query], queryFn: ({ signal }) => api.ledger(query, signal) });
  const setParam = (key: string, value: string) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value);
      else next.delete(key);
      if (key !== "page") next.delete("page");
      return next;
    });
  return (
    <AppShell title="Ledger" hero="title">
      <Card wide>
        <div className="filters">
          <Field label="Asset">
            <input placeholder="e.g. BTC" value={params.get("asset") ?? ""} onChange={(e) => setParam("asset", e.target.value.toUpperCase())} />
          </Field>
        </div>
        {list.isLoading ? <LoadingBlock label="Loading ledger…" /> : null}
        {list.isError ? <ErrorState message={errorText(list.error)} onRetry={() => void list.refetch()} onCopy={() => void copyDiagnostics(list.error)} /> : null}
        {list.data ? (
          <Table<LedgerRow>
            caption="Ledger"
            rows={list.data.items}
            empty={<EmptyState title="Ledger is empty" body="Import a file or load the sample data to see records here." />}
            columns={[
              { key: "when", header: "When", render: (r) => <span title={formatUtc(r.ts_utc)}>{formatLocal(r.ts_utc)}</span> },
              { key: "source", header: "Source", render: (r) => <Badge>{r.source}</Badge> },
              { key: "kind", header: "Kind", render: (r) => r.kind },
              { key: "asset", header: "Asset", render: (r) => r.asset },
              { key: "qty", header: "Qty", numeric: true, render: (r) => <PrivacyBlur>{formatQty(r.qty)}{r.excluded ? " (duplicate)" : ""}</PrivacyBlur> },
              { key: "price", header: "Price", numeric: true, render: (r) => <PrivacyBlur>{formatInr(r.price_inr)}</PrivacyBlur> },
              { key: "match", header: "Match", render: (r) => (r.match_note ? <span title={r.matched_tx_id ?? ""}>{r.match_note}</span> : "—") },
              { key: "raw", header: "Raw", render: (r) => <Button variant="ghost" onClick={() => setRaw(JSON.stringify(r.raw, null, 2))}>View raw</Button> },
            ]}
          />
        ) : null}
        <Pagination page={list.data?.page ?? 1} pageSize={list.data?.page_size ?? 50} total={list.data?.total ?? 0} onPage={(p) => setParam("page", String(p))} />
      </Card>
      <Modal open={raw !== null} onOpenChange={(o) => !o && setRaw(null)} title="Original row">
        <pre className="rawjson">{raw}</pre>
        {raw ? <CopyButton text={raw} /> : null}
      </Modal>
    </AppShell>
  );
}
