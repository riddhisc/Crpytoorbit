const BURST = (() => {
  const dots: { cx: number; cy: number; r: number }[] = [];
  for (const radius of [20, 32, 44]) {
    const count = radius < 30 ? 12 : 16;
    for (let index = 0; index < count; index += 1) {
      const angle = (index * 2 * Math.PI) / count;
      dots.push({
        cx: Number((50 + radius * Math.cos(angle)).toFixed(1)),
        cy: Number((50 + radius * Math.sin(angle)).toFixed(1)),
        r: radius < 30 ? 2.4 : 1.6,
      });
    }
  }
  return dots;
})();

type ArtKey = "rings" | "trio" | "discs" | "mesh" | "burst" | "cross" | "orbit";

const ART_FOR_SYMBOL: Record<string, ArtKey> = {
  BTC: "rings",
  ETH: "trio",
  SOL: "discs",
  ADA: "mesh",
  DOGE: "burst",
  XRP: "cross",
};

export function artKeyFor(symbol: string): ArtKey {
  return ART_FOR_SYMBOL[symbol.toUpperCase()] ?? "orbit";
}

function Art({ kind }: { kind: ArtKey }) {
  switch (kind) {
    case "rings":
      return (
        <>
          <circle cx="50" cy="50" r="48" />
          <circle cx="50" cy="50" r="33" />
          <circle cx="50" cy="50" r="19" />
          <circle cx="50" cy="50" r="4" fill="currentColor" />
        </>
      );
    case "trio":
      return (
        <>
          <circle cx="50" cy="28" r="26" />
          <circle cx="30" cy="66" r="26" />
          <circle cx="70" cy="66" r="26" />
        </>
      );
    case "discs":
      return (
        <>
          {[18, 32, 46, 60, 74].map((y) => (
            <ellipse key={y} cx="50" cy={y} rx="38" ry="7" />
          ))}
        </>
      );
    case "mesh":
      return <path d="M8 22l36-8 38 6-6 36-30 20-34-12z M44 14l-6 34 38 8M38 48L14 70M38 48l24 30" />;
    case "burst":
      return (
        <>
          <circle cx="50" cy="50" r="8" />
          {BURST.map((dot, index) => (
            <circle key={index} cx={dot.cx} cy={dot.cy} r={dot.r} fill="currentColor" stroke="none" />
          ))}
        </>
      );
    case "cross":
      return <path d="M4 20h92v60H4z M4 20l92 60M4 80L96 20M4 50l46-30 46 30-46 30z" />;
    default:
      return (
        <>
          <circle cx="50" cy="50" r="14" />
          <ellipse cx="50" cy="50" rx="44" ry="18" transform="rotate(-25 50 50)" />
        </>
      );
  }
}

/** Line-art illustration for an asset. Decorative, so it is hidden from screen readers. */
export function AssetIcon({ symbol }: { symbol: string }) {
  return (
    <svg className="art" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true" focusable="false">
      <Art kind={artKeyFor(symbol)} />
    </svg>
  );
}
