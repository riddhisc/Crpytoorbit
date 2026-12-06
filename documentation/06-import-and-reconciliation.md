# 6. Import and reconciliation

Import turns each source file into canonical transactions. Reconciliation then pairs transfers and raises exceptions. Both are safe to repeat: running them again never duplicates rows and never undoes a decision.

## Supported sources

| Source | Format | Notes |
| --- | --- | --- |
| WazirX | CSV | Built-in connector, recognised from the header |
| Binance | CSV | Built-in connector |
| Wallet | JSON with an `address` and a `transfers` list | Built-in connector; live fetch from Etherscan only when a key is set |
| Any other exchange | CSV | Column-mapping flow, saved as a connector profile |
| Webhook | JSON posted to `/api/v1/webhooks/transactions` | For automated feeds |

A new built-in exchange is one connector file; see `docs/writing-a-connector.md`.

## Import pipeline

1. **Hash check.** The file's bytes are hashed. A file already imported is returned as is ("Already imported").
2. **Detect.** The connector is chosen from the header signature, not the filename. An unknown header returns 422 with the detected headers so the UI can start the mapping flow.
3. **Parse.** Column names, date formats, decimal formats, tickers and time zones are normalised into the canonical model. Ticker aliases such as XBT become BTC. Money values use exact decimals, never floating point.
4. **Issues.** A malformed row becomes an import issue (file, row number, severity, reason, raw text). The other rows still import.
5. **Save.** Canonical rows carry a stable key, so re-uploads are idempotent.
6. **Reconcile job.** A background job pairs transfers, builds exceptions, takes a match-rate snapshot and, for new high-severity exceptions, can send a signed webhook. The UI polls the job until it finishes.

Uploads accept an `Idempotency-Key` header, so a retried request returns the original job.

The top row runs at upload time. A known file or an unknown header leaves the main path early. The bottom row runs as a background job once rows are saved.

## Transfer matching

Transfers between your own accounts are paired in three stages:

1. Exact transaction-hash match.
2. Same asset within a time window (6 hours by default).
3. Quantity match, allowing for the network fee (0.5% tolerance by default).

Matched pairs are stored as `matched_transfer` rows and are not sales.

## The seven exception types

| Type | Raised when | Resolution choices |
| --- | --- | --- |
| `UNMATCHED_WITHDRAWAL` | A withdrawal has no matching deposit | Sent to another wallet of mine; Transfer was lost or sent in error; Not relevant |
| `UNMATCHED_DEPOSIT` | A deposit has no matching withdrawal | Came from a source I have not imported; Not mine, or a test transfer; Not relevant |
| `NEGATIVE_BALANCE` | Sales exceed what was bought, so a balance goes below zero | An earlier buy is missing; The quantity is correct; Not relevant |
| `MISSING_FEE` | A trade has no fee recorded | Fee not charged; Fee is recorded somewhere else; Not relevant |
| `PRICE_DEVIATION` | A trade price differs from the reference price by more than 8% | Price accepted; The price in my file is wrong; Not relevant |
| `LARGE_TRANSFER_UNEXPLAINED` | A transfer of at least INR 10 lakh has no explanation | I know what this transfer is; Transfer was lost or sent in error; Not relevant |
| `DUPLICATE_TRADE` | Two trades from one source have the same time, asset, side, quantity and price | Both trades are real; Duplicate export, keep it out |

Severity is high for unmatched transfers and negative balances, medium for duplicate trades and low for missing fees. Each exception stores a severity, an explanation, a suggested fix, the related transactions as evidence, an estimated INR value and a fingerprint. The fingerprint is a hash of its type and the records involved, so a re-run updates the same exception instead of creating a new one, and a resolved exception stays resolved.

## What a decision changes

Only `DUPLICATE_TRADE` decisions change data. While open or ignored, the second row stays out of the ledger and the tax estimate. Choosing "Both trades are real" puts it back. Every other decision is recorded as a note and changes only the exception's status and the match rate. The panel says so before you confirm. An overrides table that would let a fix edit a transaction is planned but not built (`docs/planned-overrides.md`).

## Match rate

The headline figure is 100 minus the share of imported records tied to an open exception. Each reconcile run appends a snapshot, which feeds the Dashboard sparkline through `GET /api/v1/match-rate`. The older transfer-based percentage is still returned as `matched_pct`.

## Sample data

"Load sample data" imports the bundled WazirX, Binance and wallet files through the same pipeline, so a new user can explore a populated desk. Clear sample data removes it again. Prices for the sample come from a bundled fallback file, so the demo is deterministic.

## Diagram

```mermaid
flowchart TD
  Upload["Upload: CSV or JSON"] --> Hash{"Hash check: same bytes?"}
  Hash -->|known file| Existing["Already imported"]
  Hash -->|new| Detect{"Detect connector by header"}
  Detect -->|unknown| Map["Mapping flow (422 with detected headers)"]
  Detect -->|known| Parse["Parse and normalise rows"]
  Parse --> Save["Save rows and import issues"]
  Save --> Job["Reconcile job (background)"]
  Job --> Match["Match transfers: hash, time window, quantity"]
  Match --> Rules["Rules: seven exception types"]
  Rules --> Upsert["Upsert exceptions by fingerprint"]
  Upsert --> Snap["Match-rate snapshot and optional webhook"]
```

[Back to the documentation index](README.md)
