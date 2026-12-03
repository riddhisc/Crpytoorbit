import { useEffect, useState } from "react";
import { api, type ImportPreviewFile } from "@/api/client";
import { sampleCsv } from "@/lib/csv";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Misc";
import { PrivacyBlur } from "@/components/ui/PrivacyBlur";
import { Table } from "@/components/ui/Table";
import { formatQty } from "@/lib/format";

const FIELDS: [string, string][] = [
  ["ts", "Date and time"],
  ["asset", "Asset or market"],
  ["side", "Buy or sell"],
  ["qty", "Quantity"],
  ["price", "Price (INR)"],
  ["fee", "Fee"],
  ["fee_asset", "Fee currency"],
  ["tx_hash", "Transaction hash"],
];

type PreviewResult = { rows: { asset: string; qty: string; kind: string; side: string | null }[]; issues: { reason: string }[] };

/**
 * Column mapping for a file no built-in connector recognised. Pick which column is which, check the
 * first rows, then save the mapping as a profile so this kind of file is recognised from now on.
 */
export function MappingEditor({
  file,
  info,
  onSaved,
  onCancel,
}: {
  file: File;
  info: ImportPreviewFile;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [headers, setHeaders] = useState<string[]>(info.headers);
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [name, setName] = useState(file.name.replace(/\.[^.]+$/, ""));
  const [result, setResult] = useState<PreviewResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isCsv = !file.name.toLowerCase().endsWith(".json");

  useEffect(() => {
    if (!isCsv) return;
    let cancelled = false;
    (async () => {
      try {
        const sample = sampleCsv(await file.text());
        const found = sample.headers.length ? sample.headers : info.headers;
        if (cancelled) return;
        setHeaders(found);
        setRows(sample.rows);
        const suggestion = await api.suggest(found, sample.rows);
        if (cancelled) return;
        const next: Record<string, string> = {};
        suggestion.suggestions.forEach((item) => {
          next[item.field] = item.header;
        });
        setMapping(next);
      } catch (caught) {
        if (!cancelled) setError(caught instanceof Error ? caught.message : "Could not read the file's columns.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [file, info.headers, isCsv]);

  if (!isCsv) {
    return (
      <div className="notice" role="note">
        <p>{file.name} is a JSON file with an unknown layout. Column mapping works for CSV files only. Export the records as CSV, or use a wallet export in the supported format.</p>
        <div className="cta-row">
          <Button variant="ghost" onClick={onCancel}>
            Back
          </Button>
        </div>
      </div>
    );
  }

  async function check() {
    setBusy(true);
    setError(null);
    try {
      setResult(await api.preview(headers, rows, mapping));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not preview this mapping.");
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    setBusy(true);
    setError(null);
    try {
      await api.saveProfile(name.trim() || "custom", headers, mapping);
      onSaved();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save this mapping.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="map-title" className="modal-body">
      <h3 id="map-title">Map columns for {file.name}</h3>
      <p className="cap">No built-in connector recognised this file. Tell us which column holds what.</p>
      <div className="mapgrid">
        {FIELDS.map(([key, label]) => (
          <Field key={key} label={label}>
            <select value={mapping[key] ?? ""} onChange={(event) => setMapping({ ...mapping, [key]: event.target.value })}>
              <option value="">Not in this file</option>
              {headers.map((header) => (
                <option key={header} value={header}>
                  {header}
                </option>
              ))}
            </select>
          </Field>
        ))}
      </div>
      <Field label="Save this mapping as">
        <input value={name} onChange={(event) => setName(event.target.value)} />
      </Field>
      {error ? (
        <p role="alert" className="danger-text">
          {error}
        </p>
      ) : null}
      {result ? (
        <div>
          <Table
            compact
            caption="Mapping preview"
            rows={result.rows.map((row, index) => ({ ...row, id: String(index) }))}
            columns={[
              { key: "asset", header: "Asset", render: (row) => row.asset },
              { key: "kind", header: "Kind", render: (row) => `${row.kind}${row.side ? ` ${row.side}` : ""}` },
              { key: "qty", header: "Quantity", numeric: true, render: (row) => <PrivacyBlur>{formatQty(row.qty)}</PrivacyBlur> },
            ]}
            empty={<p className="cap">No rows could be read with this mapping. Check the date and quantity columns.</p>}
          />
          {result.issues.length ? <p className="cap">{result.issues.length} sample row(s) had problems with this mapping.</p> : null}
        </div>
      ) : null}
      <div className="cta-row">
        <Button variant="ghost" onClick={() => void check()} disabled={busy}>
          Preview mapping
        </Button>
        <Button onClick={() => void save()} disabled={busy || !mapping.ts || !mapping.qty}>
          Save mapping and re-check
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          Back
        </Button>
      </div>
    </section>
  );
}
