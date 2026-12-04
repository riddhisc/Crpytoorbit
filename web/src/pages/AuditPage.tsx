import { useQuery } from "@tanstack/react-query";
import { api, copyDiagnostics } from "@/api/client";
import type { AuditEvent } from "@/api/client";
import { AppShell } from "@/components/shell/AppShell";
import { btnClass } from "@/components/ui/Button";
import { Card, EmptyState, ErrorState, LoadingBlock } from "@/components/ui/Card";
import { Table } from "@/components/ui/Table";
import { errorText } from "@/lib/errors";
import { typeLabel } from "@/lib/labels";
import { formatLocal } from "@/lib/format";

export function AuditPage() {
  const audit = useQuery({ queryKey: ["audit"], queryFn: ({ signal }) => api.audit(signal) });
  return (
    <AppShell title="Audit log" hero="title">
      <Card wide>
        <div className="cta-row">
          <a className={btnClass("ghost")} href="/api/v1/export/exceptions.csv" download>Export exceptions CSV</a>
        </div>
        {audit.isLoading ? <LoadingBlock label="Loading audit log…" /> : null}
        {audit.isError ? <ErrorState message={errorText(audit.error)} onRetry={() => void audit.refetch()} onCopy={() => void copyDiagnostics(audit.error)} /> : null}
        {audit.data ? (
          <Table<AuditEvent>
            caption="Audit log"
            rows={audit.data.items}
            empty={<EmptyState title="No decisions yet" body="Every decision you record on an exception appears here." />}
            columns={[
              { key: "when", header: "When", render: (e) => formatLocal(e.created_at) },
              { key: "who", header: "Who", render: (e) => e.actor },
              { key: "what", header: "What", render: (e) => `${e.exception_type ? typeLabel(e.exception_type) : "Exception"}: ${e.from_status ?? "new"} → ${e.to_status}` },
              { key: "note", header: "Note", render: (e) => e.note ?? "—" },
            ]}
          />
        ) : null}
      </Card>
    </AppShell>
  );
}
