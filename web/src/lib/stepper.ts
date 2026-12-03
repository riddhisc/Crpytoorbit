export type Step = "import" | "reconcile" | "report";
export type Section = "portfolio" | "exceptions" | "tax";

export const STEP_ROUTES: Record<Step, string> = {
  import: "/connections",
  reconcile: "/exceptions",
  report: "/tax",
};

export const STEP_LABELS: Record<Step, string> = { import: "Import", reconcile: "Reconcile", report: "Report" };

/**
 * The dark word in the hero. On the Connections, Reconcile and Tax screens it is that screen's own step.
 * Everywhere else it is the next thing to do: Reconcile while exceptions are open, otherwise Report.
 */
export function hotStep(pathname: string, openExceptions: number): Step {
  if (pathname.startsWith("/connections")) return "import";
  if (pathname.startsWith("/exceptions")) return "reconcile";
  if (pathname.startsWith("/tax")) return "report";
  return openExceptions > 0 ? "reconcile" : "report";
}

/** Which of the Portfolio | Exceptions | Tax tabs is selected, or null on screens that are none of them. */
export function activeSection(pathname: string): Section | null {
  if (pathname === "/" || pathname.startsWith("/assets/")) return "portfolio";
  if (pathname.startsWith("/exceptions")) return "exceptions";
  if (pathname.startsWith("/tax")) return "tax";
  return null;
}
