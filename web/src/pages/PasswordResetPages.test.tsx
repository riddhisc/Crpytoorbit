import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { ForgotPasswordPage, ResetPasswordPage } from "./PasswordResetPages";

const { forgotPassword, resetPassword } = vi.hoisted(() => ({ forgotPassword: vi.fn(), resetPassword: vi.fn() }));
vi.mock("@/api/client", () => ({ api: { forgotPassword, resetPassword } }));

describe("password reset pages", () => {
  it("asks for a link and shows the same message either way", async () => {
    forgotPassword.mockResolvedValue({ message: "ok" });
    const user = userEvent.setup();
    render(<MemoryRouter><ForgotPasswordPage /></MemoryRouter>);
    await user.type(screen.getByLabelText("Email"), "a@example.com");
    await user.click(screen.getByRole("button", { name: "Send reset link" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("a reset link is on its way"));
    expect(forgotPassword).toHaveBeenCalledWith("a@example.com");
  });

  it("changes the password with the token from the link", async () => {
    resetPassword.mockResolvedValue("");
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/reset-password?token=abc1234567890"]}>
        <Routes>
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Routes>
      </MemoryRouter>,
    );
    await user.type(screen.getByLabelText("New password"), "a brand new passphrase");
    await user.click(screen.getByRole("button", { name: "Change password" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Your password has been changed"));
    expect(resetPassword).toHaveBeenCalledWith("abc1234567890", "a brand new passphrase");
  });

  it("explains a link with no token", () => {
    render(<MemoryRouter initialEntries={["/reset-password"]}><Routes><Route path="/reset-password" element={<ResetPasswordPage />} /></Routes></MemoryRouter>);
    expect(screen.getByRole("alert")).toHaveTextContent("incomplete");
  });
});
