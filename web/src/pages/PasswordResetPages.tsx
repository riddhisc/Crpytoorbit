import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "@/api/client";
import { AuthLayout } from "@/components/shell/AuthLayout";
import { Button } from "@/components/ui/Button";
import { PasswordField } from "@/components/ui/PasswordField";

const MIN_PASSWORD = 10;

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      await api.forgotPassword(email);
      setSent(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <h1>Reset your password</h1>
      {sent ? (
        <>
          <p role="status">If an account exists for that email, a reset link is on its way. The link works for 30 minutes.</p>
          <p>
            <Link to="/login">Back to sign in</Link>
          </p>
        </>
      ) : (
        <>
          <p className="muted">Enter your email and we will send you a link to choose a new password.</p>
          <form onSubmit={(event) => void submit(event)} className="form-stack" noValidate>
            <label className="field">
              <span>Email</span>
              <input type="email" name="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
            </label>
            {error ? <p role="alert" className="neg">{error}</p> : null}
            <Button type="submit" disabled={busy || !email}>
              {busy ? "Please wait…" : "Send reset link"}
            </Button>
          </form>
          <p>
            <Link to="/login">Back to sign in</Link>
          </p>
        </>
      )}
    </AuthLayout>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError("");
    if (password.length < MIN_PASSWORD) {
      setError(`Use a password of at least ${MIN_PASSWORD} characters.`);
      return;
    }
    setBusy(true);
    try {
      await api.resetPassword(token, password);
      setDone(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!token) {
    return (
      <AuthLayout>
        <h1>Reset your password</h1>
        <p role="alert" className="neg">This reset link is incomplete. Request a new one.</p>
        <p>
          <Link to="/forgot-password">Send a new link</Link>
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <h1>Choose a new password</h1>
      {done ? (
        <>
          <p role="status">Your password has been changed. Sign in with the new one.</p>
          <p>
            <Link to="/login">Go to sign in</Link>
          </p>
        </>
      ) : (
        <form onSubmit={(event) => void submit(event)} className="form-stack" noValidate>
          <PasswordField label="New password" name="new-password" value={password} onChange={setPassword} autoComplete="new-password" minLength={MIN_PASSWORD} describedBy="reset-hint" />
          <p id="reset-hint" className="muted">At least {MIN_PASSWORD} characters.</p>
          {error ? <p role="alert" className="neg">{error}</p> : null}
          <Button type="submit" disabled={busy || !password}>
            {busy ? "Please wait…" : "Change password"}
          </Button>
          <p>
            <Link to="/forgot-password">Send a new link</Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}
