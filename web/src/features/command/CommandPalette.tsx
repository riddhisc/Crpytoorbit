import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useUi } from "@/stores/ui";
import { loadSampleData } from "@/lib/sample";
import { refreshDesk } from "@/lib/queries";
import { Modal } from "@/components/ui/Panel";

type Action = { id: string; label: string; to?: string };

const ACTIONS: Action[] = [
  { id: "dashboard", label: "Go to Dashboard", to: "/" },
  { id: "reconcile", label: "Go to Reconcile", to: "/exceptions" },
  { id: "ledger", label: "Go to Ledger", to: "/ledger" },
  { id: "tax", label: "Go to Tax", to: "/tax" },
  { id: "connections", label: "Go to Connections", to: "/connections" },
  { id: "import", label: "Import records" },
  { id: "high", label: "Show high severity exceptions", to: "/exceptions?severity=high&status=open" },
  { id: "export", label: "Export exceptions CSV", to: "/api/v1/export/exceptions.csv" },
  { id: "sample", label: "Load sample data" },
];

export function CommandPalette() {
  const open = useUi((state) => state.palette);
  const setOpen = useUi((state) => state.setPalette);
  const openImport = useUi((state) => state.openImport);
  const toast = useUi((state) => state.pushToast);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const client = useQueryClient();
  const filtered = useMemo(() => ACTIONS.filter((action) => action.label.toLowerCase().includes(query.toLowerCase())), [query]);

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  async function run(action: Action) {
    setOpen(false);
    if (action.id === "export" && action.to) {
      window.location.href = action.to;
    } else if (action.id === "import") {
      openImport();
    } else if (action.id === "sample") {
      if (await loadSampleData()) {
        await refreshDesk(client);
        toast("Sample data loaded. Review the exceptions.");
        navigate("/exceptions");
      }
    } else if (action.to) {
      navigate(action.to);
    }
  }

  return (
    <Modal open={open} onOpenChange={setOpen} title="Quick actions" description="Type to filter, then pick an action.">
      <input aria-label="Command" placeholder="Type a command" value={query} onChange={(event) => setQuery(event.target.value)} />
      <ul className="palette-list">
        {filtered.map((action) => (
          <li key={action.id}>
            <button type="button" onClick={() => void run(action)}>
              {action.label}
            </button>
          </li>
        ))}
      </ul>
      {filtered.length === 0 ? <p className="cap">No matching action. Try &quot;tax&quot; or &quot;import&quot;.</p> : null}
    </Modal>
  );
}
