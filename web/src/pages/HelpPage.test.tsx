import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { HelpPage } from "./HelpPage";

vi.mock("@/components/shell/AppShell", () => ({ AppShell: ({ children }: { children: ReactNode }) => <div>{children}</div> }));

describe("HelpPage", () => {
  it("lists questions by topic and filters them", async () => {
    const user = userEvent.setup();
    render(<MemoryRouter><HelpPage /></MemoryRouter>);
    expect(screen.getByRole("heading", { name: "Getting started" })).toBeInTheDocument();
    expect(screen.getByText("What is an exception?")).toBeInTheDocument();
    await user.type(screen.getByRole("searchbox"), "password");
    expect(screen.getByText("I forgot my password.")).toBeInTheDocument();
    expect(screen.queryByText("What is an exception?")).toBeNull();
  });
  it("says so when nothing matches", async () => {
    const user = userEvent.setup();
    render(<MemoryRouter><HelpPage /></MemoryRouter>);
    await user.type(screen.getByRole("searchbox"), "zzzzqq");
    expect(screen.getByRole("status")).toHaveTextContent("No answers found");
  });
});
