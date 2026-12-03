import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FilterBar } from "./FilterBar";
import { DEFAULT_FILTERS } from "./query";

describe("FilterBar", () => {
  it("reports changes as patches and shows counts", async () => {
    const onChange = vi.fn();
    render(<FilterBar filters={DEFAULT_FILTERS} assets={["BTC", "ETH"]} counts={{ open: 4 }} onChange={onChange} />);
    expect(screen.getByRole("option", { name: "Open (4)" })).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText("Severity"), "high");
    expect(onChange).toHaveBeenCalledWith({ severity: "high" });
    await userEvent.selectOptions(screen.getByLabelText("Asset"), "ETH");
    expect(onChange).toHaveBeenCalledWith({ asset: "ETH" });
  });
});
