# Runbook

## Deploy

`docker compose up --build` for a laptop. On Render, apply `render.yaml`. Keep `AUTH_REQUIRED=true` and point `DATABASE_URL` at Postgres so accounts and data survive a restart. Migrations run on startup.

## Close sign-ups

Set `ALLOW_REGISTRATION=false` and restart. Existing users can still sign in.

## Sign everyone out

Run `DELETE FROM auth_session;` against the database. Users sign in again; their data is untouched.

## Remove a user

Ask them to use Settings, Delete my account. That erases their data and their login together.

## Restore demo data

`POST /api/v1/reset` (demo mode, confirm in the UI by typing RESET) then `POST /api/v1/demo/load`, or `make demo`.

## Read logs

Logs are JSON on stdout: `request_id`, path, status, and `duration_ms`. Reconcile logs `parse_done`, `match_done`, `rules_done`.

## A failed import

Open Import issues or `GET /api/v1/import-issues`. The job row is `failed` with `error`. Re-upload after fixing the file. The same bytes will not duplicate rows.

## Readiness

`GET /health` is liveness. `GET /ready` checks the database and that Alembic is at `0001_initial`. `GET /metrics` is Prometheus text.
