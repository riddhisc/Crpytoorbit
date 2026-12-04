import { describe, expect, it } from "vitest";
import { squareCrop } from "./avatar";

describe("squareCrop", () => {
  it("centres a wide picture", () => expect(squareCrop(400, 200)).toEqual({ x: 100, y: 0, size: 200 }));
  it("centres a tall picture", () => expect(squareCrop(200, 500)).toEqual({ x: 0, y: 150, size: 200 }));
  it("keeps a square picture whole", () => expect(squareCrop(64, 64)).toEqual({ x: 0, y: 0, size: 64 }));
});
