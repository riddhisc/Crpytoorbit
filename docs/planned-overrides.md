# Planned: overrides (Phase B, not built)

Today the review panel records a decision. It does not change the data. Resolving or ignoring an
exception stores a status, a structured reason code and a note, and nothing else, with one exception:
for a duplicate trade, "Both trades are real" puts the second row back in the ledger and "Duplicate
export, keep it out" keeps it out.

That is why the panel never offers Link transfer, Add fee, Edit price or Edit quantity. Those imply a
change to the numbers that does not happen.

## Proposal

Add an `override` table so a fix can really change a transaction without editing the imported row:

| Column | Purpose |
| --- | --- |
| `id`, `user_id`, `created_at`, `actor` | Standard, tenant-scoped like every other table. |
| `exception_id` | The exception the fix came from. |
| `tx_id` | The imported record being corrected. |
| `kind` | `link_transfer`, `set_fee`, `set_price`, `set_quantity`, `exclude`. |
| `payload` | JSON: for example `{"fee_qty": "0.001", "fee_asset": "ETH"}` or `{"match_tx_id": "..."}`. |
| `reverted_at` | Set when the person reopens the exception. |

Rules:

1. Imported rows are never edited. Reconcile and the tax engine read each transaction **through** its
   active overrides, so a re-import cannot lose a fix.
2. Reopening an exception reverts its overrides.
3. Every override writes an audit entry with the before and after values.
4. `link_transfer` feeds the matcher as a forced match; `set_fee` clears MISSING_FEE for real.
5. The review panel then offers the specific buttons again, each labelled with what it changes.
6. Tax figures change when an override changes a transaction, and the UI says so.

## Why not now

It touches reconcile and the tax engine, so every figure could move. It needs its own tests,
migration and review, and should land separately from the redesign.
