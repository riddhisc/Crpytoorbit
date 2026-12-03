import { TYPE_LABELS } from "@/lib/labels";
import type { Filters } from "./query";

export function FilterBar({
  filters,
  assets,
  counts,
  onChange,
}: {
  filters: Filters;
  assets: string[];
  counts?: Record<string, number>;
  onChange: (patch: Partial<Filters>) => void;
}) {
  const count = (status: string) => (counts ? ` (${counts[status] ?? 0})` : "");
  const assetOptions = filters.asset !== "all" && !assets.includes(filters.asset) ? [...assets, filters.asset] : assets;
  return (
    <div className="filters">
      <input
        type="search"
        aria-label="Search exceptions"
        placeholder="Search exceptions"
        value={filters.q}
        onChange={(event) => onChange({ q: event.target.value })}
      />
      <select aria-label="Status" value={filters.status} onChange={(event) => onChange({ status: event.target.value })}>
        <option value="open">{`Open${count("open")}`}</option>
        <option value="resolved">{`Resolved${count("resolved")}`}</option>
        <option value="ignored">{`Ignored${count("ignored")}`}</option>
        <option value="all">All statuses</option>
      </select>
      <select aria-label="Severity" value={filters.severity} onChange={(event) => onChange({ severity: event.target.value })}>
        <option value="all">All severities</option>
        <option value="high">High</option>
        <option value="medium">Medium</option>
        <option value="low">Low</option>
      </select>
      <select aria-label="Asset" value={filters.asset} onChange={(event) => onChange({ asset: event.target.value })}>
        <option value="all">All assets</option>
        {assetOptions.map((asset) => (
          <option key={asset} value={asset}>
            {asset}
          </option>
        ))}
      </select>
      <select aria-label="Type" value={filters.type} onChange={(event) => onChange({ type: event.target.value })}>
        <option value="all">All types</option>
        {Object.entries(TYPE_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </div>
  );
}
