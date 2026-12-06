# 9. Data model and migrations

There are 17 tables, defined in `app/models.py`. Money and quantities use exact decimals. Thirteen tables hold a person's data and carry a `user_id` (listed in `TENANT_MODELS` in `app/tenancy.py`); the rest are accounts, sessions and a shared price cache.

## Tables

| Table | Holds | Key columns |
| --- | --- | --- |
| `import_batch` | One uploaded file | filename, connector, confidence, status, rows imported and skipped |
| `canonical_tx` | One normalised record | source, source row, time (UTC), kind, asset, side, quantity, INR price, fee, tx hash, raw row, excluded flag, stable key |
| `import_issue` | A row that was skipped or warned | import, row number, severity, reason, raw text |
| `exception_record` | One exception | type, severity, asset, explanation, suggested fix, status, reason code, fingerprint (unique per user), details |
| `exception_related_tx` | Evidence link | exception, transaction |
| `matched_transfer` | A paired withdrawal and deposit | out and in transaction, asset, sent, received, fee, match kind |
| `match_snapshot` | Match rate after each reconcile | total records, records in open exceptions, both percentages, open exceptions |
| `resolution_event` | Audit log entry | exception, from and to status, note, reason code, actor, time |
| `connector_profile` | A saved column mapping | name, header signature, mapping |
| `webhook_config` | Outbound webhook settings | URL, secret, enabled |
| `webhook_delivery` | Each delivery attempt | exception, payload, signature, status, attempts, last error |
| `job` | A background job | kind, status, progress, message, result, error |
| `idempotency_key` | Retry protection for uploads | key, request hash, job |
| `price_cache` | INR price per asset per day | asset, day, price, source |
| `app_user` | An account | email (unique), password hash, active flag, display name, avatar type, data and time, `onboarded_at` |
| `auth_session` | A signed-in browser | token hash (primary key), user, created, expires |
| `password_reset` | A reset link | token hash (primary key), user, expires, used |

## How the tables relate

An `import_batch` has many `canonical_tx` and `import_issue` rows. An `exception_record` cites many transactions through `exception_related_tx` and has many `resolution_event` rows. A `matched_transfer` joins two transactions. Indexes cover `(asset, time)` for ledger filters and the running balance, `tx_hash` for matching, and the exception fingerprint so resolutions survive a re-run.

Arrows point from the table that holds the reference to the one it refers to. Only the core reconciliation tables are drawn; the remaining tables are in the list above.

## Migrations

Migrations are forward-only Alembic scripts, run on startup. Each is guarded: migration 0001 builds tables from the current models, so on a brand-new database later changes already exist, and every later step checks before it changes anything. The `/ready` endpoint compares the database revision with the newest script, so adding a migration needs no second edit.

| Revision | Change |
| --- | --- |
| 0001 `initial` | Baseline schema and indexes |
| 0002 `users` | `app_user` and `auth_session`; a `user_id` on every data table; existing rows go to the owner `local` |
| 0003 `match_snapshots` | `match_snapshot` table; `reason_code` on exceptions and resolution events |
| 0004 `password_reset` | `password_reset` table |
| 0005 `user_profile` | Display name and avatar columns on the user |
| 0006 `onboarding` | `onboarded_at` on the user |

## Database choice

SQLite is the default and suits local use and tests. Production should use PostgreSQL, because Render's free disk is ephemeral and a SQLite file is lost on every deploy. CI runs the whole backend suite against both.

## Diagram

```mermaid
erDiagram
  import_batch ||--o{ canonical_tx : has
  import_batch ||--o{ import_issue : warns
  exception_record ||--o{ exception_related_tx : cites
  canonical_tx ||--o{ exception_related_tx : "is cited by"
  exception_record ||--o{ resolution_event : history
  canonical_tx ||--o{ matched_transfer : pairs
```

Every table that holds a person's data also carries `user_id`.

[Back to the documentation index](README.md)
