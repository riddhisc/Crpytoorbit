import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { useUi } from "@/stores/ui";
import { useSession } from "@/lib/session";
import { STEP_LABELS, STEP_ROUTES, activeSection, hotStep, type Step } from "@/lib/stepper";
import { Toasts } from "@/components/ui/Toast";
import { Tabs } from "@/components/ui/Tabs";
import { PrivacyToggle } from "@/components/ui/PrivacyBlur";
import { Avatar } from "@/components/ui/Avatar";
import { LogoMark } from "@/components/ui/icons";
import { CommandPalette } from "@/features/command/CommandPalette";
import { Tour } from "@/features/tour/Tour";
import { ImportPanel } from "@/features/import/ImportPanel";

const NAV = [
  { to: "/", label: "Dashboard" },
  { to: "/exceptions", label: "Reconcile" },
  { to: "/ledger", label: "Ledger" },
  { to: "/tax", label: "Tax" },
  { to: "/connections", label: "Connections" },
  { to: "/tax-guide", label: "Tax guide" },
  { to: "/help", label: "Help" },
] as const;

const SECTION_TABS = [
  { id: "portfolio", label: "Portfolio" },
  { id: "exceptions", label: "Exceptions" },
  { id: "tax", label: "Tax" },
];
const SECTION_ROUTES: Record<string, string> = { portfolio: "/", exceptions: "/exceptions", tax: "/tax" };
const STEPS: Step[] = ["import", "reconcile", "report"];

function isCurrent(to: string, pathname: string): boolean {
  if (to === "/") return pathname === "/" || pathname.startsWith("/assets/");
  return pathname.startsWith(to);
}

function AccountMenu() {
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const session = useSession();
  const client = useQueryClient();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function signOut() {
    try {
      await api.logout();
    } finally {
      // Clear everything cached so the next person on this browser never sees this account's data.
      client.clear();
      navigate("/login", { replace: true });
    }
  }

  return (
    <div className="account" ref={wrapper}>
      <button
        ref={button}
        type="button"
        className="avatar-btn"
        data-tour="account"
        aria-label="Account"
        title="Account"
        aria-expanded={open}
        aria-controls="account-menu"
        onClick={() => setOpen(!open)}
      >
        <Avatar user={session.data} />
      </button>
      {open ? (
        <div className="menu" id="account-menu">
          {session.data?.auth_required ? (
            <p className="who">
              {session.data.display_name ? <strong>{session.data.display_name}</strong> : null}
              {session.data.email}
            </p>
          ) : null}
          {session.data?.auth_required ? <Link to="/profile">Profile</Link> : null}
          <Link to="/audit">Audit log</Link>
          <Link to="/settings">Settings</Link>
          {session.data?.auth_required ? (
            <button type="button" onClick={() => void signOut()}>
              Sign out
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function AppShell({
  title,
  children,
  hero = "stepper",
}: {
  title: string;
  children: ReactNode;
  /** "stepper" shows Import / Reconcile / Report and the section tabs. "title" shows a plain page heading. */
  hero?: "stepper" | "title";
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const setPalette = useUi((state) => state.setPalette);
  const openImport = useUi((state) => state.openImport);
  const summary = useQuery({ queryKey: ["summary"], queryFn: ({ signal }) => api.summary(signal) });
  const hot = hotStep(pathname, summary.data?.open_exceptions ?? 0);

  useEffect(() => {
    document.title = `${title} · Orbit Ledger`;
  }, [title]);

  useEffect(() => setMenuOpen(false), [pathname]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPalette(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setPalette]);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="shell">
        <nav className="topnav" aria-label="Primary">
          <Link to="/" className="logo" aria-label="Orbit Ledger home">
            <LogoMark />
            Orbit Ledger
          </Link>
          <div className="links">
            <ul className={`links-main${menuOpen ? " open" : ""}`} id="primary-links" data-tour="nav">
              {NAV.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} aria-current={isCurrent(item.to, pathname) ? "page" : undefined}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="links-actions">
              <button type="button" className="menu-btn" aria-expanded={menuOpen} aria-controls="primary-links" onClick={() => setMenuOpen(!menuOpen)}>
                Menu
              </button>
              <PrivacyToggle />
              <button type="button" className="cta" data-tour="import" onClick={() => openImport()}>
                Import records →
              </button>
              <AccountMenu />
            </div>
          </div>
        </nav>

        {hero === "stepper" ? (
          <section className="hero">
            <h1 className="sr-only">{title}</h1>
            <div className="stepper" data-tour="stepper" role="group" aria-label="Workflow: import, reconcile, report">
              {STEPS.map((step) => (
                <button key={step} type="button" aria-pressed={hot === step} onClick={() => navigate(STEP_ROUTES[step])}>
                  {STEP_LABELS[step]}
                </button>
              ))}
            </div>
            <Tabs
              label="Sections"
              items={SECTION_TABS}
              value={activeSection(pathname)}
              onSelect={(id) => navigate(SECTION_ROUTES[id])}
            />
          </section>
        ) : (
          <section className="hero compact">
            <h1 className="page-title">{title}</h1>
          </section>
        )}

        <main id="main" tabIndex={-1}>
          {children}
        </main>
      </div>
      <ImportPanel />
      <CommandPalette />
      <Tour />
      <Toasts />
    </>
  );
}
