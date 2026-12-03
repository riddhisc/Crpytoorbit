import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { api } from "@/api/client";
import { AppShell } from "@/components/shell/AppShell";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field } from "@/components/ui/Misc";
import { Modal } from "@/components/ui/Panel";
import { errorText } from "@/lib/errors";
import { useSession } from "@/lib/session";
import { useUi } from "@/stores/ui";

export function SettingsPage() {
  const summary = useQuery({ queryKey: ["summary"], queryFn: ({ signal }) => api.summary(signal) });
  const client = useQueryClient();
  const navigate = useNavigate();
  const session = useSession();
  const toast = useUi((s) => s.pushToast);
  const [resetOpen, setResetOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState("");
  const [deleteError, setDeleteError] = useState("");

  async function deleteAccount() {
    setDeleteError("");
    try {
      await api.deleteAccount(password);
      client.clear();
      navigate("/login", { replace: true });
    } catch (caught) {
      setDeleteError(errorText(caught, "Could not delete the account."));
    }
  }
  async function reset() {
    try {
      await api.reset();
      setResetOpen(false);
      setTyped("");
      await client.invalidateQueries();
      toast("Your data was erased.");
    } catch (caught) {
      toast(`Could not reset. ${errorText(caught)}`);
    }
  }
  return (
    <AppShell title="Settings" hero="title">
      <div className="grid">
        {session.data?.auth_required ? (
          <Card wide aria-labelledby="acc-h">
            <h2 id="acc-h" className="cap">Your account</h2>
            <p>Signed in as {session.data.email}.</p>
            <p className="muted">Deleting your account permanently erases all of your data.</p>
            <div className="cta-row"><Button variant="danger" onClick={() => setDeleting(true)}>Delete my account</Button></div>
          </Card>
        ) : null}
        <Card wide aria-labelledby="data-h">
          <h2 id="data-h" className="cap">Your data</h2>
          {summary.data?.demo_mode ? <p className="muted">Reset is enabled. It erases only your own imports, ledger and exceptions.</p> : <p className="muted">Reset erases your imports, ledger and exceptions.</p>}
          <div className="cta-row"><Button variant="danger" onClick={() => setResetOpen(true)}>Reset data</Button></div>
        </Card>
        <p className="muted">Webhook settings now live under Connections.</p>
      </div>
      <Modal open={deleting} onOpenChange={setDeleting} title="Delete your account">
        <p>Enter your password to permanently delete your account and everything you imported. This cannot be undone.</p>
        <Field label="Password"><input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        {deleteError ? <p role="alert" className="neg">{deleteError}</p> : null}
        <div className="cta-row"><Button variant="danger" disabled={!password} onClick={() => void deleteAccount()}>Delete everything</Button></div>
      </Modal>
      <Modal open={resetOpen} onOpenChange={setResetOpen} title="Reset the desk">
        <p>Type RESET to erase imports, the ledger and exceptions.</p>
        <Field label="Confirmation"><input value={typed} onChange={(e) => setTyped(e.target.value)} /></Field>
        <div className="cta-row"><Button variant="danger" disabled={typed !== "RESET"} onClick={() => void reset()}>Erase</Button></div>
      </Modal>
    </AppShell>
  );
}
