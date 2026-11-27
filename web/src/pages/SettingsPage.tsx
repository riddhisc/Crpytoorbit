import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { api } from "@/api/client";
import { AppShell } from "@/components/shell/AppShell";
import { Modal } from "@/components/ui/Drawer";
import { useUi } from "@/stores/ui";
import { useSession } from "@/lib/session";

export function SettingsPage() {
  const webhook = useQuery({ queryKey: ["webhook"], queryFn: () => api.webhook() });
  const summary = useQuery({ queryKey: ["summary"], queryFn: ({ signal }) => api.summary(signal) });
  const [url, setUrl] = useState("");
  const [secret, setSecret] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [typed, setTyped] = useState("");
  const [message, setMessage] = useState("");
  const theme = useUi((state) => state.theme);
  const toggle = useUi((state) => state.toggleTheme);
  const client = useQueryClient();
  const navigate = useNavigate();
  const session = useSession();
  const [deleting, setDeleting] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");

  async function deleteAccount() {
    setDeleteError("");
    try {
      await api.deleteAccount(deletePassword);
      client.clear();
      navigate("/login", { replace: true });
    } catch (caught) {
      setDeleteError(caught instanceof Error ? caught.message : "Could not delete the account.");
    }
  }

  return (
    <AppShell title="Settings">
      {summary.data?.demo_mode ? <p className="mb-4 rounded-lg border border-line p-3 text-sm">Reset is enabled. It erases only your own imports, ledger, and exceptions.</p> : null}
      <section className="max-w-xl space-y-3">
        <label className="block text-sm">Webhook URL
          <input className="mt-1 min-h-11 w-full rounded-md border border-line bg-bg px-3" defaultValue={webhook.data?.url} onChange={(event) => setUrl(event.target.value)} />
        </label>
        <label className="block text-sm">Signing secret
          <input className="mt-1 min-h-11 w-full rounded-md border border-line bg-bg px-3" defaultValue={webhook.data?.secret} onChange={(event) => setSecret(event.target.value)} />
        </label>
        <div className="flex flex-wrap gap-2">
          <button className="min-h-11 rounded-md bg-accent px-3 text-accent-ink" onClick={() => void api.saveWebhook({ url: url || webhook.data?.url || "", secret: secret || webhook.data?.secret || "", enabled: true }).then(() => setMessage("Webhook saved."))}>Save webhook</button>
          <button className="min-h-11 rounded-md border border-line px-3" onClick={() => void api.testWebhook().then((result) => setMessage(`Test ${result.status}${result.last_error ? `: ${result.last_error}` : ""}`)).catch((error: Error) => setMessage(error.message))}>Send test event</button>
          <button className="min-h-11 rounded-md border border-line px-3" onClick={toggle}>Theme: {theme}</button>
        </div>
        {message ? <p className="text-sm">{message}</p> : null}
        <button className="min-h-11 rounded-md border border-danger px-3 text-danger" onClick={() => setConfirm(true)}>Reset data</button>
      </section>
      {session.data?.auth_required ? (
        <section className="mt-8 max-w-xl space-y-2 border-t border-line pt-4">
          <h2 className="text-lg">Your account</h2>
          <p className="text-sm text-muted">Signed in as {session.data.email}. Deleting your account permanently erases all of your data.</p>
          <button className="min-h-11 rounded-md border border-danger px-3 text-danger" onClick={() => setDeleting(true)}>Delete my account</button>
        </section>
      ) : null}
      <Modal open={deleting} onOpenChange={setDeleting} title="Delete your account">
        <p className="text-sm">Enter your password to permanently delete your account and everything you imported. This cannot be undone.</p>
        <label className="mt-2 block text-sm">Password
          <input className="mt-1 min-h-11 w-full rounded-md border border-line bg-bg px-3" type="password" autoComplete="current-password" value={deletePassword} onChange={(event) => setDeletePassword(event.target.value)} />
        </label>
        {deleteError ? <p role="alert" className="mt-2 text-sm text-danger">{deleteError}</p> : null}
        <button className="mt-3 min-h-11 rounded-md bg-danger px-3 text-bg" disabled={!deletePassword} onClick={() => void deleteAccount()}>Delete everything</button>
      </Modal>
      <Modal open={confirm} onOpenChange={setConfirm} title="Reset the desk">
        <p className="text-sm">Type RESET to erase imports, the ledger, and exceptions.</p>
        <input className="mt-2 min-h-11 w-full rounded-md border border-line bg-bg px-3" value={typed} onChange={(event) => setTyped(event.target.value)} />
        <button className="mt-3 min-h-11 rounded-md bg-danger px-3 text-bg" disabled={typed !== "RESET"} onClick={() => void api.reset().then(() => { setConfirm(false); void client.invalidateQueries(); })}>Erase</button>
      </Modal>
    </AppShell>
  );
}
