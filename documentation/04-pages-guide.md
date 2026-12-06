# 4. Pages guide

The app has 15 screens. Public screens (sign in, sign up, forgot and reset password) sit outside the sign-in guard. Everything else is inside it: a visitor who is not signed in is sent to the sign-in page.

| Address | Screen | Needs sign-in |
| --- | --- | --- |
| `/login`, `/signup` | Sign in, Create account | No |
| `/forgot-password`, `/reset-password` | Password reset | No |
| `/` | Dashboard | Yes |
| `/exceptions` | Reconcile | Yes |
| `/ledger` | Ledger | Yes |
| `/tax` | Tax | Yes |
| `/tax-guide` | Tax guide (by country) | Yes |
| `/assets/:asset` | Asset detail | Yes |
| `/connections` | Connections (`/import` redirects here) | Yes |
| `/audit` | Audit log | Yes |
| `/help` | Help | Yes |
| `/profile` | Profile | Yes |
| `/settings` | Settings | Yes |
| `/404` | Not found (any unknown address redirects here) | Yes |

## 4.1 App shell and navigation

Every signed-in screen shares one shell.

- **Top bar.** Main links: Dashboard, Reconcile, Ledger, Tax, Connections, Tax guide, Help. On a narrow screen they collapse behind a Menu button. The current page is marked.
- **Import records button.** Always visible in the bar. Opens the import panel (section 4.6) on any page.
- **Hide amounts toggle.** Blurs every money amount and quantity on every page, for screen sharing. Click again to show them. Amounts are wrapped in a `PrivacyBlur` component, so a new page picks it up automatically.
- **Workflow stepper.** Three words, Import, Reconcile, Report. They are buttons that jump to the matching page, and the highlighted one is the next step that needs attention.
- **Account menu.** Your avatar, or your initial if there is no picture. It lists Profile (only when accounts are on), Audit log, Settings and Sign out. Its first-letter fallback and picture come from the Profile page.
- **Quick actions.** A command palette dialog with a filter box. Actions: go to Dashboard, Reconcile, Ledger, Tax or Connections; import records; show high-severity exceptions; export the exceptions CSV; load sample data.
- **Toasts.** Short confirmations such as "Ledger CSV export started".
- **Page states.** Each data page shows a loading block, a plain error with a retry button and a copy-diagnostics button, or an empty state that says what to do next.

## 4.2 Sign in and Create account

One split layout serves both. On the left sits the form; on the right, animated sample tiles (match rate, estimated tax, matched transfers, trend, open exceptions, privacy) labelled "Sample view".

- **Fields.** Email and password. The password field has an eye button to show or hide what you type. Create account asks for a password of at least 10 characters.
- **Links.** "Forgot password?" on sign in; "New here? Create an account" and "Already have an account? Sign in" to switch.
- **Reassurance line.** "Orbit Ledger never asks for private keys or exchange API secrets."
- **Errors.** Wrong credentials and a closed registration show plain messages. Too many attempts from one address are rate limited.
- **After sign-in.** The session cookie is set and you land on the Dashboard. A first-time user sees the tour.

## 4.3 Forgot password and Reset password

- **Forgot password.** Enter your email and submit. The reply is the same whether or not the address has an account, so nobody can probe for accounts. If email is not configured on the server, the page says reset email is not set up, instead of promising a message that will never arrive.
- **Reset password.** Opened from the emailed link. Enter a new password of at least 10 characters. A link works once and expires after 30 minutes. A successful reset ends every existing session.

## 4.4 First-time tour

A blocking walkthrough that dims the page, highlights one element at a time, and offers Back, Next and Skip. It shows once per account (the server records `onboarded_at`) and can be replayed from Profile, More, "Show the app tour again", or from the Help page. It has seven steps:

1. Welcome to Orbit Ledger (centred card).
2. Import your records, pointing at the Import records button.
3. Import, Reconcile, Report, pointing at the stepper.
4. Find your way around, pointing at the navigation.
5. Hide your amounts, pointing at the toggle.
6. Your account, pointing at the account menu.
7. You are all set (centred card, with the ESTIMATE reminder).

The card is placed under the highlighted element, or above it when there is no room, and kept inside the window.

## 4.5 Dashboard

The landing page and the one place to see where things stand.

- **Empty ledger.** Shows "Your ledger is empty" with two buttons: Import records and Try with sample data. Below it, starter asset cards (placeholders, each with a plus button that opens the import panel with a hint for that asset). "Show more assets" and "Show fewer assets" expand the list.
- **Sample-data banner.** When sample data is loaded, a banner says "You are looking at sample data" and offers Clear sample data (with a confirmation dialog). This avoids sample and real files mixing in the tax estimate.
- **Status card.** A large match-rate percentage (100 minus the share of imported records tied to an open exception), one sentence on what needs attention ("2 exceptions need a decision before the tax numbers are final" or "Everything matches. Your tax report is ready"), a line with transfers matched and records imported, and one button: Review N exceptions, or Open tax report when none are open.
- **Match rate by import.** A sparkline of the rate after each reconcile run, with a text label for screen readers.
- **Financial year selector.** Shown when more than one financial year has data. It filters the per-asset estimates and remembers your choice.
- **Asset cards.** One per asset: name (linked to the Asset detail page), balance, open exceptions and estimated tax for the chosen year, plus a plus button to import more records for that asset.

## 4.6 Import panel

A side panel, opened from the bar, the Dashboard, Connections or the command palette. It is the only way files get in.

1. **Choose files.** Drop one or more files, or browse. Accepted: exchange CSV and wallet JSON. Size and row caps apply (5 MB, 50,000 rows by default).
2. **Preview.** Each file shows a badge: Ready (with counts of rows, missing fees, duplicates and errors), Already imported (the same bytes were uploaded before), or Needs mapping (the header is not recognised). Nothing is saved yet.
3. **Map columns.** For an unknown file, the mapping editor shows detected headers and suggests a mapping (fuzzy matching, or an AI hint when an Anthropic key is set; only the header and five sample rows are sent). A 10-row preview shows the result, and you can save it as a connector profile so the next file of that shape is recognised.
4. **Import.** The upload becomes a background job. The panel polls its progress, then reconciles and refreshes the Dashboard.

[Back to the documentation index](README.md)
