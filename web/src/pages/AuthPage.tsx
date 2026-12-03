import { useState } from "react";
import type { FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { api } from "@/api/client";
import { Button } from "@/components/ui/Button";
import { EyeIcon } from "@/components/ui/icons";

const MIN_PASSWORD = 10;

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const config = useQuery({ queryKey: ["auth-config"], queryFn: ({ signal }) => api.authConfig(signal) });
  const client = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const registering = mode === "register";
  const from = (location.state as { from?: string } | null)?.from;

  // Single-user mode has no accounts, so there is nothing to sign in to.
  if (config.data && !config.data.auth_required) return <Navigate to="/" replace />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError("");
    if (registering && password.length < MIN_PASSWORD) {
      setError(`Use a password of at least ${MIN_PASSWORD} characters.`);
      return;
    }
    setBusy(true);
    try {
      const user = registering ? await api.register(email, password) : await api.login(email, password);
      // Drop anything cached for a previous person on this browser before showing this account.
      client.clear();
      client.setQueryData(["session"], user);
      navigate(from && from.startsWith("/") ? from : "/", { replace: true });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="shell-narrow auth">
      <h1>Orbit Ledger</h1>
      <p className="muted">
        {registering ? "Create an account to keep your own private ledger." : "Sign in to your Orbit Ledger."}
      </p>
      <form onSubmit={(event) => void submit(event)} className="form-stack" noValidate>
        <label className="field">
          <span>Email</span>
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label className="field">
          <span>Password</span>
          <span className="pw-wrap">
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              autoComplete={registering ? "new-password" : "current-password"}
              required
              minLength={registering ? MIN_PASSWORD : undefined}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-describedby={registering ? "password-hint" : undefined}
            />
            <button
              type="button"
              className="pw-toggle"
              aria-label={showPassword ? "Hide password" : "Show password"}
              title={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              onClick={() => setShowPassword(!showPassword)}
            >
              <EyeIcon off={showPassword} />
            </button>
          </span>
        </label>
        {registering ? (
          <p id="password-hint" className="muted">At least {MIN_PASSWORD} characters.</p>
        ) : null}
        {error ? <p role="alert" className="neg">{error}</p> : null}
        <Button type="submit"  disabled={busy || !email || !password}>
          {busy ? "Please wait…" : registering ? "Create account" : "Sign in"}
        </Button>
      </form>
      {registering ? (
        <p >Already have an account? <Link to="/login">Sign in</Link></p>
      ) : config.data?.allow_registration ? (
        <p >New here? <Link to="/signup">Create an account</Link></p>
      ) : null}
      <p className="muted">Orbit Ledger never asks for private keys or exchange API secrets.</p>
    </main>
  );
}
