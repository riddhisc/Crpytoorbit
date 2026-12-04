export const TYPE_LABELS: Record<string, string> = {
  UNMATCHED_WITHDRAWAL: "Unmatched withdrawal",
  UNMATCHED_DEPOSIT: "Unmatched deposit",
  DUPLICATE_TRADE: "Duplicate trade",
  NEGATIVE_BALANCE: "Negative balance",
  PRICE_DEVIATION: "Price deviation",
  MISSING_FEE: "Missing fee",
  LARGE_TRANSFER_UNEXPLAINED: "Large transfer",
};

export function typeLabel(type: string): string {
  return TYPE_LABELS[type] ?? type.toLowerCase().replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
}

export const SEVERITY_LABELS: Record<string, string> = { high: "High", medium: "Medium", low: "Low" };

export function severityLabel(severity: string): string {
  return SEVERITY_LABELS[severity] ?? severity;
}

const CONNECTOR_LABELS: Record<string, string> = { wazirx: "WazirX", binance: "Binance", wallet: "Wallet" };

export function connectorLabel(key: string | null): string {
  if (!key) return "Unknown";
  return CONNECTOR_LABELS[key] ?? key.replace(/^./, (c) => c.toUpperCase());
}
