import type { AssetHolding } from "@/api/client";

/**
 * Cards shown on an empty dashboard so the page has its shape before anything is imported.
 * They are placeholders, not data: zero balance, no estimate, and the + opens the import drawer.
 */
export const STARTER_ASSETS: ReadonlyArray<Pick<AssetHolding, "asset" | "name">> = [
  { asset: "BTC", name: "Bitcoin" },
  { asset: "ETH", name: "Ethereum" },
  { asset: "SOL", name: "Solana" },
  { asset: "USDT", name: "Tether" },
];

export function starterHoldings(): AssetHolding[] {
  return STARTER_ASSETS.map((item) => ({
    ...item,
    balance: "0",
    open_exceptions: 0,
    estimated_tax_inr: "0",
    net_gain_inr: "0",
  }));
}
