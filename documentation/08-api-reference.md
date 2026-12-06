# 8. API reference

The API is versioned under `/api/v1`. Interactive documentation is served by FastAPI at `/docs`, and the full contract is exported to `docs/openapi.json`; the frontend types are generated from it (`npm run gen:api`). All data routes need a signed-in session unless the server runs in single-user mode. Changes are additive: existing routes and fields are never removed.

## Health

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Liveness, used by Render's health check |
| GET | `/ready` | Database reachable and migrations at the newest revision |
| GET | `/metrics` | Prometheus metrics (plain text) |

## Auth (`/api/v1/auth`)

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/config` | What the sign-in page should offer: `auth_required`, `allow_registration`, `reset_email_enabled` |
| POST | `/register` | Create an account (201) and start a session |
| POST | `/login` | Sign in |
| POST | `/forgot-password` | Email a reset link (202, same reply for any address) |
| POST | `/reset-password` | Choose a new password from a reset token (204) |
| POST | `/logout` | Sign out (204) |
| GET | `/me` | Who is signed in: email, display name, avatar URL, `onboarded` |
| DELETE | `/me` | Delete the account and all its data (204) |

## Account (`/api/v1/account`)

| Method | Path | Purpose |
| --- | --- | --- |
| PATCH | `/profile` | Change the display name |
| POST | `/password` | Change password (needs the current one; 5 per minute) |
| PUT | `/avatar` | Set the profile picture (PNG, JPEG or WebP, up to 512 KB) |
| GET | `/avatar` | Fetch the profile picture |
| DELETE | `/avatar` | Remove the picture |
| POST | `/onboarding` | Record that the first-time tour was finished or skipped |

## Imports and mapping (`/api/v1`)

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/imports` | Upload one or more files; returns 202 with a job |
| POST | `/imports/preview` | Dry run: counts rows, missing fees, duplicates and errors; saves nothing |
| GET | `/imports/{job_id}` | Poll an import job |
| GET | `/import-issues` | Rows skipped or warned during import |
| GET | `/import-issues.csv` | The same as a CSV download |
| POST | `/mapping/suggest` | Suggest a column mapping for an unknown file |
| POST | `/mapping/preview` | Preview 10 rows under a mapping |
| POST | `/mapping/profiles` | Save a connector profile |
| POST | `/webhooks/transactions` | Ingest JSON transactions from another system |

## Desk, ledger and tax (`/api/v1`)

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/summary` | Desk summary: record counts, open exceptions, match rates |
| GET | `/holdings` | Holdings per asset with open exceptions, for a financial year |
| GET | `/assets/{asset}` | FIFO lots and matched sales for one asset |
| GET | `/match-rate` | Current match rate and its history |
| GET | `/connections` | Connector status |
| GET | `/ledger` | The normalised ledger, filterable and paged |
| GET | `/audit-log` | Exception status changes |
| GET | `/tax` | FIFO estimate; optional `fy`; includes the live `rules` |

## Exceptions (`/api/v1/exceptions`)

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/` | Filter by `status`, `severity`, `asset`, `type`, search text, `from` and `to`, `sort`; paged |
| GET | `/counts` | Counts for the status tabs |
| GET | `/{id}` | Evidence, resolution choices and history |
| PATCH | `/{id}` | Resolve, ignore or reopen, with a reason code and note |
| POST | `/bulk` | Resolve or ignore several at once |

## Export (`/api/v1/export`)

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/ledger.csv` | Ledger as CSV (formula-safe) |
| GET | `/exceptions.csv` | Exceptions as CSV |
| GET | `/report.pdf` | PDF reconciliation report |

## Demo, settings and webhook

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/v1/demo/load` | Load the bundled sample files |
| GET | `/api/v1/demo/status` | Whether the sample data is loaded |
| POST | `/api/v1/reset` | Erase your own data (demo mode only) |
| GET, PUT | `/api/v1/settings/webhook` | Read or update the outbound webhook |
| POST | `/api/v1/settings/webhook/test` | Send a signed test event |

## Errors

Failures return JSON with a machine code and a plain message, for example `INVALID_TOKEN` (400) or `NOT_FOUND` (404), plus a `hint` where one helps. Every response carries a request id, and logs are JSON on stdout with `request_id`, path, status and `duration_ms`.

[Back to the documentation index](README.md)
