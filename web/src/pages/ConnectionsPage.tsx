import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, copyDiagnostics } from "@/api/client";
import type { ImportIssue } from "@/api/client";
import { AppShell } from "@/components/shell/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, EmptyState, ErrorState, LoadingBlock } from "@/components/ui/Card";
import { Field } from "@/components/ui/Misc";
import { Table } from "@/components/ui/Table";
import { connectorLabel } from "@/lib/labels";
import { errorText } from "@/lib/errors";
import { formatLocal, plural } from "@/lib/format";
import { useUi } from "@/stores/ui";

function csvCell(value: string | number): string {
  const text = String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function issuesToCsv(issues: ImportIssue[]): string {
  const head = ["source", "filename", "row", "severity", "reason", "raw"];
  const lines = issues.map((i) => [i.source, i.filename ?? "", i.row_number, i.severity, i.reason, i.raw_text].map(csvCell).join(","));
  return [head.join(","), ...lines].join("\n");
}

function downloadIssues(issues: ImportIssue[]) {
  const url = URL.createObjectURL(new Blob([issuesToCsv(issues)], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "import-issues.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function ServiceStatus() {
  const health = useQuery({ queryKey: ["svc", "health"], queryFn: ({ signal }) => api.health(signal), retry: false });
  const ready = useQuery({ queryKey: ["svc", "ready"], queryFn: ({ signal }) => api.ready(signal), retry: false });
  const metrics = useQuery({ queryKey: ["svc", "metrics"], queryFn: ({ signal }) => api.metrics(signal), retry: false });
  const refresh = () => void Promise.all([health.refetch(), ready.refetch(), metrics.refetch()]);
  const item = (name: string, q: { isLoading: boolean; isError: boolean; error: unknown }, ok: string, detail?: string) => (
    <div className="service">
      <strong>{name}</strong>
      {q.isLoading ? <Badge>Checking…</Badge> : q.isError ? <Badge tone="danger">Unavailable</Badge> : <Badge tone="ok">{ok}</Badge>}
      <span className="muted">{q.isError ? errorText(q.error) : detail}</span>
    </div>
  );
  return (
    <Card wide aria-labelledby="svc-h">
      <h2 id="svc-h" className="cap">Service status</h2>
      {item("Health", health, health.data?.status ?? "ok", "/health")}
      {item("Ready", ready, ready.data?.status ?? "ready", ready.data ? `Revision ${ready.data.revision}` : "/ready")}
      {item("Metrics", metrics, "Reporting", metrics.data ? `${plural(metrics.data.split("\n").filter(Boolean).length, "line")} at /metrics` : "/metrics")}
      <div className="cta-row"><Button variant="ghost" onClick={refresh}>Refresh status</Button></div>
    </Card>
  );
}

function WebhookForm() {
  const client = useQueryClient();
  const toast = useUi((s) => s.pushToast);
  const current = useQuery({ queryKey: ["webhook"], queryFn: () => api.webhook() });
  const [url, setUrl] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const values = {
    url: url ?? current.data?.url ?? "",
    secret: secret ?? current.data?.secret ?? "",
    enabled: enabled ?? current.data?.enabled ?? false,
  };
  const save = useMutation({
    mutationFn: () => api.saveWebhook(values),
    onSuccess: () => {
      toast("Webhook saved.");
      void client.invalidateQueries({ queryKey: ["connections"] });
      void client.invalidateQueries({ queryKey: ["webhook"] });
    },
    onError: (e) => toast(`Could not save the webhook. ${errorText(e)}`),
  });
  const test = useMutation({
    mutationFn: () => api.testWebhook(),
    onSuccess: (r) => {
      toast(`Test event ${r.status}${r.last_error ? `: ${r.last_error}` : ""}`);
      void client.invalidateQueries({ queryKey: ["connections"] });
    },
    onError: (e) => toast(`Test failed. ${errorText(e)}`),
  });
  return (
    <Card wide aria-labelledby="wh-h">
      <h2 id="wh-h" className="cap">Webhook</h2>
      <p className="muted">Send an event to your own URL when an exception is resolved. Events are signed with the secret.</p>
      <form className="form-stack" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
        <Field label="Webhook URL"><input type="url" value={values.url} onChange={(e) => setUrl(e.target.value)} /></Field>
        <Field label="Signing secret"><input value={values.secret} onChange={(e) => setSecret(e.target.value)} autoComplete="off" /></Field>
        <label className="field-inline">
          <input type="checkbox" checked={values.enabled} onChange={(e) => setEnabled(e.target.checked)} /> Enabled
        </label>
        <div className="cta-row">
          <Button type="submit" disabled={save.isPending}>Save webhook</Button>
          <Button variant="ghost" disabled={test.isPending} onClick={() => test.mutate()}>Send test event</Button>
        </div>
      </form>
    </Card>
  );
}

export function ConnectionsPage() {
  const openImport = useUi((s) => s.openImport);
  const conns = useQuery({ queryKey: ["connections"], queryFn: ({ signal }) => api.connections(signal) });
  const issues = useQuery({ queryKey: ["issues"], queryFn: ({ signal }) => api.issues(signal) });
  const wh = conns.data?.webhook;
  return (
    <AppShell title="Connections" hero="title">
      <div className="grid">
        {conns.isLoading ? <LoadingBlock label="Loading connections…" /> : null}
        {conns.isError ? <ErrorState message={errorText(conns.error)} onRetry={() => void conns.refetch()} onCopy={() => void copyDiagnostics(conns.error)} /> : null}
        {conns.data?.connectors.map((c) => (
          <Card key={c.key} aria-label={connectorLabel(c.key) || c.label}>
            <h2 className="cap">{c.label}</h2>
            <p className="big sm">{c.records}</p>
            <p className="muted">{plural(c.records, "record")} from {plural(c.files_imported, "file")}</p>
            <p className="muted">{c.last_import_at ? `Last import ${formatLocal(c.last_import_at)}${c.last_filename ? ` (${c.last_filename})` : ""}` : "Nothing imported yet"}</p>
            {c.kind === "webhook" && wh ? (
              <Badge tone={wh.enabled && wh.url_set ? "ok" : "neutral"}>{wh.enabled && wh.url_set ? `Webhook on${wh.last_delivery_status ? `, last ${wh.last_delivery_status}` : ""}` : "Webhook off"}</Badge>
            ) : null}
          </Card>
        ))}
        <Card className="auto" aria-label="Add a connection">
          <h2 className="cap">Add records</h2>
          <p className="muted">Supported formats: CSV, JSON or TXT exports from your exchanges and wallets. Unknown layouts open a column-mapping step.</p>
          <div className="cta-row"><Button onClick={() => openImport()}>Import records</Button></div>
        </Card>
        <Card wide aria-labelledby="iss-h">
          <h2 id="iss-h" className="cap">Import issues</h2>
          {issues.isError ? <ErrorState message={errorText(issues.error)} onRetry={() => void issues.refetch()} /> : null}
          {issues.data ? (
            <>
              <Table<ImportIssue>
                caption="Import issues"
                compact
                rows={issues.data.items}
                empty={<EmptyState title="No import issues" body="Every row in your files was read cleanly." />}
                columns={[
                  { key: "file", header: "File", render: (i) => i.filename ?? i.source },
                  { key: "row", header: "Row", numeric: true, render: (i) => i.row_number },
                  { key: "sev", header: "Severity", render: (i) => <Badge tone={i.severity === "error" ? "danger" : "warn"}>{i.severity}</Badge> },
                  { key: "why", header: "Reason", render: (i) => i.reason },
                ]}
              />
              {issues.data.items.length > 0 ? (
                <div className="cta-row"><Button variant="ghost" onClick={() => downloadIssues(issues.data!.items)}>Download issues CSV</Button></div>
              ) : null}
            </>
          ) : null}
        </Card>
        <ServiceStatus />
        <WebhookForm />
      </div>
    </AppShell>
  );
}
