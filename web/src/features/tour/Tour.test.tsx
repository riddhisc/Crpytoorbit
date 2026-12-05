import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Tour } from "./Tour";
import { useUi } from "@/stores/ui";

const { finishOnboarding, sessionData } = vi.hoisted(() => ({
  finishOnboarding: vi.fn(),
  sessionData: { current: { email: "a@example.com", auth_required: true, onboarded: false } as Record<string, unknown> },
}));
vi.mock("@/api/client", () => ({ api: { finishOnboarding } }));
// A real query over the same cache key as the app, so the tour's own cache update is seen by the test too.
vi.mock("@/lib/session", async () => {
  const { useQuery } = await import("@tanstack/react-query");
  return {
    useSession: () =>
      useQuery({
        queryKey: ["session"],
        queryFn: async () => sessionData.current,
        initialData: sessionData.current,
        staleTime: Infinity,
      }),
  };
});

function renderTour() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <button data-tour="import">Import records</button>
      <Tour />
    </QueryClientProvider>,
  );
}

describe("Tour", () => {
  beforeEach(() => {
    finishOnboarding.mockReset();
    finishOnboarding.mockResolvedValue({ email: "a@example.com", auth_required: true, onboarded: true });
    sessionData.current = { email: "a@example.com", auth_required: true, onboarded: false };
    useUi.setState({ tourOpen: false });
  });

  it("opens by itself for a new account and walks through to Finish", async () => {
    const user = userEvent.setup();
    renderTour();
    expect(screen.getByRole("dialog")).toHaveTextContent("Welcome to Orbit Ledger");
    await user.click(screen.getByRole("button", { name: "Start the tour" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Import your records");
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Welcome");
    for (let i = 0; i < 6; i += 1) await user.click(screen.getByRole("button", { name: /Continue|Start the tour/ }));
    expect(screen.getByRole("dialog")).toHaveTextContent("all set");
    await user.click(screen.getByRole("button", { name: "Finish" }));
    await waitFor(() => expect(finishOnboarding).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("can be skipped, and is remembered", async () => {
    const user = userEvent.setup();
    renderTour();
    await user.click(screen.getByRole("button", { name: "Skip" }));
    await waitFor(() => expect(finishOnboarding).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("stays away for someone who already did it", () => {
    sessionData.current = { email: "a@example.com", auth_required: true, onboarded: true };
    renderTour();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens on request without telling the server again", async () => {
    sessionData.current = { email: "a@example.com", auth_required: true, onboarded: true };
    const user = userEvent.setup();
    renderTour();
    useUi.setState({ tourOpen: true });
    await user.click(await screen.findByRole("button", { name: "Skip" }));
    expect(finishOnboarding).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
