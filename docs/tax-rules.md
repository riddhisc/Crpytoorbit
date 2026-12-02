# India VDA tax rules behind the estimate

> **ESTIMATE, not tax advice.** Everything on this page is **unverified**. I could not open the
> Income Tax Department's own pages (the fetch was refused for robots/client errors), so each rule
> below rests on secondary sources only. Have a qualified professional confirm every row before
> anyone files or pays tax on these numbers. Checked 2 December 2026.

## Rules, sources and how Orbit Ledger treats them

| Rule | What the sources say | In Orbit Ledger | Configurable |
| --- | --- | --- | --- |
| Rate | 30% on income from transfer of a virtual digital asset (VDA). Section 115BBH of the Income-tax Act 1961; one source cites section 194 of the Income-tax Act 2025 (in force from 1 April 2026). | Flat rate on each sale's gain. | `TAX_RATE_PCT` (default 30) |
| Surcharge and cess | 4% health and education cess, plus surcharge by income band, on top of 30%. | **Not included.** The estimate is lower than the real liability by at least the cess. | Not yet. Needs an engine change. |
| What is deductible | Cost of acquisition only. No other expenditure or allowance. Fees and gas are not named; one source implies they are not deductible (its inference, not an explicit statement). | Cost = purchase price x quantity. Buy-side fees are added to cost only when `FEES_AS_COST=true`. Default is off, which matches the reading above. | `FEES_AS_COST` |
| Losses | A loss cannot be set off against any other income, including other VDA gains, and cannot be carried forward. | Each sale with a gain is taxed on its own; losses are ignored. Shown in the UI as "No tax on a loss. Losses are not offset." | Not configurable. Built into `app/reconcile/fifo.py`. |
| TDS | 1% of the consideration on a VDA transfer: section 194S (1961 Act), section 393 (2025 Act) per one source. No TDS if the year's payments are within Rs 50,000 (specified individuals/HUF) or Rs 10,000 (others). The exchange deducts; in a peer-to-peer deal the buyer does. | **Reference only.** Reported as `tds_inr` and shown on the Tax screen, never subtracted from the estimate. The thresholds are not applied, so reported TDS can be higher than what was actually deducted. | `TDS_RATE_PCT` (default 1). Thresholds not modelled. |
| Financial year | 1 April to 31 March. | Judged on the Indian calendar date (IST). | No |
| VDA-for-VDA swaps | Not confirmed by the sources I could open. | Not modelled. Only INR-priced trades and transfers are in the engine. | No |

## Where each rule was read

- calcguru.in, "Crypto VDA tax India: 30% and 194S" (rate, cess, cost-only deduction, no loss set-off,
  TDS 1% and thresholds, who deducts). Secondary source, not official.
- taxguru.in, "Broader scope of virtual digital assets in the Income-tax Act 2025" (30% regime,
  cost-only, no set-off or carry-forward; definition in section 2(111) of the 2025 Act). Partial,
  and its section numbers could not be cross-checked.
- Not reachable, so **not** used as a source: incometaxindia.gov.in TDS and section 115BBH pages and
  its "Taxation of Virtual Digital Asset" PDF.

## Assumptions

1. The Income-tax Act 2025 carried the 1961 Act's VDA rates over unchanged. Section numbers differ
   between the sources, so Orbit Ledger quotes none in the UI.
2. Every sale in the files is a transfer of a VDA for INR and is taxed per sale.
3. Cost basis is FIFO per asset. The law does not prescribe a method here; FIFO is the usual
   assumption. Confirm with your adviser.
4. Wallet-to-wallet transfers between your own addresses are not sales.
5. Gifts, airdrops, staking, mining, income from VDA and business income are out of scope.
6. Prices for transfer lots with no known cost come from the price cache; if none, cost is 0, which
   overstates gain. The "negative balance" exception flags these.

## Changing a rule

`TAX_RATE_PCT`, `TDS_RATE_PCT` and `FEES_AS_COST` are read from the environment on every request,
and the live values are returned in the `rules` field of `GET /api/v1/tax`, so the Tax screen
always shows what the server is really using. Adding cess, surcharge or a loss-offset switch means
changing `fifo.py` and `fy.py`. It was left out on purpose in this pass, because it would change
every tax figure. Do it as its own change with its own tests.
