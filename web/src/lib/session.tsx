import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { api, ApiError, UNAUTHORIZED_EVENT } from "@/api/client";
import { Boot } from "@/components/shell/Boot";

/** Who is signed in. Resolves with auth_required=false in single-user mode, with no sign-in. */
export function useSession() {
  return useQuery({
    queryKey: ["session"],
    queryFn: ({ signal }) => api.me(signal),
    retry: false,
    staleTime: 60_000,
  });
}

/** Wraps every page that shows a person's data. Anyone not signed in is sent to the sign-in page. */
export function RequireAuth() {
  const session = useSession();
  const client = useQueryClient();
  const location = useLocation();

  useEffect(() => {
    // Any data request that comes back 401 (for example an expired session) re-checks who we are.
    const recheck = () => void client.invalidateQueries({ queryKey: ["session"] });
    window.addEventListener(UNAUTHORIZED_EVENT, recheck);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, recheck);
  }, [client]);

  if (session.isLoading) return <Boot message="Loading Orbit Ledger…" />;
  if (session.error instanceof ApiError && session.error.code === "UNAUTHORIZED") {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  if (session.isError) {
    return (
      <Boot message={`We could not reach the server: ${(session.error as Error).message}. Check that it is running, then try again.`}>
        <div className="cta-row">
          <button type="button" className="btn" onClick={() => void session.refetch()}>
            Try again
          </button>
        </div>
      </Boot>
    );
  }
  return <Outlet />;
}
