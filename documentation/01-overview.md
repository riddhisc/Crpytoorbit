# 1. Overview

Orbit Ledger is a web app that turns crypto exchange and wallet exports into one clean ledger, flags the records that do not add up, and estimates India crypto tax with a FIFO method. It never asks for private keys or exchange API secrets: you upload CSV or JSON files, or point it at a public wallet address.

The live deployment runs on Render (crypto-orbit.onrender.com). The source is the GitHub repository riddhisc/Crpytoorbit, branch `orbit-ledger-redesign`. The app was formerly called Crypto Orbit.

## Who it is for

A retail trader in India who holds crypto across several exchanges (for example WazirX and Binance) and wallets, and needs one trustworthy record to file taxes from.

## The three-step workflow

1. **Import.** Drop in exchange CSV files or wallet JSON. A preview shows what will be read before anything is saved.
2. **Reconcile.** The app pairs transfers between your accounts and raises an exception for anything suspicious: a missing fee, a duplicate trade, a withdrawal with no matching deposit. You review each one and record a decision.
3. **Report.** The Tax page gives a per-asset, per-financial-year estimate, with CSV and PDF exports.

## Technology stack

| Layer | Technology |
| --- | --- |
| Backend | Python 3.11, FastAPI, SQLModel / SQLAlchemy, Alembic migrations, Typer CLI |
| Frontend | React, Vite, TypeScript, react-router, TanStack react-query, zustand, Radix Dialog |
| Database | SQLite (local) or PostgreSQL (production, via psycopg 3) |
| Hosting | One Docker image; Render free web service |
| Email | Resend over HTTPS, optional SMTP, or a log-link fallback |
| Quality | pytest (85% coverage gate), ruff, mypy, vitest, Playwright, GitHub Actions |

## Design rules the app follows

- The tax figure is always labelled **ESTIMATE, not tax advice**.
- Bad rows never crash a file: they become import issues.
- Importing the same file twice never duplicates rows.
- Every exception explains itself in plain English and says what a decision will and will not change.
- API changes are additive, so older clients keep working.
- The interface uses one light theme.

[Back to the documentation index](README.md)
