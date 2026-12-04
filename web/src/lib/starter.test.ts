import { describe, expect, it } from "vitest";
import { STARTER_VISIBLE, starterHoldings } from "./starter";

describe("starterHoldings", () => {
  it("are all zero so they can never be mistaken for real figures", () => {
    const items = starterHoldings();
    expect(items.slice(0, 4).map((item) => item.asset)).toEqual(["BTC", "ETH", "USDT", "SOL"]);
    for (const item of items) {
      expect(Number(item.balance)).toBe(0);
      expect(Number(item.estimated_tax_inr)).toBe(0);
      expect(item.open_exceptions).toBe(0);
    }
  });

  it("lists each asset once, with a name, and shows only a few at first", () => {
    const items = starterHoldings();
    expect(new Set(items.map((item) => item.asset)).size).toBe(items.length);
    for (const item of items) expect(item.name.trim()).not.toBe("");
    expect(STARTER_VISIBLE).toBeLessThan(items.length);
  });
});
