import { describe, expect, it } from "vitest";
import { activeSection, hotStep } from "./stepper";

describe("stepper", () => {
  it("highlights the screen's own step", () => {
    expect(hotStep("/connections", 3)).toBe("import");
    expect(hotStep("/exceptions", 0)).toBe("reconcile");
    expect(hotStep("/tax", 5)).toBe("report");
  });
  it("elsewhere highlights the next job", () => {
    expect(hotStep("/", 2)).toBe("reconcile");
    expect(hotStep("/", 0)).toBe("report");
  });
  it("maps paths to tabs", () => {
    expect(activeSection("/")).toBe("portfolio");
    expect(activeSection("/assets/BTC")).toBe("portfolio");
    expect(activeSection("/exceptions")).toBe("exceptions");
    expect(activeSection("/tax")).toBe("tax");
    expect(activeSection("/ledger")).toBeNull();
  });
});
