import type { ReactNode } from "react";
import { btnClass } from "./Button";

export type Column<T> = { key: string; header: string; render: (row: T) => ReactNode; numeric?: boolean };

/**
 * A plain table that scrolls sideways on narrow screens. The scroll area is focusable so keyboard
 * users can reach every column. Pass `onRow` to make rows clickable (and Enter-activatable).
 */
export function Table<T extends { id: string }>({
  rows,
  columns,
  caption,
  onRow,
  empty,
  compact,
}: {
  rows: T[];
  columns: Column<T>[];
  caption: string;
  onRow?: (row: T) => void;
  empty?: ReactNode;
  compact?: boolean;
}) {
  if (rows.length === 0) return <>{empty ?? null}</>;
  return (
    <div className="tablewrap" role="region" aria-label={caption} tabIndex={0}>
      <table className={compact ? "table-compact" : undefined}>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col" className={column.numeric ? "n" : undefined}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              tabIndex={onRow ? 0 : undefined}
              onClick={onRow ? () => onRow(row) : undefined}
              onKeyDown={onRow ? (event) => event.key === "Enter" && onRow(row) : undefined}
            >
              {columns.map((column) => (
                <td key={column.key} className={column.numeric ? "n" : undefined}>
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Pagination({
  page,
  pageSize,
  total,
  onPage,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <nav className="pager" aria-label="Pagination">
      <button type="button" className={btnClass("ghost")} disabled={page <= 1} onClick={() => onPage(page - 1)}>
        Previous
      </button>
      <span>
        Page {page} of {pages}
      </span>
      <button type="button" className={btnClass("ghost")} disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Next
      </button>
    </nav>
  );
}
