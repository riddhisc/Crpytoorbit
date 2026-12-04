import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { AuthPage } from "./AuthPage";

const { login, register, meMock } = vi.hoisted(() => ({
  login: vi.fn(),
  register: vi.fn(),
  // Typed loosely: the default rejects, and one test resolves it with a signed-in user.
  meMock: vi.fn<() => Promise<unknown>>(() => Promise.reject(new Error("not signed in"))),
}));

vi.mock("@/api/client", () => ({
  api: {
    authConfig: () => Promise.resolve({ auth_required: true, allow_registration: true }),
    me: () => meMock(),
    login,
    register,
  },
}));

function renderPage(mode: "login" | "register") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/login"]}>
        <Routes>
          <Route path="/login" element={<AuthPage mode={mode} />} />
          <Route path="/" element={<p>Desk home</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("AuthPage", () => {
  it("signs in and goes to the desk", async () => {
    login.mockResolvedValue({ email: "a@example.com", auth_required: true });
    const user = userEvent.setup();
    renderPage("login");
    await user.type(screen.getByLabelText("Email"), "a@example.com");
    await user.type(screen.getByLabelText("Password"), "correct horse battery");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    await waitFor(() => expect(screen.getByText("Desk home")).toBeInTheDocument());
    expect(login).toHaveBeenCalledWith("a@example.com", "correct horse battery");
  });

  it("shows the server's message when sign-in fails", async () => {
    login.mockRejectedValue(new Error("Incorrect email or password."));
    const user = userEvent.setup();
    renderPage("login");
    await user.type(screen.getByLabelText("Email"), "a@example.com");
    await user.type(screen.getByLabelText("Password"), "wrong password");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Incorrect email or password.");
  });

  it("rejects a short password before calling the server", async () => {
    const user = userEvent.setup();
    renderPage("register");
    await user.type(screen.getByLabelText("Email"), "a@example.com");
    await user.type(screen.getByLabelText("Password"), "short");
    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("at least 10 characters");
    expect(register).not.toHaveBeenCalled();
  });

  it("shows and hides the password", async () => {
    const user = userEvent.setup();
    renderPage("login");
    const input = screen.getByLabelText("Password");
    expect(input).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(input).toHaveAttribute("type", "text");
    await user.click(screen.getByRole("button", { name: "Hide password" }));
    expect(input).toHaveAttribute("type", "password");
  });

  it("hints that the account may be gone after a failed sign-in", async () => {
    login.mockRejectedValue(Object.assign(new Error("Incorrect email or password."), { code: "INVALID_CREDENTIALS" }));
    const user = userEvent.setup();
    renderPage("login");
    await user.type(screen.getByLabelText("Email"), "a@example.com");
    await user.type(screen.getByLabelText("Password"), "correct horse battery");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("may need to be created again");
  });

  it("sends a signed-in person to the dashboard instead of showing the form", async () => {
    meMock.mockResolvedValueOnce({ email: "a@example.com", auth_required: true });
    renderPage("login");
    await waitFor(() => expect(screen.getByText("Desk home")).toBeInTheDocument());
  });
});
