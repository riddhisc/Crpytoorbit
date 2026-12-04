export type Filters = { q: string; status: string; severity: string; asset: string; type: string };

export const DEFAULT_FILTERS: Filters = { q: "", status: "open", severity: "all", asset: "all", type: "all" };

/** The API query string for the exceptions list. "all" means no filter for that field. */
export function buildExceptionQuery(filters: Filters, page = 1, pageSize = 50): string {
  const query = new URLSearchParams();
  if (filters.status !== "all") query.set("status", filters.status);
  if (filters.severity !== "all") query.set("severity", filters.severity);
  if (filters.asset !== "all") query.set("asset", filters.asset);
  if (filters.type !== "all") query.set("type", filters.type);
  if (filters.q.trim()) query.set("q", filters.q.trim());
  if (page > 1) query.set("page", String(page));
  query.set("page_size", String(pageSize));
  return query.toString();
}
