import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { TaxGuidePage } from "./TaxGuidePage";

vi.mock("@/components/shell/AppShell", () => ({ AppShell: ({ children }: { children: ReactNode }) => <div>{children}</div> }));

function renderPage(url = "/tax-guide") {
  render(
    <MemoryRouter initialEntries={[url]}>
      <TaxGuidePage />
    </MemoryRouter>,
  );
}

describe("TaxGuidePage", () => {
  it("opens on India with its rates, TDS and sources", () => {
    renderPage();
    expect(screen.getByRole("heading", { name: "India" })).toBeInTheDocument();
    expect(screen.getByText(/30% flat/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /TDS, withholding/ })).toBeInTheDocument();
    expect(screen.getByText(/Section 194S/)).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Income Tax Department/ })[0]).toHaveAttribute("target", "_blank");
  });

  it("lets you pick any country, and says so plainly when it has no guide yet", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.type(screen.getByRole("searchbox"), "Iceland");
    await user.click(screen.getByRole("button", { name: /Iceland/ }));
    expect(screen.getByRole("heading", { name: "Iceland" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("have not checked");
    expect(screen.queryByText(/30% flat/)).toBeNull();
  });

  it("shows another country's guide", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.type(screen.getByRole("searchbox"), "Indonesia");
    await user.click(screen.getByRole("button", { name: /Indonesia/ }));
    expect(screen.getByText(/0\.21% of transaction value/)).toBeInTheDocument();
  });

  it("opens the country named in the address", () => {
    renderPage("/tax-guide?c=ZA");
    expect(screen.getByRole("heading", { name: "South Africa" })).toBeInTheDocument();
  });

  it("says when no country matches the search", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.type(screen.getByRole("searchbox"), "zzzzqq");
    expect(screen.getByText(/No country matches/)).toBeInTheDocument();
  });
});
