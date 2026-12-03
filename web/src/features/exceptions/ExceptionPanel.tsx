import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, copyDiagnostics, type ExceptionDetail } from "@/api/client";
import { useUi } from "@/stores/ui";
import { refreshDesk } from "@/lib/queries";
import { errorText } from "@/lib/errors";
import { typeLabel } from "@/lib/labels";
import { formatLocal } from "@/lib/format";
import { Panel } from "@/components/ui/Panel";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { ExceptionBadge } from "@/components/ui/Badge";
import { ErrorState, LoadingBlock } from "@/components/ui/Card";
import { PrivacyBlur } from "@/components/ui/PrivacyBlur";
import { Field } from "@/components/ui/Misc";
import { recordPair, type RecordBox } from "./pair";

const LEDGER_NOTE = "This records your decision. It does not change your imported records or tax numbers.";

function Box({ box }: { box: RecordBox }) {
  return (
    <div className="rec">
      <b>{box.heading}</b>
      <strong>{box.title}</strong>
      {box.lines.map((line, index) => (
        <div key={index}>{line.sensitive ? <PrivacyBlur>{line.text}</PrivacyBlur> : line.text}</div>
      ))}
    </div>
  );
}

function PanelBody({ id, onClose }: { id: string; onClose: () => void }) {
  const client = useQueryClient();
  const toast = useUi((state) => state.pushToast);
  const detail = useQuery({ queryKey: ["exception", id], queryFn: ({ signal }) => api.exception(id, signal) });
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (variables: { status: string; note: string; reason?: string; label: string }) =>
      api.patchException(id, variables.status, variables.note, variables.reason),
    onSuccess: async (_result, variables) => {
      await refreshDesk(client);
      toast(variables.status === "open" ? "Reopened" : `${variables.status === "resolved" ? "Resolved" : "Ignored"}: ${variables.label}`);
      onClose();
    },
    onError: (caught) => setError(`${errorText(caught, "The change was not saved.")} Nothing was changed. Try again.`),
  });

  if (detail.isLoading) return <LoadingBlock label="Loading the exception…" height={200} />;
  if (detail.isError || !detail.data) {
    return (
      <ErrorState
        title="Could not load this exception"
        message={errorText(detail.error)}
        hint="It may have been removed by a newer reconcile. Close this panel and reload the list."
        onRetry={() => void detail.refetch()}
        onCopy={() => void copyDiagnostics(detail.error)}
      />
    );
  }
  const d: ExceptionDetail = detail.data;
  const pair = recordPair(d);
  const options = d.resolution_options ?? [];
  const isOpen = d.status === "open";
  return (
    <>
      <div>
        <ExceptionBadge status={d.status} severity={d.severity} />
      </div>
      <h3>
        {d.asset ? `${d.asset} · ` : ""}
        {typeLabel(d.type)}
      </h3>
      <p className="cap">{d.explanation}</p>
      <p className="cap">
        <b>Suggested fix.</b> {d.suggested_fix}
      </p>
      {pair.a ? (
        <div className={`pair${pair.b || pair.showMissing ? "" : " single"}`}>
          <Box box={pair.a} />
          {pair.b ? <Box box={pair.b} /> : null}
          {pair.showMissing ? <div className="rec miss">No matching record found</div> : null}
        </div>
      ) : (
        <p className="cap">No records are attached to this exception.</p>
      )}
      {isOpen ? (
        <>
          <Field label="Add a note (optional)">
            <textarea rows={2} value={note} onChange={(event) => setNote(event.target.value)} />
          </Field>
          <ul className="fixes" aria-label="Resolution choices">
            {options.map((option) => (
              <li key={option.code}>
                <div className="cta-row">
                  <Button
                    variant={option.status === "resolved" ? "primary" : "ghost"}
                    disabled={mutation.isPending}
                    onClick={() => {
                      setError(null);
                      mutation.mutate({ status: option.status, note: note.trim() || option.label, reason: option.code, label: option.label });
                    }}
                  >
                    {option.label}
                  </Button>
                  {option.changes_ledger ? <Badge tone="warn">Changes your ledger</Badge> : null}
                </div>
                <p className="cap">{option.effect}</p>
              </li>
            ))}
          </ul>
          {options.length === 0 ? <p className="cap">No resolution choices are available for this exception type.</p> : null}
          {options.some((option) => !option.changes_ledger) ? <p className="notice">{LEDGER_NOTE}</p> : null}
        </>
      ) : (
        <>
          <p className="cap">
            {d.status === "resolved" ? "Resolved" : "Ignored"}
            {d.resolution_note ? `: ${d.resolution_note}` : "."}
          </p>
          <div className="cta-row">
            <Button variant="ghost" disabled={mutation.isPending} onClick={() => mutation.mutate({ status: "open", note: "Reopened", label: "Reopened" })}>
              Reopen
            </Button>
          </div>
        </>
      )}
      {error ? (
        <p role="alert" className="danger-text">
          {error}
        </p>
      ) : null}
      {d.history.length ? (
        <ul className="history" aria-label="History">
          {d.history.map((event) => (
            <li key={event.id}>
              {formatLocal(event.created_at)} · {event.actor}: {event.to_status}
              {event.note ? ` (${event.note})` : ""}
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}

export function ExceptionPanel({ id, onClose }: { id: string | null; onClose: () => void }) {
  return (
    <Panel open={id !== null} onClose={onClose} title="Review exception">
      {id ? <PanelBody key={id} id={id} onClose={onClose} /> : null}
    </Panel>
  );
}
