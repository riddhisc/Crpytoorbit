import type { ElementType, HTMLAttributes, ReactNode } from "react";

type CardProps = HTMLAttributes<HTMLElement> & { as?: ElementType; wide?: boolean; span2?: boolean; auto?: boolean };

export function Card({ as: Tag = "article", wide, span2, auto, className = "", ...props }: CardProps) {
  const classes = ["card", wide ? "wide" : "", span2 ? "span2" : "", auto ? "auto" : "", className].filter(Boolean).join(" ");
  return <Tag className={classes} {...props} />;
}

export function Skeleton({ height = 120, className = "" }: { height?: number; className?: string }) {
  return <div className={`skeleton ${className}`} style={{ height }} aria-hidden="true" />;
}

/** Shown while a page's data loads. Announces itself once to screen readers. */
export function LoadingBlock({ label = "Loading…", height = 160 }: { label?: string; height?: number }) {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      <Skeleton height={height} />
    </div>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <h2>{title}</h2>
      <p>{body}</p>
      {action ? <div className="cta-row">{action}</div> : null}
    </div>
  );
}

/**
 * Says what went wrong and how to fix it. `message` is what failed; `hint` is what to try next.
 */
export function ErrorState({
  title = "Something went wrong",
  message,
  hint = "Check your connection and try again. If it keeps happening, copy the details and send them to support.",
  onRetry,
  onCopy,
}: {
  title?: string;
  message: string;
  hint?: string;
  onRetry?: () => void;
  onCopy?: () => void;
}) {
  return (
    <div role="alert" className="error-box">
      <strong>{title}</strong>
      <p>{message}</p>
      <p>{hint}</p>
      {onRetry || onCopy ? (
        <div className="cta-row">
          {onRetry ? (
            <button type="button" className="btn" onClick={onRetry}>
              Retry
            </button>
          ) : null}
          {onCopy ? (
            <button type="button" className="btn ghost" onClick={onCopy}>
              Copy details
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
