import type { ReactNode } from "react";
import { useUi } from "@/stores/ui";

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
    <button type="button" aria-pressed={on} onClick={toggle}>
      {on ? "Show amounts" : "Hide amounts"}
    </button>
  );
}
