import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { api, copyDiagnostics } from "@/api/client";
import { AppShell } from "@/components/shell/AppShell";
import { Button } from "@/components/ui/Button";
import { ExceptionBadge } from "@/components/ui/Badge";
import { Card, EmptyState, ErrorState, LoadingBlock } from "@/components/ui/Card";
import { Pagination } from "@/components/ui/Table";
import { ExceptionPanel } from "@/features/exceptions/ExceptionPanel";
import { FilterBar } from "@/features/exceptions/FilterBar";
import { DEFAULT_FILTERS, buildExceptionQuery, type Filters } from "@/features/exceptions/query";
import { errorText } from "@/lib/errors";
import { typeLabel } from "@/lib/labels";
import { useUi } from "@/stores/ui";

export function ExceptionsPage() {
  const [params, setParams] = useSearchParams();
  const openImport = useUi((state) => state.openImport);
  const filters: Filters = {
    q: params.get("q") ?? DEFAULT_FILTERS.q,
    status: params.get("status") ?? DEFAULT_FILTERS.status,
    severity: params.get("severity") ?? DEFAULT_FILTERS.severity,
    asset: params.get("asset") ?? DEFAULT_FILTERS.asset,
    type: params.get("type") ?? DEFAULT_FILTERS.type,
  };
  const page = Math.max(1, Number(params.get("page") ?? 1) || 1);
  const openId = params.get("open");
  const [draft, setDraft] = useState(filters.q);

  function patch(change: Partial<Filters>) {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        for (const [key, value] of Object.entries(change)) {
          const isDefault = value === "" || value === "all" || (key === "status" && value === "open");
          if (isDefault) next.delete(key);
          else next.set(key, String(value));
        }
        next.delete("page");
        return next;
      },
      { replace: true },
    );
  }

  function setPanel(id: string | null) {
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      if (id) next.set("open", id);
      else next.delete("open");
      return next;
    });
  }

  useEffect(() => {
    if (draft === filters.q) return;
    const handle = window.setTimeout(() => patch({ q: draft }), 300);
    return () => window.clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  const query = buildExceptionQuery(filters, page);
  const list = useQuery({ queryKey: ["exceptions", query], queryFn: ({ signal }) => api.exceptions(query, signal) });
  const counts = useQuery({ queryKey: ["counts"], queryFn: ({ signal }) => api.counts(signal) });
  const holdings = useQuery({ queryKey: ["holdings", null], queryFn: ({ signal }) => api.holdings(null, signal) });
  const assets = (holdings.data?.items ?? []).map((item) => item.asset);
  const hasFilters = JSON.stringify(filters) !== JSON.stringify(DEFAULT_FILTERS);

  return (
    <AppShell title="Reconcile">
      <FilterBar
        filters={{ ...filters, q: draft }}
        assets={assets}
        counts={counts.data}
        onChange={(change) => {
          if (change.q !== undefined) setDraft(change.q);
          const { q: _ignored, ...rest } = change;
          if (Object.keys(rest).length) patch(rest);
        }}
      />
      {list.isLoading ? <LoadingBlock label="Loading exceptions…" /> : null}
      {list.isError ? (
        <ErrorState
          title="We could not load exceptions"
          message={errorText(list.error)}
          hint="Check your connection, then retry. Your records are not affected."
          onRetry={() => void list.refetch()}
          onCopy={() => void copyDiagnostics(list.error)}
        />
      ) : null}
      {list.data ? (
        <Card wide>
          {list.data.items.length === 0 ? (
            <EmptyState
              title={hasFilters ? "No exceptions match" : "Nothing to reconcile"}
              body={
                hasFilters
                  ? "Change a filter, or import more records."
                  : "Every imported record matches. Open the tax report, or import more records."
              }
              action={
                hasFilters ? (
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setDraft("");
                      setParams(new URLSearchParams());
                    }}
                  >
                    Clear filters
                  </Button>
                ) : (
                  <Button onClick={() => openImport()}>Import records</Button>
                )
              }
            />
          ) : (
            <>
              <p className="cap" aria-live="polite">
                {list.data.total} {list.data.total === 1 ? "result" : "results"}
              </p>
              <ul className="exc-list">
                {list.data.items.map((item) => (
                  <li key={item.id} className="exc">
                    <span>
                      <ExceptionBadge status={item.status} severity={item.severity} />
                    </span>
                    <p>
                      <b>{item.asset ?? "—"}</b> &middot; {typeLabel(item.type)}
                      <small>{item.explanation}</small>
                    </p>
                    <Button
                      variant={item.status === "open" ? "primary" : "ghost"}
                      aria-label={`${item.status === "open" ? "Review" : "View"} ${typeLabel(item.type)} for ${item.asset ?? "record"}`}
                      onClick={() => setPanel(item.id)}
                    >
                      {item.status === "open" ? "Review" : "View"}
                    </Button>
                  </li>
                ))}
              </ul>
              <Pagination
                page={page}
                pageSize={list.data.page_size}
                total={list.data.total}
                onPage={(next) =>
                  setParams((previous) => {
                    const updated = new URLSearchParams(previous);
                    if (next > 1) updated.set("page", String(next));
                    else updated.delete("page");
                    return updated;
                  })
                }
              />
            </>
          )}
        </Card>
      ) : null}
      <ExceptionPanel id={openId} onClose={() => setPanel(null)} />
    </AppShell>
  );
}
