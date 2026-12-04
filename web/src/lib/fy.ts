/**
 * The financial year to show. The person's choice if the data has it, otherwise the latest year.
 * Labels look like "FY 2025-26", which sort correctly as plain strings.
 */
export function pickFy(selected: string | null, available: string[]): string | null {
  if (selected && available.includes(selected)) return selected;
  if (available.length === 0) return selected;
  return [...available].sort()[available.length - 1];
}

/** India's crypto tax (section 115BBH) starts with the year beginning 1 April 2022. */
export const FIRST_TAX_YEAR = 2022;

export function fyLabel(startYear: number): string {
  return `FY ${startYear}-${String((startYear + 1) % 100).padStart(2, "0")}`;
}

/** The financial year (April to March) that a date falls in, as its starting calendar year. */
export function fyStartYear(date: Date): number {
  return date.getMonth() >= 3 ? date.getFullYear() : date.getFullYear() - 1;
}

/**
 * Every year the person can pick: from FY 2022-23 (or an earlier year with data) up to the current
 * year (or a later year with data), whether or not that year has any sales yet.
 */
export function fyOptions(dataYears: string[], now: Date = new Date()): string[] {
  const starts = dataYears.map((label) => Number(label.slice(3, 7))).filter(Number.isFinite);
  const first = Math.min(FIRST_TAX_YEAR, ...starts);
  const last = Math.max(fyStartYear(now), ...starts);
  const labels: string[] = [];
  for (let year = first; year <= last; year += 1) labels.push(fyLabel(year));
  return labels;
}

/** The person's choice if it is one of the options, otherwise the latest year that has data, otherwise the current year. */
export function chooseFy(selected: string | null, dataYears: string[], options: string[]): string | null {
  if (selected && options.includes(selected)) return selected;
  return pickFy(null, dataYears) ?? options[options.length - 1] ?? null;
}
