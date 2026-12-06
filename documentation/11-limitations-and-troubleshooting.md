# 11. Known limitations and troubleshooting

## Limitations

- **Tax scope.** Spot-style INR trades only. No cess or surcharge, no VDA-for-VDA swaps, no staking, mining, airdrops or business income, no TDS thresholds. Tax rules were taken from secondary sources and are unverified.
- **Tax guide coverage.** Fifteen countries have a guide, three of them without confirmed rates. Other countries show nothing rather than a guess. Figures were not independently re-checked.
- **Decisions are notes.** Apart from duplicate trades, resolving an exception does not edit data. Overrides are planned, not built.
- **Price data.** Missing prices come from a bundled fallback file unless `PRICES_ONLINE` is on; a lot with no price has cost 0.
- **Free hosting.** Render's free tier sleeps when idle and loses SQLite data on each deploy. Use Postgres.
- **Email.** Reset email works only after a Resend (or SMTP) route is configured and the sender domain is verified. Until then the Forgot password page says so.
- **Email address.** The sign-in email cannot be changed from Profile.
- **Single process.** Rate limits and background jobs run inside the web process.

## Troubleshooting

| Symptom | Likely cause and fix |
| --- | --- |
| Accounts and data vanish after a deploy | `DATABASE_URL` is not set, so SQLite inside the container is used. Point it at Postgres. |
| Deploy fails at the web build | A TypeScript error: the build runs `tsc --noEmit`. Run `npm run typecheck` in `web/`. |
| No reset email arrives | `RESEND_API_KEY` or `MAIL_FROM` is missing, or the sender domain is not verified at Resend. Check the startup warnings in the Render log. |
| Reset link points to the wrong site | `PUBLIC_BASE_URL` is empty or old. |
| The first-time tour does not appear | The account has already been marked onboarded, or the old build is cached. Replay it from Profile. |
| Everyone shares one rate limit | `FORWARDED_ALLOW_IPS` is not `*` behind Render's proxy. |
| Import says "Needs mapping" | The header is not one of the built-in connectors. Use the mapping editor and save a profile. |
| Import says "Already imported" | The same bytes were uploaded before. Nothing was duplicated. |
| Sample and real data are mixed in the tax estimate | Use Clear sample data on the Dashboard before importing your own files. |
| Sign-in fails with a cross-site error | The request's `Origin` is not the site or in `CORS_ORIGINS`. |
| Everyone must sign in again | `DELETE FROM auth_session` was run, or sessions expired after `SESSION_DAYS`. |

## Related documents in the repository

`README.md`, `docs/architecture.md`, `docs/security.md`, `docs/runbook.md`, `docs/tax-rules.md`, `docs/writing-a-connector.md`, `docs/customer-onboarding.md`, `docs/planned-overrides.md`, `docs/rebrand-followups.md`, and the decision records in `docs/adr/`.

## 4.7 Reconcile (`/exceptions`)

The work queue. Each row is one exception: something in your records that needs a human decision.

- **Filter bar.** Search box, Status (Open, Resolved, Ignored, or All; each shows a count), Severity (High, Medium, Low), Asset, and Type. The filters live in the address bar, so a filtered view can be bookmarked, and the command palette's "Show high severity exceptions" is just a link to one.
- **Sorting and paging.** Newest or oldest first, or by estimated value. The list is paged.
- **Row.** Type, severity badge, asset, date and estimated INR value. Selecting a row opens the review panel.
- **Empty states.** "Nothing to reconcile" with an Import records button when there is no data; "No exceptions match" when filters hide everything.

## 4.8 Review panel

A side panel titled "Review exception" that opens over the Reconcile page.

- **Explanation and suggested fix.** Plain-English text written by the rules engine.
- **Evidence.** The related records side by side. When a counterpart is absent it shows a red "No matching record found".
- **Resolution choices.** A short list of honest reasons for that type (section 6). Each says what it will do. Only duplicate-trade choices carry a "Changes your ledger" badge, because only they change the ledger and tax estimate. Every other choice records a note and changes only the open or resolved status and the match rate.
- **Note.** An optional free-text note saved with the decision.
- **History.** Every status change on that exception, newest first, with who and when.
- **Reopen.** A resolved or ignored exception can be reopened.

## 4.9 Ledger (`/ledger`)

Every normalised record from every file in one table. Columns: When (local time, UTC on hover), Source, Kind, Asset, Quantity, Price and the original-row action. Filter by asset with the box at the top (type BTC). Quantities and prices are blurred when Hide amounts is on. A row excluded as a duplicate is marked "(duplicate)". **View raw** opens the original row from the source file in a dialog, for auditing. The table is paged.

## 4.10 Asset detail (`/assets/:asset`)

Reached by selecting an asset card on the Dashboard. It explains how the tax figure for one asset was built.

- **Purchase lots.** Bought date, quantity, price and remaining quantity for each lot still open.
- **Sales matched to lots.** Sold date, financial year, the lot it drew from (or "No matching purchase"), quantity, cost, proceeds and gain. A sale with no matching purchase has cost 0, which overstates gain; the negative-balance exception flags it.
- **Empty state.** "No BTC records yet" when nothing has been imported for that asset.

## 4.11 Tax (`/tax`)

The India estimate. Always labelled **ESTIMATE, not tax advice**.

- **Financial year selector.** Every year from FY 2022-23 up to the current one is listed, so older years can be checked even when they have no sales. Years run 1 April to 31 March, judged in IST.
- **Total estimate.** The sum across assets for the chosen year, with a note when open exceptions could change it ("Review them first" links to Reconcile).
- **Per-asset table.** Proceeds, cost, gain and estimated tax for each asset, plus the TDS figure, which is reference only and is never subtracted.
- **Empty year.** A full-width card says tax is estimated from sales and invites you to pick another year or import trades.
- **How this is calculated.** A list of the live rules the server is using (rate, TDS rate, whether fees count as cost, no loss offset).
- **Exports.** Export ledger and Export exceptions download CSV files. A PDF reconciliation report is available at `/api/v1/export/report.pdf`.

## 4.12 Tax guide (`/tax-guide`)

A reference page for people outside India, or anyone comparing countries. Choose any country from the list; there is no restriction.

- **Covered countries (15).** Show the headline rates, how TDS or withholding applies, short notes and linked sources.
- **Other countries.** Show "We have not checked the crypto tax rules for this country yet, so we show nothing rather than guess", with a search link to the country's tax authority.
- **Limits.** Only India's rules drive the estimate. Guides for several countries have no confirmed rates, and the figures were not independently re-verified, so each page links its sources and should be checked with a local professional.

## 4.13 Connections (`/connections`)

Where sources and integrations are managed.

- **Connector cards.** The built-in connectors (WazirX, Binance, wallet JSON) and any saved mapping profiles, with their status.
- **Add records.** An Import records button that opens the import panel.
- **Service status.** Database and migration state, with a Refresh status button.
- **Webhook.** URL, secret and an enabled switch. Save webhook stores them; Send test event posts a signed test payload. Private and loopback addresses are rejected.
- **Import issues.** Rows that were skipped or warned during import, with the file, row number, severity and reason. Download issues CSV exports them. "No import issues" appears when everything was clean.

## 4.14 Audit log (`/audit`)

A reverse-chronological list of every exception status change: which exception, from what status to what, the reason, the note, who and when. Empty until a first decision is recorded ("No decisions yet"). Reach it from the account menu.

## 4.15 Help (`/help`)

A two-pane page. The left pane has a search box, a button per topic with its question count, and a button to replay the app tour. The right pane lists the topic cards, each a set of expandable questions. There are 19 questions in five topics. Search filters across questions and answers; a search with no hits says so.

## 4.16 Profile (`/profile`)

Only present when accounts are on; in single-user mode it explains that there is nothing to edit.

- **Summary card.** Avatar, name and email. Upload a picture (PNG, JPEG or WebP, up to 512 KB, shown cropped to a square) or remove it.
- **Personal information.** Display name (up to 80 characters). Email is shown and cannot be changed.
- **Password.** Current password plus new password (at least 10 characters). A change signs you out on your other devices and keeps this one signed in.
- **More.** Show the app tour again; Sign out; and a link to Settings for account deletion.

## 4.17 Settings (`/settings`)

- **Your account.** Delete my account asks for your password, then erases the account, its data and its sessions permanently.
- **Your data.** Reset data erases only your own records, after you type RESET. Available when `DEMO_MODE` is on. Nobody else's data is touched.

## 4.18 Not found (`/404`)

Any unknown address redirects here. It offers a way back to the Dashboard.

[Back to the documentation index](README.md)
