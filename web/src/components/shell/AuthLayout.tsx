import { useEffect, useState, type ReactNode } from "react";
import { LogoMark } from "@/components/ui/icons";

/** Counts up to `target` once, then stays. With reduced motion it shows the final value at once. */
function useCountUp(target: number, durationMs = 1600, delayMs = 700): number {
  const reduced = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const [value, setValue] = useState(reduced ? target : 0);
  useEffect(() => {
    if (reduced) return;
    let frame = 0;
    const timer = window.setTimeout(() => {
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / durationMs);
        setValue(Math.round(target * (1 - Math.pow(1 - t, 3))));
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, delayMs);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [target, durationMs, delayMs, reduced]);
  return value;
}

function MatchRing() {
  const pct = useCountUp(98);
  return (
    <>
      <svg className="art-ring" viewBox="0 0 80 80" aria-hidden="true">
        <circle cx="40" cy="40" r="32" className="ring-track" />
        <circle cx="40" cy="40" r="32" className="ring-fill" pathLength="100" />
      </svg>
      <div className="tile-big">{pct}%</div>
      <p className="tile-label">match rate</p>
    </>
  );
}

function TaxCounter() {
  const tax = useCountUp(45000);
  return (
    <>
      <p className="tile-label">Know what you owe</p>
      <div className="tile-big">₹{tax.toLocaleString("en-IN")}</div>
      <p className="tile-sub">estimated tax, FY 2025-26</p>
    </>
  );
}

function AssetChips() {
  return (
    <div className="art-chips">
      {["BTC", "ETH", "SOL", "USDT"].map((symbol, index) => (
        <span key={symbol} style={{ ["--d" as string]: `${0.9 + index * 0.15}s` }}>
          {symbol}
        </span>
      ))}
    </div>
  );
}

function TransferLink() {
  return (
    <>
      <svg className="art-link" viewBox="0 0 120 40" aria-hidden="true">
        <path d="M14 20 C 44 4, 76 36, 106 20" className="link-line" />
        <circle cx="14" cy="20" r="7" className="node" />
        <circle cx="106" cy="20" r="7" className="node node-b" />
      </svg>
      <p className="tile-label">Every transfer, matched</p>
    </>
  );
}

function Sparkline() {
  return (
    <>
      <svg className="art-spark" viewBox="0 0 120 50" aria-hidden="true">
        <path d="M2 42 C 20 40, 30 34, 48 30 S 80 22, 96 14 S 112 8, 118 6" pathLength="1" className="spark-line" />
        <circle cx="118" cy="6" r="3.5" className="spark-dot" />
      </svg>
      <p className="tile-label">trend by import</p>
    </>
  );
}

function Bars() {
  const heights = [38, 56, 44, 72, 88];
  return (
    <div className="art-bars" aria-hidden="true">
      {heights.map((height, index) => (
        <span key={index} style={{ height: `${height}%`, ["--d" as string]: `${0.8 + index * 0.12}s` }} />
      ))}
    </div>
  );
}

function ExceptionsCleared() {
  const left = useCountUp(5, 1400, 900);
  return (
    <>
      <div className="tile-big">{5 - left}</div>
      <p className="tile-label">open exceptions</p>
    </>
  );
}

function Private() {
  return (
    <>
      <svg className="art-lock" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
        <rect x="8" y="17" width="24" height="17" rx="5" />
        <path d="M13 17v-4a7 7 0 0 1 14 0v4" />
      </svg>
      <p className="tile-label">Your records stay yours</p>
    </>
  );
}

const COLUMNS: { tone: string; node: ReactNode }[][] = [
  [
    { tone: "mist", node: <MatchRing /> },
    { tone: "sun", node: <TaxCounter /> },
    { tone: "sky", node: <AssetChips /> },
  ],
  [
    { tone: "lilac", node: <TransferLink /> },
    { tone: "ink", node: <LogoMark /> },
    { tone: "rose", node: <Sparkline /> },
  ],
  [
    { tone: "sky", node: <Bars /> },
    { tone: "mist", node: <ExceptionsCleared /> },
    { tone: "lilac", node: <Private /> },
  ],
];

/** Split sign-in layout: animated tiles on the left (decorative), the form on the right. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="auth-page">
      <aside className="auth-art" aria-hidden="true">
        {COLUMNS.map((column, index) => (
          <div className="auth-col" key={index} style={{ ["--i" as string]: index }}>
            {column.map((tile, row) => (
              <div className={`auth-tile tone-${tile.tone}`} key={row}>
                {tile.node}
              </div>
            ))}
          </div>
        ))}
        <p className="art-caption">Sample view</p>
      </aside>
      <section className="auth-panel">{children}</section>
    </main>
  );
}
