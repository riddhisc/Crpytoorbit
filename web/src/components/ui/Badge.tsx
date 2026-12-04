import type { ReactNode } from "react";
import { severityLabel } from "@/lib/labels";

export type BadgeTone = "neutral" | "high" | "medium" | "low" | "ok" | "warn" | "danger";

export function Badge({ tone = "neutral", children }: { tone?: BadgeTone; children: ReactNode }) {
  return <span className={`badge ${tone === "neutral" ? "" : tone}`.trim()}>{children}</span>;
}

/** Open exceptions show their severity. Resolved ones show "Resolved"; ignored ones "Ignored". */
export function ExceptionBadge({ status, severity }: { status: string; severity: string }) {
  if (status === "resolved") return <Badge tone="ok">Resolved</Badge>;
  if (status === "ignored") return <Badge>Ignored</Badge>;
  const tone: BadgeTone = severity === "high" ? "high" : severity === "medium" ? "medium" : "low";
  return <Badge tone={tone}>{severityLabel(severity)}</Badge>;
}
