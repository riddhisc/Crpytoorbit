# 10. Testing and CI

Every push and pull request runs GitHub Actions (`.github/workflows/ci.yml`) with three jobs.

| Job | What it runs |
| --- | --- |
| `backend` | A matrix of SQLite and Postgres 16. Python 3.11. On SQLite: `ruff check`, `ruff format --check`, `mypy app`. On both: `pytest -q --cov=app --cov-fail-under=85`. On SQLite: exports the OpenAPI file. |
| `frontend` | Node 20: `npm run typecheck`, `npm test` (vitest), then Playwright end-to-end tests in Chromium against the real backend in single-user mode |
| `docker` | `docker build` of the production image, which also runs the strict type-check and build of the web app |

## Backend tests (`tests/`)

About 88 test functions across six files. They cover the matcher, rules engine, FIFO and financial-year logic, the API, and the account system: registration, sign-in, per-user isolation across reads, writes, jobs and reset, password reset, change password, avatar upload limits and type checks, onboarding, single-user behaviour, the config endpoint and the Resend mail path. The coverage gate is 85%.

## Frontend tests (`web/src/**/*.test.*`)

About 70 vitest cases: the Tour and its placement logic, Help search, financial-year helpers, tax-guide logic and page, auth pages, the password-reset pages, Profile, Asset page maths, filter bar and query building, privacy blur, sparkline, table and panel. Vitest does not type-check, so the Docker build's `tsc --noEmit` is the type gate.

## End-to-end tests (`web/e2e/`)

Playwright: a demo flow spec (eight tests) and a screenshots spec that writes real screenshots into `docs/images/`.

## Running locally

```bash
pytest -q --cov=app --cov-fail-under=85      # backend
cd web && npm test && npm run typecheck      # frontend
cd web && npm run e2e                        # end to end
make lint                                    # ruff, mypy, eslint, tsc
```

Test counts are approximate, taken by counting test declarations rather than from a test run.

[Back to the documentation index](README.md)
