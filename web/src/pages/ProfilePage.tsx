import { useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { api, type SessionUser } from "@/api/client";
import { AppShell } from "@/components/shell/AppShell";
import { Avatar } from "@/components/ui/Avatar";
import { Button, LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PasswordField } from "@/components/ui/PasswordField";
import { errorText } from "@/lib/errors";
import { prepareAvatar } from "@/lib/avatar";
import { useSession } from "@/lib/session";
import { useUi } from "@/stores/ui";

export function ProfilePage() {
  const session = useSession();
  const client = useQueryClient();
  const navigate = useNavigate();
  const toast = useUi((s) => s.pushToast);
  const setTourOpen = useUi((s) => s.setTourOpen);
  const user = session.data;
  const fileInput = useRef<HTMLInputElement>(null);
  const [name, setName] = useState<string | null>(null);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [nameError, setNameError] = useState("");
  const [pictureError, setPictureError] = useState("");
  const [passwordError, setPasswordError] = useState("");

  function remember(updated: SessionUser) {
    client.setQueryData(["session"], updated);
  }

  async function saveName(event: FormEvent) {
    event.preventDefault();
    setNameError("");
    try {
      remember(await api.updateProfile(name ?? user?.display_name ?? ""));
      setName(null);
      toast("Name saved.");
    } catch (caught) {
      setNameError(errorText(caught, "Could not save your name."));
    }
  }

  async function pickPicture(file: File | undefined) {
    if (!file) return;
    setPictureError("");
    setBusy(true);
    try {
      remember(await api.uploadAvatar(await prepareAvatar(file)));
      toast("Picture updated.");
    } catch (caught) {
      setPictureError(errorText(caught, "Could not update the picture."));
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function removePicture() {
    setPictureError("");
    try {
      remember(await api.removeAvatar());
      toast("Picture removed.");
    } catch (caught) {
      setPictureError(errorText(caught, "Could not remove the picture."));
    }
  }

  async function savePassword(event: FormEvent) {
    event.preventDefault();
    setPasswordError("");
    try {
      remember(await api.changePassword(current, next));
      setCurrent("");
      setNext("");
      toast("Password changed. Other devices were signed out.");
    } catch (caught) {
      setPasswordError(errorText(caught, "Could not change the password."));
    }
  }

  async function signOut() {
    try {
      await api.logout();
    } finally {
      client.clear();
      navigate("/login", { replace: true });
    }
  }

  if (user && !user.auth_required) {
    return (
      <AppShell title="Profile" hero="title">
        <Card wide>
          <p>Profiles are used when accounts are turned on. This copy runs in single-user mode, so there is nothing to edit here.</p>
        </Card>
      </AppShell>
    );
  }

  const shownName = user?.display_name || user?.email?.split("@")[0] || "";
  return (
    <AppShell title="Profile" hero="title">
      <div className="account-layout">
        <aside className="card account-summary" aria-label="Your profile">
          <span className="profile-avatar" data-testid="profile-avatar">
            <Avatar user={user} />
          </span>
          <p className="account-name">{shownName}</p>
          <p className="account-email">{user?.email}</p>
          <div className="account-pic-actions">
            <Button variant="ghost" disabled={busy} onClick={() => fileInput.current?.click()}>
              {user?.avatar_url ? "Change picture" : "Add a picture"}
            </Button>
            {user?.avatar_url ? (
              <Button variant="ghost" onClick={() => void removePicture()}>
                Remove picture
              </Button>
            ) : null}
          </div>
          <p className="account-hint">PNG, JPEG or WebP. It is cropped to a square.</p>
          <input
            ref={fileInput}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            hidden
            aria-label="Profile picture file"
            onChange={(event) => void pickPicture(event.target.files?.[0])}
          />
          {pictureError ? <p role="alert" className="neg">{pictureError}</p> : null}
        </aside>

        <div className="account-sections">
          <Card as="section" className="account-section" aria-labelledby="name-h">
            <header>
              <h2 id="name-h">Personal information</h2>
              <p>Your name is shown in the account menu. Your email is how you sign in and cannot be changed here.</p>
            </header>
            <form onSubmit={(event) => void saveName(event)}>
              <div className="account-fields">
                <label className="field">
                  <span>Display name</span>
                  <input value={name ?? user?.display_name ?? ""} maxLength={80} autoComplete="name" placeholder="Your name" onChange={(event) => setName(event.target.value)} />
                </label>
                <label className="field">
                  <span>Email</span>
                  <input value={user?.email ?? ""} readOnly aria-readonly="true" />
                </label>
              </div>
              {nameError ? <p role="alert" className="neg">{nameError}</p> : null}
              <div className="account-footer">
                <Button type="submit" disabled={name === null}>Save name</Button>
              </div>
            </form>
          </Card>

          <Card as="section" className="account-section" aria-labelledby="pw-h">
            <header>
              <h2 id="pw-h">Password</h2>
              <p>Use at least 10 characters. Changing it signs you out on your other devices.</p>
            </header>
            <form onSubmit={(event) => void savePassword(event)}>
              <div className="account-fields">
                <PasswordField label="Current password" name="current-password" autoComplete="current-password" value={current} onChange={setCurrent} />
                <PasswordField label="New password" name="new-password" autoComplete="new-password" minLength={10} value={next} onChange={setNext} />
              </div>
              {passwordError ? <p role="alert" className="neg">{passwordError}</p> : null}
              <div className="account-footer">
                <Button type="submit" disabled={!current || next.length < 10}>Change password</Button>
              </div>
            </form>
          </Card>

          <Card as="section" className="account-section" aria-labelledby="more-h">
            <header>
              <h2 id="more-h">More</h2>
            </header>
            <ul className="account-rows">
              <li>
                <div>
                  <strong>App tour</strong>
                  <p>A short walk through what each part of Orbit Ledger does.</p>
                </div>
                <Button variant="ghost" onClick={() => setTourOpen(true)}>Show the app tour again</Button>
              </li>
              <li>
                <div>
                  <strong>Sign out</strong>
                  <p>End your session on this device.</p>
                </div>
                <Button variant="ghost" onClick={() => void signOut()}>Sign out</Button>
              </li>
              <li>
                <div>
                  <strong>Delete account</strong>
                  <p>Permanently erase your account and all of your data.</p>
                </div>
                <LinkButton variant="ghost" to="/settings">Go to Settings</LinkButton>
              </li>
            </ul>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
