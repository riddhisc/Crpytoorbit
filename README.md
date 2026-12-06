# Orbit Ledger

[![CI](https://github.com/riddhisc/Crpytoorbit/actions/workflows/ci.yml/badge.svg)](https://github.com/riddhisc/Crpytoorbit/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Orbit Ledger (formerly Crypto Orbit) is a reconciliation desk for retail crypto records spread across exchanges and wallets. It creates one canonical ledger, identifies records that do not reconcile, and produces an India-focused FIFO tax estimate.

It is designed for CSV and public-wallet workflows. It never asks for private keys or exchange API secrets.

![Dashboard](docs/images/design-dashboard.png)

> These images are the **design prototype** (`design/orbit-ledger-ui-v2.html`), not screenshots of the
> running app. Run `cd web && npm run screenshots` against a local stack to write real screenshots
> (`overview.png`, `exceptions.png`, `tax.png`, `asset.png`, `connections.png`, `mobile.png`) into
> `docs/images/`, then point this section at them.

| Review panel | Tax | Mobile |
| --- | --- | --- |
| ![Review panel](docs/images/design-review-panel.png) | ![Tax](docs/images/design-tax.png) | ![Mobile](docs/images/design-mobile.png) |

## What's in Orbit Ledger

- **Dashboard.** A large match-rate figure (100 minus the share of imported records tied up in open
  exceptions), one plain sentence on what needs attention, a sparkline of the rate after each reconcile,
  and a card per asset with its balance, open exceptions and estimated tax for the chosen financial year.
- **Import, Reconcile, Report.** The hero words are navigation. The dark word is the next step.
- **Reconcile.** Filter exceptions, open a side panel with the two records side by side, and record a
  decision with a structured reason. Decisions are labelled honestly: only duplicate-trade choices change
  the ledger. See [docs/planned-overrides.md](docs/planned-overrides.md).
- **Asset detail.** Purchase lots with remaining quantity, and each sale matched to the lots it used.
- **Tax.** Financial-year selector, per-asset estimates, how many open exceptions could change them, CSV and
  PDF exports, and the rules behind the figure. Rates are configurable; see [docs/tax-rules.md](docs/tax-rules.md).
- **Connections.** Connector cards, import with a dry-run preview and column mapping, service status, and
  webhook settings.
- **Everywhere.** A Hide amounts toggle, toasts, empty states that say what to do next, and keyboard and
  screen-reader support.

Full documentation, page by page, with UI wireframes and the colour system, is in [`documentation/`](documentation/README.md).

## Contents

- [What it does](#what-it-does)
- [Architecture](#architecture)
- [Quick start with Docker](#quick-start-with-docker)
- [Local development](#local-development)
- [Using the application](#using-the-application)
- [Sample data](#sample-data)
- [API and CLI](#api-and-cli)
- [Configuration](#configuration)
- [Testing and CI](#testing-and-ci)
- [Adding a connector](#adding-a-connector)
- [Deployment](#deployment)
- [Security and limitations](#security-and-limitations)
- [Repository tour](#repository-tour)

## What it does

### Ingestion and normalization

- Accepts exchange CSV files and ETH-style wallet JSON.
- Detects a connector from the file header rather than relying on the filename.
- Normalizes column names, date formats, decimal formats, tickers, and time zones into a canonical transaction model.
- Treats malformed rows as import issues so one bad row does not discard the entire file.
- Uses file hashes and transaction fingerprints to make re-uploads and reconciliation runs idempotent.

### Reconciliation

Transfers are matched in stages:

1. Exact transaction-hash matches.
2. Asset and time-window matching.
3. Quantity matching with the configured network-fee tolerance.

Unmatched transfers, duplicate trades, missing fees, price deviations, and negative balances become exceptions. Each exception has a severity, explanation, suggested fix, evidence, status, and resolution history.

### Tax estimate

The tax view calculates a FIFO estimate in INR. The result is intentionally labelled **ESTIMATE, not tax advice**. The current model is limited to spot-style records, does not offset losses, and reports TDS as informational. Verify all results with a qualified tax professional.

Results are shown per asset and also grouped by Indian financial year (1 April to 31 March, judged in IST), so each year's figures can be read on their own when filing.

## Architecture

The project has one FastAPI application and a React/Vite frontend. FastAPI owns ingestion, reconciliation, tax calculations, exports, webhooks, health checks, and the OpenAPI contract. The CLI uses the same service layer as the API.

```mermaid
flowchart LR
  Browser["React/Vite SPA"] --> API["FastAPI"]
  CLI["Typer CLI"] --> Services["Shared services"]
  API --> Services
  Services --> DB[("SQLite or Postgres")]
  Services --> Files["Connector registry and reconcile engine"]
```

The production Docker image builds the frontend first, copies the generated `web/dist` directory into the Python image, and serves the SPA from FastAPI. During local development, Vite runs separately and proxies `/api` to port 8000.

```mermaid
flowchart TD
  Upload["CSV or wallet upload"] --> Hash["SHA-256 and idempotency"]
  Hash --> Detect["Connector detection"]
  Detect --> Parse["Parse and validate rows"]
  Parse --> Persist["Canonical transactions"]
  Persist --> Match["Transfer matching"]
  Match --> Rules["Exception rules and fingerprints"]
  Rules --> Desk["Ledger, exceptions, tax, exports"]
```

More detail is available in [docs/architecture.md](docs/architecture.md). Design decisions are recorded in [docs/adr](docs/adr).

## Quick start with Docker

Docker is the simplest way to run the complete application:

```bash
docker compose up --build
```

Open [http://localhost:8000](http://localhost:8000). The default Compose configuration uses demo mode and stores SQLite data in the named `orbit-data` volume.

To stop the application:

```bash
docker compose down
```

To remove the local demo database as well:

```bash
docker compose down -v
```

The Postgres service is optional and is enabled with the `postgres` profile:

```bash
docker compose --profile postgres up -d postgres
```

## Local development

### Prerequisites

- Python 3.11 or newer
- Node.js 20 or newer
- npm
- Optional: Docker Desktop

### Backend setup

Windows PowerShell:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -e ".[dev]"
uvicorn app.main:app --reload --port 8000
```

macOS/Linux:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -e ".[dev]"
uvicorn app.main:app --reload --port 8000
```

The API is available at [http://localhost:8000](http://localhost:8000). OpenAPI documentation is available at `/docs`, and the raw schema is at `/openapi.json`.

### Frontend setup

In a second terminal:

```bash
cd web
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Vite proxies `/api`, `/health`, `/ready`, and `/metrics` to the FastAPI server on port 8000.

### Useful Make targets

```bash
make dev       # Start FastAPI with reload
make test      # Backend coverage plus frontend tests and typecheck
make lint      # Ruff, mypy, ESLint, and TypeScript checks
make demo      # Import the bundled sample files through the CLI
```

On Windows, run the underlying commands directly if `make` is not installed.

## Using the application

1. Open the **Dashboard**.
2. Select **Try with sample data** when the desk is empty, or choose **Import records** to upload files.
   You see a preview (rows ready, missing fees, duplicates, errors) and nothing is saved until you choose
   **Import and reconcile**.
3. Select **Review N exceptions**, or open **Reconcile**, and filter by status, severity, asset or text.
4. Open **Review** on an exception to see the records involved, then pick a reason, add an optional note,
   and resolve or ignore it. **Reopen** undoes it. The match rate updates everywhere.
5. Open an asset name to see its FIFO lots and sales.
6. Open **Tax**, pick a financial year, and export the ledger or exceptions CSV.
7. Use **Connections** for connector status, service health and webhook settings. **Hide amounts** blurs
   money and quantities.

The demo data should produce one matched ETH transfer with a 0.0015 network fee and several intentional exceptions, including an unmatched withdrawal, unmatched deposit, duplicate trade, negative balance, price deviation, and missing fee.

## Sample data

The files in `sample-data/` represent common messy inputs:

| File | Purpose |
| --- | --- |
| `wazirx_trades.csv` | WazirX-style trade export with duplicate and missing-fee cases |
| `binance_trades.csv` | Binance-style trade and withdrawal export |
| `wallet_transfers.json` | ETH-style wallet transfer records |
| `unknown_exchange.csv` | Unknown headers for the mapping flow |
| `prices_fallback.json` | Offline INR price fallback used when online prices are disabled |

See [sample-data/README.md](sample-data/README.md) for the expected scenarios and connector details.

## API and CLI

### Health and operations endpoints

| Endpoint | Purpose |
| --- | --- |
| `GET /health` | Liveness check |
| `GET /ready` | Database and Alembic readiness check |
| `GET /metrics` | Prometheus text metrics |
| `GET /docs` | Interactive Swagger UI |
| `GET /openapi.json` | OpenAPI schema |

### Main API areas

| Area | Examples |
| --- | --- |
| Summary and ledger | `GET /api/v1/summary`, `GET /api/v1/ledger` |
| Match rate | `GET /api/v1/match-rate` (current figures and one reading per reconcile run) |
| Holdings and assets | `GET /api/v1/holdings?fy=`, `GET /api/v1/assets/{asset}` (FIFO lots and matched sales) |
| Imports | `POST /api/v1/imports`, `GET /api/v1/imports/{job_id}`, `POST /api/v1/imports/preview` (dry run, saves nothing) |
| Connections | `GET /api/v1/connections` (last import and record counts per connector) |
| Exceptions | `GET /api/v1/exceptions`, `PATCH /api/v1/exceptions/{id}` (optional `reason_code`) |
| Tax (per asset and per financial year) | `GET /api/v1/tax?fy=` (adds `selected_year`, `by_asset_financial_year`, `open_exceptions_affecting_estimate`, `rules`) |
| Exports | `GET /api/v1/export/ledger.csv`, `GET /api/v1/export/exceptions.csv`, `GET /api/v1/export/report.pdf` |
| Demo | `POST /api/v1/demo/load`, `POST /api/v1/reset` |
| Webhooks | `POST /api/v1/webhooks/transactions` |

All API errors use a common structure:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "A human-readable explanation",
    "details": {},
    "request_id": "..."
  }
}
```

### CLI examples

After installing the package, use the `orbit` command:

```bash
orbit import sample-data/wazirx_trades.csv sample-data/binance_trades.csv sample-data/wallet_transfers.json
orbit reconcile
orbit exceptions --status open
orbit exceptions --status open --severity high
orbit export --format csv
orbit export --format exceptions
```

The CLI calls the same database and reconciliation services as the API. It runs migrations before each command.

## Configuration

Settings are read from environment variables, with `.env` support through Pydantic Settings. Common variables are:

| Variable | Default | Description |
| --- | --- | --- |
| `AUTH_REQUIRED` | `true` | Real accounts: every data route needs sign-in and each user sees only their own data. `false` is single-user mode for local use (no sign-in); never use it on a public host. |
| `ALLOW_REGISTRATION` | `true` | Set to `false` to close new sign-ups. |
| `COOKIE_SECURE` | `true` | Send the session cookie over HTTPS only. Set `false` only for plain-http local development. |
| `SESSION_DAYS` | `14` | How long a sign-in lasts. |
| `AUTH_RATE_LIMIT` | `10/minute` | Sign-up and sign-in attempts allowed per visitor address. |
| `DEMO_MODE` | `true` | Lets a signed-in user reset their own data. It never affects other users. |
| `DATABASE_URL` | `sqlite:///./data/orbit.db` | SQLite or Postgres connection URL. `postgres://` and `postgresql://` URLs from hosting providers work as given. |
| `PRICES_ONLINE` | `false` | Enables optional CoinGecko lookups before fallback prices. |
| `CORS_ORIGINS` | local ports | Comma-separated allowed browser origins. |
| `TRANSFER_WINDOW_HOURS` | `6` | Maximum transfer matching time window. |
| `TRANSFER_TOLERANCE_PCT` | `0.5` | Quantity tolerance used for network fees. |
| `PRICE_DEVIATION_PCT` | `8` | Threshold for a price-deviation exception. |
| `FEES_AS_COST` | `false` | Whether fees are included in acquisition cost for the estimate. |
| `ANTHROPIC_API_KEY` | empty | Optional key for assisted column mapping; the application works without it. |

For a production deployment keep `AUTH_REQUIRED=true`, use Postgres for durable storage, and restrict `CORS_ORIGINS` to known frontend origins.

### Accounts and privacy

People sign up with an email and password. Passwords are hashed with scrypt, and the browser holds only a random session token in an HttpOnly cookie; the database stores a hash of that token. Every table that holds user data carries a `user_id`, and the database session adds that filter to every read and stamps it on every write, so one user cannot read or change another's imports, ledger, exceptions, tax estimate, or webhook settings. Users can delete their account and all of its data from Settings. Machine access with API tokens is not built yet, so the inbound webhook works from a signed-in browser session only.

## Testing and CI

### Backend

```bash
pytest -q --cov=app --cov-fail-under=85
ruff check app tests
ruff format --check app tests
mypy app
```

### Frontend

```bash
cd web
npm run typecheck
npm test
npm run lint
```

### End-to-end tests

The Playwright configuration starts both the FastAPI server and Vite server. Install the backend package first, then install Chromium:

```bash
python -m pip install -e .
cd web
npm install
npx playwright install --with-deps chromium
npm run e2e
```

The E2E tests reset and load their own SQLite database and cover: import preview then commit, resolving an exception (the match rate updates), switching the tax financial year, the asset lots page, the Hide amounts toggle, accessibility with axe, and CSV downloads. Backend tests for the new endpoints are in `tests/test_orbit_ledger.py`.

GitHub Actions runs backend checks against SQLite and Postgres, frontend unit/type checks, Playwright, and the Docker build. The workflow is [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

## Adding a connector

Read [docs/writing-a-connector.md](docs/writing-a-connector.md), then:

1. Add a module under `app/connectors/` with `detect` and `parse` behavior.
2. Register the connector in `builtin_connectors()`.
3. Detect by header signature, not by filename.
4. Normalize rows into the canonical transaction schema.
5. Return import issues for bad rows instead of raising for the whole file.
6. Add representative sample data and tests for valid rows, malformed rows, dates, decimals, and duplicate handling.
7. Run the backend tests and the connector-specific tests.

## Deployment

### Docker

The root `Dockerfile` builds the web application and packages it with FastAPI. Build and run it directly with:

```bash
docker build -t orbit-ledger .
docker run --rm -p 8000:8000 orbit-ledger
```

### Render

`render.yaml` provides a Docker web-service blueprint. Before using it with real data:

- Create a Postgres database (Render Postgres, Neon, Supabase, or similar) and paste its connection string into the service's `DATABASE_URL` setting. The blueprint leaves it blank on purpose.
- Keep `AUTH_REQUIRED=true` and `COOKIE_SECURE=true` (the blueprint sets both).
- Create your own account, then set `ALLOW_REGISTRATION=false` if you do not want strangers signing up.
- Configure the correct `CORS_ORIGINS`.
- Confirm `/ready` is healthy after deployment.

Render's free Postgres plan expires after a limited period, so for data you want to keep, use a paid Render database or an external provider with a durable free tier. SQLite on an ephemeral hosting disk loses accounts and data when the instance is replaced; the app logs a warning at startup if it sees that combination.

## Security and limitations

Security measures include request IDs, structured logs, signed webhook payloads, private-address checks for outbound webhook URLs, formula-safe CSV exports, upload limits, and API-key protection for write operations outside demo mode. See [docs/security.md](docs/security.md).

Current limitations:

- No DeFi positions or NFT accounting.
- ETH-style wallet JSON only unless another connector is added.
- FIFO tax estimate only.
- No loss offsetting, surcharge or cess in the current tax model. Every rule, its source and its status is in [docs/tax-rules.md](docs/tax-rules.md), and none of it has been verified against the Income Tax Department's own pages.
- Resolving an exception records a decision. Except for duplicate trades it does not change a transaction or the tax figures (see [docs/planned-overrides.md](docs/planned-overrides.md)).
- Prices use the bundled fallback file when online lookups are disabled or unavailable.
- The estimate is not tax advice and must be reviewed before filing or making financial decisions.

## Repository tour

| Path | Purpose |
| --- | --- |
| `app/` | FastAPI application, services, models, routers, connectors, and reconciliation engine |
| `web/` | React/Vite frontend: `src/theme.css` (all design tokens), shared components, pages, API client, and E2E tests |
| `design/` | The UI prototype the interface was built from |
| `sample-data/` | Seed files and offline price fallback |
| `tests/` | Backend unit and API tests |
| `docs/` | Architecture, security, runbook, onboarding, and connector guidance |
| `alembic/` | Database migrations |
| `Dockerfile` | Multi-stage production image |
| `docker-compose.yml` | Local Docker development stack |
| `.github/workflows/ci.yml` | Backend, frontend, Playwright, and Docker CI |

## Further documentation

- [Architecture](docs/architecture.md)
- [Tax rules and sources](docs/tax-rules.md)
- [Planned: overrides](docs/planned-overrides.md)
- [Rebrand follow-ups](docs/rebrand-followups.md)
- [Security notes](docs/security.md)
- [Operations runbook](docs/runbook.md)
- [Customer onboarding](docs/customer-onboarding.md)
- [Writing a connector](docs/writing-a-connector.md)
- [Sample-data guide](sample-data/README.md)
- [Architecture decision records](docs/adr)

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE).
