# 3. Running and deploying

The app runs three ways: Docker on a laptop, a local dev setup, or Render in production. Migrations run on startup in every case.

## Local setup

```bash
# Docker (one command)
docker compose up --build

# Or, without Docker
pip install -e ".[dev]"
cp .env.example .env          # sets AUTH_REQUIRED=false for local use
uvicorn app.main:app --reload --port 8000
cd web && npm install && npm run dev    # Vite dev server on port 5173
```

With `AUTH_REQUIRED=false` there is no sign-in and one built-in user. Never use that mode on a public host.

## Command-line tool

`python -m app.cli` exposes `import <files>`, `reconcile`, `export --format csv` and `exceptions`. `make demo` imports the three sample files. `make test` runs pytest plus the frontend tests and typecheck. `make lint` runs ruff, mypy, eslint and tsc.

## Configuration variables

| Variable | Default | What it does |
| --- | --- | --- |
| `DATABASE_URL` | `sqlite:///./data/orbit.db` | Database. Use a Postgres URL in production; `postgres://` and `postgresql://` are rewritten for psycopg 3 |
| `AUTH_REQUIRED` | `true` | `false` = single-user mode, no sign-in |
| `ALLOW_REGISTRATION` | `true` | Set `false` once your own account exists to close sign-ups |
| `COOKIE_SECURE` | `true` | Send the session cookie over HTTPS only |
| `SESSION_DAYS` | `14` | Session lifetime |
| `AUTH_RATE_LIMIT` | `10/minute` | Per visitor address, sign-up and sign-in |
| `DEMO_MODE` | `true` | Allows the reset-my-data endpoint |
| `PUBLIC_BASE_URL` | empty | Site address used to build password-reset links |
| `PASSWORD_RESET_MINUTES` | `30` | Reset link lifetime |
| `RESEND_API_KEY`, `MAIL_FROM` | empty | Send reset email over HTTPS with Resend; the sender domain must be verified there |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | empty / 587 | Optional SMTP route |
| `PASSWORD_RESET_LOG_LINKS` | `false` | Last resort: write reset links to the server log. Anyone who reads the log can reset accounts |
| `CORS_ORIGINS` | localhost:5173 | Allowed browser origins |
| `PRICES_ONLINE` | `false` | Refresh missing prices from CoinGecko |
| `ETHERSCAN_API_KEY`, `ANTHROPIC_API_KEY` | empty | Optional wallet fetch and column-mapping hints |
| `WEBHOOK_URL`, `WEBHOOK_SECRET` | empty | Optional outbound webhook |
| `TAX_RATE_PCT`, `TDS_RATE_PCT`, `FEES_AS_COST` | 30, 1, false | Tax rules (see section 7) |
| `TRANSFER_WINDOW_HOURS`, `TRANSFER_TOLERANCE_PCT` | 6, 0.5 | Transfer matching window and fee tolerance |
| `PRICE_DEVIATION_PCT`, `LARGE_TRANSFER_INR` | 8, 1,000,000 | Thresholds for two exception types |
| `MAX_UPLOAD_BYTES`, `MAX_ROWS` | 5,000,000 / 50,000 | Upload limits |

Setting names are the upper-case form of the fields in `app/config.py`.

## Docker image

A two-stage build: Node 20 builds the web app with `tsc --noEmit && vite build` (a type error fails the build, so it fails a Render deploy too), then a Python 3.11 slim image installs the backend, copies the built web files, and runs uvicorn as an unprivileged user on `$PORT` (8000 by default).

## Deploying on Render

`render.yaml` defines one Docker web service named `crypto-orbit` on the free plan, health-checked at `/health`. It sets `AUTH_REQUIRED`, `COOKIE_SECURE`, `ALLOW_REGISTRATION`, `DEMO_MODE`, `PRICES_ONLINE`, `PYTHON_VERSION` and `FORWARDED_ALLOW_IPS=*`, so the rate limiter sees each visitor's real address behind Render's proxy. Render deploys the branch `orbit-ledger-redesign` when it is pushed.

Three things must be set by hand in the Render dashboard:

1. `DATABASE_URL`, pointing at a Postgres database (Render, Neon or Supabase). Without it the app uses a SQLite file inside the container, which is erased on every deploy, so accounts and data disappear.
2. `PUBLIC_BASE_URL`, the site address, so reset links point to the right place.
3. `RESEND_API_KEY` and `MAIL_FROM`, so password-reset email can be sent. Render's free tier blocks outgoing SMTP, which is why Resend over HTTPS is used.

The free tier also sleeps after inactivity, so the first request after a pause is slow. On startup the app logs warnings when SQLite is used with sign-in on, when no mail route is configured, or when `PUBLIC_BASE_URL` is missing.

Render builds from the same branch that CI tests. The web service reads the database address from its environment and sends reset email through Resend.

## Using your own domain

To serve the app at a subdomain such as `orbit.ridhichavan.com`: add the custom domain in the Render service settings, then create a CNAME record for `orbit` at the DNS provider (BigRock) pointing to the Render hostname Render shows. Set `PUBLIC_BASE_URL` to the new address afterwards. Verify the domain with Resend using the DNS records Resend lists, so email can come from that domain.

## Diagram

```mermaid
flowchart LR
  Push["Push to GitHub (orbit-ledger-redesign)"] --> CI["GitHub Actions: backend, web, docker"]
  CI --> Build["Render build: Docker image"]
  Build --> Web["Web service (free plan, /health)"]
  Web --> PG[("Postgres via DATABASE_URL")]
  Web -.-> Resend["Resend: reset email over HTTPS"]
```

[Back to the documentation index](README.md)
