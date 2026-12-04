import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Table } from "./Table";

const rows = [{ id: "1", name: "BTC" }, { id: "2", name: "ETH" }];
const columns = [{ key: "n", header: "Name", render: (r: { name: string }) => r.name }];

describe("Table", () => {
  it("renders headers and rows and activates rows with Enter", async () => {
    const onRow = vi.fn();
    render(<Table caption="Assets" rows={rows} columns={columns} onRow={onRow} />);
    expect(screen.getByRole("columnheader", { name: "Name" })).toBeInTheDocument();
    screen.getByText("ETH").closest("tr")!.focus();
    await userEvent.keyboard("{Enter}");
    expect(onRow).toHaveBeenCalledWith(rows[1]);
  });
  it("renders the empty state", () => {
    render(<Table caption="Assets" rows={[]} columns={columns} empty={<p>Nothing</p>} />);
    expect(screen.getByText("Nothing")).toBeInTheDocument();
  });
});
