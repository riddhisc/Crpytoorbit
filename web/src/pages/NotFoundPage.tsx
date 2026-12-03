import { AppShell } from "@/components/shell/AppShell";
import { LinkButton } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Card";

export function NotFoundPage() {
  return (
    <AppShell title="Not found" hero="title">
      <EmptyState title="That page is not on the desk" body="The link may be old or mistyped." action={<LinkButton to="/">Back to Dashboard</LinkButton>} />
    </AppShell>
  );
}
