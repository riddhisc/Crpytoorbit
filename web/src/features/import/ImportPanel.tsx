import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ApiError, api, type ImportPreview, type ImportPreviewFile } from "@/api/client";
import { useUi } from "@/stores/ui";
import { waitForJob } from "@/lib/jobs";
import { refreshDesk } from "@/lib/queries";
import { connectorLabel } from "@/lib/labels";
import { Panel } from "@/components/ui/Panel";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Table } from "@/components/ui/Table";
import { ErrorState } from "@/components/ui/Card";
import { FileDropzone } from "@/components/ui/FileDropzone";
import { MappingEditor } from "./MappingEditor";

type Phase = "idle" | "checking" | "ready" | "importing";

/** Turn a failed request into what went wrong and what to do about it. */
export function describeImportError(error: unknown): { message: string; hint: string } {
  if (error instanceof ApiError) {
    if (error.code === "UNSUPPORTED_FILE") {
      return { message: error.message, hint: "Use a CSV export from WazirX or Binance, or a wallet JSON export. Other CSV layouts can be mapped after choosing the file." };
    }
    if (error.code === "FILE_TOO_LARGE") {
      return { message: error.message, hint: "Export a shorter date range, or split the file into smaller ones, and try again." };
    }
    if (error.code === "RATE_LIMITED") {
      return { message: error.message, hint: "Wait a minute and try again." };
    }
    return { message: error.message, hint: "Check the file and try again. If it keeps failing, copy the request id from support." };
  }
  const message = error instanceof Error ? error.message : "The upload did not finish.";
  return { message, hint: "Check your connection and try again. Nothing was saved." };
}

function FileChecks({ file }: { file: ImportPreviewFile }) {
  if (file.status === "needs_mapping") return <Badge tone="warn">Needs mapping</Badge>;
  if (file.status === "already_imported") return <Badge>Already imported</Badge>;
  return (
    <span className="file-checks">
      <Badge tone="ok">Ready</Badge>
      {file.missing_fees ? <Badge tone="medium">{file.missing_fees} missing fees</Badge> : null}
      {file.duplicates ? <Badge tone="medium">{file.duplicates} duplicates</Badge> : null}
      {file.errors ? <Badge tone="high">{file.errors} errors</Badge> : null}
    </span>
  );
}

function ImportBody({ hint, onDone }: { hint: string | null; onDone: () => void }) {
  const client = useQueryClient();
  const toast = useUi((state) => state.pushToast);
  const [files, setFiles] = useState<File[]>([]);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<{ message: string; hint: string } | null>(null);
  const [mapping, setMapping] = useState<{ file: File; info: ImportPreviewFile } | null>(null);

  async function check(next: File[]) {
    setError(null);
    setMapping(null);
    setFiles(next);
    setPhase("checking");
    try {
      setPreview(await api.previewImport(next));
      setPhase("ready");
    } catch (caught) {
      setPreview(null);
      setPhase("idle");
      setError(describeImportError(caught));
    }
  }

  const importable = preview ? files.filter((file) => preview.files.find((item) => item.filename === file.name)?.status === "ready") : [];
  const skippedForMapping = preview ? preview.files.filter((item) => item.status === "needs_mapping").length : 0;

  async function commit() {
    if (importable.length === 0) return;
    setPhase("importing");
    setError(null);
    try {
      const job = await api.upload(importable);
      await waitForJob(job.job_id);
      await refreshDesk(client);
      toast("Imported. Review the new exceptions.");
      onDone();
    } catch (caught) {
      setPhase("ready");
      setError(describeImportError(caught));
    }
  }

  if (mapping) {
    return (
      <MappingEditor
        file={mapping.file}
        info={mapping.info}
        onCancel={() => setMapping(null)}
        onSaved={() => {
          toast("Mapping saved. Checking the file again.");
          void check(files);
        }}
      />
    );
  }

  const busy = phase === "checking" || phase === "importing";
  return (
    <>
      <p className="cap">Drop an exchange CSV or wallet JSON. You will see a preview before anything is saved.</p>
      {hint ? <p className="notice">{hint}</p> : null}
      <FileDropzone onFiles={(chosen) => void check(chosen)} disabled={busy} />
      {phase === "checking" ? (
        <p role="status" className="cap">
          Checking your files…
        </p>
      ) : null}
      {error ? <ErrorState title="Could not use these files" message={error.message} hint={error.hint} /> : null}
      {preview ? (
        <>
          <Table
            compact
            caption="Import preview"
            rows={preview.files.map((file, index) => ({ ...file, id: `${index}-${file.filename}` }))}
            columns={[
              { key: "file", header: "File", render: (file) => file.filename },
              { key: "kind", header: "Detected as", render: (file) => (file.connector ? connectorLabel(file.connector) : "Not recognised") },
              { key: "ready", header: "Rows ready", numeric: true, render: (file) => file.rows_ready },
              { key: "check", header: "Check", render: (file) => <FileChecks file={file} /> },
              {
                key: "map",
                header: "",
                render: (file) =>
                  file.status === "needs_mapping" ? (
                    <button
                      type="button"
                      className="link"
                      onClick={() => {
                        const source = files.find((candidate) => candidate.name === file.filename);
                        if (source) setMapping({ file: source, info: file });
                      }}
                    >
                      Map columns
                    </button>
                  ) : null,
              },
            ]}
          />
          {preview.files.some((file) => file.sample_issues.length > 0) ? (
            <div>
              {preview.files
                .filter((file) => file.sample_issues.length > 0)
                .map((file) => (
                  <details key={file.filename}>
                    <summary>
                      {file.filename}: {file.errors + file.warnings} rows need attention
                    </summary>
                    <ul className="history">
                      {file.sample_issues.map((issue) => (
                        <li key={`${issue.row_number}-${issue.reason}`}>
                          Row {issue.row_number}: {issue.reason}
                        </li>
                      ))}
                    </ul>
                  </details>
                ))}
            </div>
          ) : null}
          {skippedForMapping ? (
            <p className="cap">{skippedForMapping} file(s) will be left out until their columns are mapped.</p>
          ) : null}
        </>
      ) : null}
      <div className="actions">
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button disabled={busy || importable.length === 0} onClick={() => void commit()}>
          {phase === "importing" ? "Importing…" : "Import and reconcile"}
        </Button>
      </div>
    </>
  );
}

/** The global import drawer. Open it from anywhere with useUi().openImport(). */
export function ImportPanel() {
  const open = useUi((state) => state.importOpen);
  const hint = useUi((state) => state.importHint);
  const close = useUi((state) => state.closeImport);
  return (
    <Panel open={open} onClose={close} title="Import records">
      <ImportBody hint={hint} onDone={close} />
    </Panel>
  );
}
