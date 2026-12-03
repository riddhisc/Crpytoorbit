import type { ReactNode } from "react";
import { LogoMark } from "@/components/ui/icons";

type Tile = { tone: "lilac" | "sun" | "ink" | "sky" | "rose" | "mist"; text?: string; logo?: boolean };

// Three columns of three tiles. The columns drift up and down on load and then settle.
const COLUMNS: Tile[][] = [
  [{ tone: "mist" }, { tone: "sun", text: "Know what you owe" }, { tone: "sky" }],
  [{ tone: "lilac", text: "Every transfer, matched" }, { tone: "ink", logo: true }, { tone: "rose" }],
  [{ tone: "sky" }, { tone: "mist" }, { tone: "lilac", text: "Your records stay yours" }],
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
                {tile.logo ? <LogoMark /> : null}
                {tile.text ? (
                  <>
                    <span className="tile-plus">+</span>
                    <p>{tile.text}</p>
                  </>
                ) : null}
              </div>
            ))}
          </div>
        ))}
      </aside>
      <section className="auth-panel">{children}</section>
    </main>
  );
}
