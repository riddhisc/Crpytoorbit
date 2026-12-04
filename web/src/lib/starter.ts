import type { AssetHolding } from "@/api/client";

/**
 * Cards shown on an empty dashboard so the page has its shape before anything is imported.
 * The list is the real, widely traded assets the importers already know by name (the same names the
 * backend uses in app/services/assets.py). They are placeholders, not data: zero balance, no estimate, and the + opens the import drawer.
 */
export const STARTER_ASSETS: ReadonlyArray<Pick<AssetHolding, "asset" | "name">> = [
  { asset: "BTC", name: "Bitcoin" },
  { asset: "ETH", name: "Ethereum" },
  { asset: "USDT", name: "Tether" },
  { asset: "SOL", name: "Solana" },
  { asset: "XRP", name: "XRP" },
  { asset: "BNB", name: "BNB" },
  { asset: "DOGE", name: "Dogecoin" },
  { asset: "ADA", name: "Cardano" },
  { asset: "USDC", name: "USD Coin" },
  { asset: "MATIC", name: "Polygon" },
  { asset: "TRX", name: "TRON" },
  { asset: "DOT", name: "Polkadot" },
  { asset: "LTC", name: "Litecoin" },
  { asset: "SHIB", name: "Shiba Inu" },
];

/** How many starter cards show before "Show more assets". */
export const STARTER_VISIBLE = 6;

export function starterHoldings(): AssetHolding[] {
  return STARTER_ASSETS.map((item) => ({
    ...item,
    balance: "0",
    open_exceptions: 0,
    estimated_tax_inr: "0",
    net_gain_inr: "0",
  }));
}
