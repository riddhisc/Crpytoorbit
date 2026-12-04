import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api, type SessionUser } from "@/api/client";
import { TOUR_STEPS, placeCard, type Box } from "@/lib/tour";
import { useSession } from "@/lib/session";
import { useUi } from "@/stores/ui";

const PAD = 8;

function findTarget(name: string | undefined): HTMLElement | null {
  if (!name) return null;
  const element = document.querySelector<HTMLElement>(`[data-tour="${name}"]`);
  if (!element) return null;
  const rect = element.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0 ? element : null; // hidden (for example the menu on a phone)
}

/**
 * The first-time guide. It opens by itself the first time an account signs in, covers the page so
 * nothing else can be used, and ends with Finish or Skip. Either way it is remembered on the account.
 */
export function Tour() {
  const session = useSession();
  const client = useQueryClient();
  const requested = useUi((s) => s.tourOpen);
  const setRequested = useUi((s) => s.setTourOpen);
  const [index, setIndex] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const [cardSize, setCardSize] = useState({ width: 380, height: 220 });
  const card = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);

  const firstTime = session.data?.auth_required === true && session.data.onboarded === false;
  const open = firstTime || requested;
  const step = TOUR_STEPS[index];
  const last = index === TOUR_STEPS.length - 1;

  const measure = useCallback(() => {
    const element = findTarget(step.target);
    if (!element) {
      setBox(null);
      return;
    }
    const rect = element.getBoundingClientRect();
    setBox({ top: rect.top - PAD, left: rect.left - PAD, width: rect.width + PAD * 2, height: rect.height + PAD * 2 });
  }, [step.target]);

  useLayoutEffect(() => {
    if (!open) return;
    findTarget(step.target)?.scrollIntoView?.({ block: "center", behavior: "auto" });
    measure();
    if (card.current) setCardSize({ width: card.current.offsetWidth, height: card.current.offsetHeight });
  }, [open, step, measure]);

  useEffect(() => {
    if (!open) return;
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [open, measure]);

  useEffect(() => {
    if (open) next.current?.focus();
  }, [open, index]);

  const close = useCallback(async () => {
    setRequested(false);
    setIndex(0);
    if (firstTime) {
      // Hide it at once; the server confirms in the background, and a failure just means it shows next time.
      client.setQueryData<SessionUser | undefined>(["session"], (old) => (old ? { ...old, onboarded: true } : old));
      try {
        client.setQueryData(["session"], await api.finishOnboarding());
      } catch {
        /* Shown again on the next visit. */
      }
    }
  }, [client, firstTime, setRequested]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") void close();
      if (event.key === "Tab") {
        // Keep keyboard focus inside the tour: the page behind it is not available yet.
        const buttons = card.current?.querySelectorAll<HTMLElement>("button");
        if (!buttons?.length) return;
        const first = buttons[0];
        const lastButton = buttons[buttons.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          lastButton.focus();
        } else if (!event.shiftKey && document.activeElement === lastButton) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);

  if (!open) return null;

  const place = placeCard(box, { width: window.innerWidth, height: window.innerHeight }, cardSize);
  return (
    <div className="tour" data-testid="tour">
      {box ? <div className="tour-spot" style={box} aria-hidden="true" /> : <div className="tour-dim" aria-hidden="true" />}
      <div
        ref={card}
        className="tour-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        aria-describedby="tour-body"
        style={place}
      >
        <p className="tour-count">
          Step {index + 1} of {TOUR_STEPS.length}
        </p>
        <h2 id="tour-title">{step.title}</h2>
        <p id="tour-body">{step.body}</p>
        <div className="tour-dots" aria-hidden="true">
          {TOUR_STEPS.map((item, position) => (
            <span key={item.id} className={position === index ? "on" : ""} />
          ))}
        </div>
        <div className="tour-actions">
          {last ? null : (
            <button type="button" className="btn ghost" onClick={() => void close()}>
              Skip
            </button>
          )}
          {index > 0 ? (
            <button type="button" className="btn ghost" onClick={() => setIndex(index - 1)}>
              Back
            </button>
          ) : null}
          <button ref={next} type="button" className="btn" onClick={() => (last ? void close() : setIndex(index + 1))}>
            {last ? "Finish" : index === 0 ? "Start the tour" : "Continue"}
          </button>
        </div>
      </div>
    </div>
  );
}
