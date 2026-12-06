# 2. Architecture

Orbit Ledger is one deployable unit: a FastAPI server that also serves the built React app. The browser talks to the server over a versioned REST API (`/api/v1`), and the server talks to one SQL database.

The browser and the command line both enter through the server. Services are the shared core. Outside services are optional and shown dashed.


## System diagram

```mermaid
flowchart LR
  Browser["Browser: React single-page app"] --> Routers
  CLI["Command line: python -m app.cli"] --> Services
  subgraph Server["FastAPI server, one process (also serves the built React app)"]
    Routers["Routers: HTTP endpoints, sign-in check, limits"] --> Services["Services: ingest, resolve, tax, export, jobs"]
    Services --> Engine["Connectors and reconcile: parsers, matcher, rules, FIFO lots"]
    Engine --> Data["Data layer: models, per-user filter, repositories"]
  end
  Services -.-> Optional["Optional services: Resend, CoinGecko, Etherscan, webhook"]
  Data --> DB[("Database: SQLite or Postgres")]
```

## How a request flows

1. The browser loads the single-page app from the same server that hosts the API.
2. Each API call carries a session cookie. The server looks up the user, then scopes every database read and write to that user.
3. Routers stay thin. They call services (ingest, reconcile, tax, export), which use connectors, the matcher, the rules engine and repositories.
4. The command-line tool calls the same services directly, so a scheduled job needs no second implementation.

## Backend layers

| Layer | Folder | Job |
| --- | --- | --- |
| Routers | `app/routers/` | HTTP endpoints: health, auth, account, imports, desk, exceptions, ledger, tax, export, demo, webhooks |
| Services | `app/services/` | Ingest, preview, resolve, snapshots, insights, export, webhooks, jobs, mapping |
| Connectors | `app/connectors/` | One parser per source: WazirX, Binance, wallet JSON, and a generic column-mapped connector |
| Reconcile | `app/reconcile/` | Matcher, rules engine, FIFO lots, financial-year logic, price lookup |
| Data | `app/models.py`, `app/db.py`, `app/tenancy.py`, `app/repositories/` | Tables, sessions, per-user isolation, analytics queries |
| Platform | `app/auth.py`, `app/config.py`, `app/mailer.py`, `app/limiter.py`, `app/metrics.py` | Sessions, settings, email, rate limits, Prometheus metrics |

## Frontend layout

| Folder | Contents |
| --- | --- |
| `web/src/pages/` | One file per screen: Dashboard, Exceptions (Reconcile), Ledger, Tax, Tax guide, Asset, Connections, Audit, Help, Profile, Settings, Auth, Password reset, Not found |
| `web/src/features/` | Import panel and mapping editor, exception panel and filters, command palette, first-time tour |
| `web/src/components/` | App shell, auth layout, and the UI kit (Button, Card, Table, Tabs, Toast, Avatar, PrivacyBlur, Sparkline, and others) |
| `web/src/lib/` | Queries, session, formatting, financial-year helpers, tax helpers, help content, tour steps, tax-guide logic |
| `web/src/data/` | Tax guide data for 15 countries |
| `web/src/stores/` | zustand store for toasts, tour state and the import panel |

## Repository tour

- `alembic/versions/`: migrations 0001 to 0006.
- `docs/`: architecture, security, runbook, tax rules, connector guide, decision records (ADR 0001 to 0006), and the OpenAPI export.
- `sample-data/`: bundled WazirX, Binance and wallet files used by Load sample data.
- `tests/` and `web/e2e/`: backend tests, and Playwright end-to-end tests.
- `render.yaml`, `Dockerfile`, `docker-compose.yml`, `.github/workflows/ci.yml`: deployment and CI.

## Optional outside services

All are off unless configured: CoinGecko for missing prices, Etherscan for public wallet transfers, Anthropic for column-mapping hints (header row plus five sample rows only), an outbound webhook receiver, and Resend or SMTP for email.

[Back to the documentation index](README.md)
