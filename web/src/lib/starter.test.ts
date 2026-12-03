import { describe, expect, it } from "vitest";
import { starterHoldings } from "./starter";

describe("starterHoldings", () => {
  it("are all zero so they can never be mistaken for real figures", () => {
    const items = starterHoldings();
    expect(items.map((item) => item.asset)).toEqual(["BTC", "ETH", "SOL", "USDT"]);
    for (const item of items) {
      expect(Number(item.balance)).toBe(0);
      expect(Number(item.estimated_tax_inr)).toBe(0);
      expect(item.open_exceptions).toBe(0);
    }
  });
});
