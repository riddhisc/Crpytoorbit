import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Sparkline, sparkPoints } from "./Sparkline";

describe("Sparkline", () => {
  it("needs two values", () => {
    expect(sparkPoints([90])).toEqual([]);
    render(<Sparkline values={[90]} label="trend" />);
    expect(screen.getByText(/Import more files/)).toBeInTheDocument();
  });
  it("maps highest value to the top and spans the width", () => {
    const pts = sparkPoints([80, 100], 300, 60);
    expect(pts[0].x).toBe(0);
    expect(pts[1]).toEqual({ x: 300, y: 0 });
  });
});
