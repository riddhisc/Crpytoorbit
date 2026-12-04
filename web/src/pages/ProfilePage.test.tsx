import type { ReactNode } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { ProfilePage } from "./ProfilePage";

const { updateProfile, changePassword, removeAvatar } = vi.hoisted(() => ({
  updateProfile: vi.fn(),
  changePassword: vi.fn(),
  removeAvatar: vi.fn(),
}));
vi.mock("@/api/client", () => ({ api: { updateProfile, changePassword, removeAvatar, uploadAvatar: vi.fn(), logout: vi.fn() } }));
vi.mock("@/components/shell/AppShell", () => ({
  AppShell: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
vi.mock("@/lib/session", () => ({
  useSession: () => ({
    data: { email: "asha@example.com", auth_required: true, display_name: "Asha", avatar_url: "/api/v1/account/avatar?v=1" },
  }),
}));

function renderPage() {
  const client = new QueryClient();
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter><ProfilePage /></MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("ProfilePage", () => {
  it("shows the profile and saves a new name", async () => {
    updateProfile.mockResolvedValue({ email: "asha@example.com", auth_required: true, display_name: "Asha Rao" });
    const user = userEvent.setup();
    renderPage();
    expect(screen.getByLabelText("Email")).toHaveValue("asha@example.com");
    const input = screen.getByLabelText("Display name");
    await user.clear(input);
    await user.type(input, "Asha Rao");
    await user.click(screen.getByRole("button", { name: "Save name" }));
    await waitFor(() => expect(updateProfile).toHaveBeenCalledWith("Asha Rao"));
  });

  it("changes the password and shows a server error", async () => {
    changePassword.mockRejectedValueOnce(new Error("Your current password is not correct."));
    const user = userEvent.setup();
    renderPage();
    await user.type(screen.getByLabelText("Current password"), "wrong wrong wrong");
    await user.type(screen.getByLabelText("New password"), "a brand new passphrase");
    await user.click(screen.getByRole("button", { name: "Change password" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("current password is not correct"));
    expect(changePassword).toHaveBeenCalledWith("wrong wrong wrong", "a brand new passphrase");
  });

  it("removes the picture", async () => {
    removeAvatar.mockResolvedValue({ email: "asha@example.com", auth_required: true, display_name: "Asha", avatar_url: null });
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole("button", { name: "Remove picture" }));
    await waitFor(() => expect(removeAvatar).toHaveBeenCalled());
  });
});
