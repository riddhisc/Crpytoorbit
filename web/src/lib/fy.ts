/**
 * The financial year to show. The person's choice if the data has it, otherwise the latest year.
 * Labels look like "FY 2025-26", which sort correctly as plain strings.
 */
export function pickFy(selected: string | null, available: string[]): string | null {
  if (selected && available.includes(selected)) return selected;
  if (available.length === 0) return selected;
  return [...available].sort()[available.length - 1];
}
