import type { ReactNode } from "react";
import { useUi } from "@/stores/ui";
import { EyeIcon } from "@/components/ui/icons";

/** Wrap any money amount or quantity. It blurs when "Hide amounts" is on. */
export function PrivacyBlur({ children }: { children: ReactNode }) {
  const on = useUi((state) => state.privacy);
  return (
    <span className="m" data-blur={on ? "true" : "false"}>
      {children}
    </span>
  );
}

export function PrivacyToggle() {
  const on = useUi((state) => state.privacy);
  const toggle = useUi((state) => state.togglePrivacy);
  return (
    <button
      type="button"
      className="icon-btn"
      data-tour="privacy"
      aria-pressed={on}
      aria-label={on ? "Show amounts" : "Hide amounts"}
      title={on ? "Show amounts" : "Hide amounts"}
      onClick={toggle}
    >
      <EyeIcon off={on} />
    </button>
  );
}
