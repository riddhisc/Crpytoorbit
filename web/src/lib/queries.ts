import type { QueryClient } from "@tanstack/react-query";

/**
 * Refresh everything that depends on imported records or exception status: summary, match rate,
 * holdings, exceptions and their counts, tax, asset pages, ledger, connections. The signed-in session
 * is left alone so a refresh never bounces anyone to the sign-in page.
 */
export function refreshDesk(client: QueryClient): Promise<void> {
  return client.invalidateQueries({ predicate: (query) => query.queryKey[0] !== "session" });
}
