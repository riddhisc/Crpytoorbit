import type { ReactNode } from "react";
import { useUi } from "@/stores/ui";

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd>{children}</kbd>;
}

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const toast = useUi((state) => state.pushToast);
  return (
    <button
      type="button"
      className="btn ghost"
      onClick={() => {
        navigator.clipboard
          .writeText(text)
          .then(() => toast("Copied to the clipboard."))
          .catch(() => toast("Could not copy. Select the text and copy it by hand."));
      }}
    >
      {label}
    </button>
  );
}

export function Field({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`field ${className}`.trim()}>
      <span>{label}</span>
      {children}
    </label>
  );
}
