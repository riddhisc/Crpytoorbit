import { describe, expect, it } from "vitest";
import { DEFAULT_FILTERS, buildExceptionQuery } from "./query";

describe("buildExceptionQuery", () => {
  it("defaults to open exceptions", () => {
    expect(buildExceptionQuery(DEFAULT_FILTERS)).toBe("status=open&page_size=50");
  });
  it("omits 'all' and includes filters and page", () => {
    const q = new URLSearchParams(buildExceptionQuery({ q: " btc ", status: "all", severity: "high", asset: "BTC", type: "MISSING_FEE" }, 2));
    expect(q.get("status")).toBeNull();
    expect(q.get("severity")).toBe("high");
    expect(q.get("asset")).toBe("BTC");
    expect(q.get("type")).toBe("MISSING_FEE");
    expect(q.get("q")).toBe("btc");
    expect(q.get("page")).toBe("2");
  });
});
