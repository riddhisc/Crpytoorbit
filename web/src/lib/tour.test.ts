import { describe, expect, it } from "vitest";
import { TOUR_STEPS, placeCard } from "./tour";

const view = { width: 1000, height: 700 };
const card = { width: 360, height: 200 };

describe("placeCard", () => {
  it("centres a card with no target", () => {
    expect(placeCard(null, view, card)).toEqual({ top: 250, left: 320 });
  });
  it("sits under the target and is centred on it", () => {
    expect(placeCard({ top: 100, left: 400, width: 100, height: 40 }, view, card)).toEqual({ top: 156, left: 270 });
  });
  it("stays inside the window at the right edge", () => {
    expect(placeCard({ top: 100, left: 950, width: 40, height: 40 }, view, card).left).toBe(1000 - 360 - 12);
  });
  it("goes above the target when there is no room below", () => {
    expect(placeCard({ top: 600, left: 400, width: 100, height: 40 }, view, card).top).toBe(600 - 16 - 200);
  });
});

describe("TOUR_STEPS", () => {
  it("has unique ids and starts and ends without a target", () => {
    expect(new Set(TOUR_STEPS.map((s) => s.id)).size).toBe(TOUR_STEPS.length);
    expect(TOUR_STEPS[0].target).toBeUndefined();
    expect(TOUR_STEPS[TOUR_STEPS.length - 1].target).toBeUndefined();
  });
});
