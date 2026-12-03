function toNumber(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const amount = typeof value === "number" ? value : Number(value);
  return Number.isNaN(amount) ? null : amount;
}

/** Rupees with paise, for ledger rows and prices. */
export function formatInr(value: string | number | null | undefined): string {
  const amount = toNumber(value);
  if (amount === null) return "—";
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(amount);
}

/** Whole rupees, for cards and totals. Negative amounts keep their minus sign. */
export function formatInrWhole(value: string | number | null | undefined): string {
  const amount = toNumber(value);
  if (amount === null) return "—";
  const text = "₹" + Math.round(Math.abs(amount)).toLocaleString("en-IN");
  return amount < 0 && Math.round(Math.abs(amount)) > 0 ? "-" + text : text;
}

/** A signed rupee amount for gains and losses: "+₹1,200" or "-₹300". */
export function formatSignedInr(value: string | number | null | undefined): string {
  const amount = toNumber(value);
  if (amount === null) return "—";
  const whole = formatInrWhole(Math.abs(amount));
  if (Math.round(Math.abs(amount)) === 0) return whole;
  return (amount < 0 ? "-" : "+") + whole;
}

export function formatQty(value: string | number | null | undefined, maxDigits = 8): string {
  const amount = toNumber(value);
  if (amount === null) return "—";
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: maxDigits }).format(amount);
}

/** One decimal place with a percent sign, for the match rate. */
export function formatPct(value: string | number | null | undefined, digits = 1): string {
  const amount = toNumber(value);
  if (amount === null) return "—";
  return `${amount.toFixed(digits)}%`;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(date);
}

export function formatLocal(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
}

export function formatUtc(iso: string | null | undefined): string {
  if (!iso) return "";
  return (
    new Intl.DateTimeFormat("en-GB", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "UTC",
    }).format(new Date(iso)) + " UTC"
  );
}

export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

export function titleCase(text: string): string {
  return text.length ? text[0].toUpperCase() + text.slice(1).toLowerCase() : text;
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
