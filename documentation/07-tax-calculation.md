# 7. Tax calculation

Orbit Ledger estimates India tax on virtual digital assets (VDA) with a FIFO cost basis. It is an **ESTIMATE, not tax advice**. The rules below were read from secondary sources only, because the Income Tax Department's own pages could not be opened when they were researched (checked 2 December 2026). Have a qualified professional confirm every row before filing.

## Method

1. **Lots.** Each buy creates a lot (date, quantity, unit cost in INR). A transfer in with no known cost takes the cached market price; with none it has cost 0, which overstates gain, and the negative-balance exception flags it.
2. **FIFO.** Each sale consumes the oldest lots first, per asset. Network fees on matched transfers reduce the quantity held.
3. **Per sale.** Proceeds are quantity times sale price. Cost is the cost of the lots consumed. Gain is proceeds minus cost.
4. **Tax per sale.** The rate applies to each sale that made a gain. A loss gives no tax and is not offset against anything.
5. **Grouping.** Sales are grouped by Indian financial year, 1 April to 31 March, judged on the IST calendar date (for example FY 2025-26), and then by asset.

```latex
\text{tax}_{\text{sale}} = \max(0,\ \text{proceeds} - \text{cost}) \times \frac{\text{TAX\_RATE\_PCT}}{100}
```

## Rules and how they are modelled

| Rule | In Orbit Ledger | Configurable |
| --- | --- | --- |
| Rate: 30% on VDA transfer income (section 115BBH of the 1961 Act) | Flat rate on each sale's gain | `TAX_RATE_PCT` (30) |
| Cess and surcharge: 4% cess plus surcharge by income band | Not included, so the estimate is at least the cess too low | Not yet |
| Deductions: cost of acquisition only | Cost is price times quantity; buy-side fees count only when `FEES_AS_COST` is on | `FEES_AS_COST` (off) |
| Losses: no set-off, no carry-forward | Losses are ignored; the UI says "No tax on a loss. Losses are not offset." | No |
| TDS: 1% of consideration (section 194S), with thresholds of INR 50,000 or INR 10,000 a year | Reported as `tds_inr` and shown for reference; never subtracted. Thresholds are not applied, so it can exceed what was really deducted | `TDS_RATE_PCT` (1) |
| Financial year: 1 April to 31 March | Judged in IST | No |
| VDA-for-VDA swaps | Not modelled; only INR-priced trades and transfers are in the engine | No |

The live values are returned in the `rules` field of `GET /api/v1/tax`, so the Tax page always shows what the server is really using.

## Assumptions

- Every sale in the files is a transfer of a VDA for INR and is taxed per sale.
- FIFO is the cost method; the law does not prescribe one here.
- Moves between your own wallets are not sales.
- Gifts, airdrops, staking, mining and business income are out of scope.
- Section numbers differ between sources, so the UI quotes none.

## Changing a rule

The three tax settings are read from the environment on every request. Adding cess, surcharge or a loss-offset switch means changing `app/reconcile/fifo.py` and `fy.py`, which would change every figure, so it belongs in its own change with its own tests.

## Tax guide by country

The Tax guide page lets a person pick any country from a full list. Fifteen have a guide: India, Canada, South Africa, Argentina, New Zealand, Indonesia, Vietnam, Thailand, Nigeria, Hong Kong, Turkey, the Philippines, the United Kingdom, the United States and Germany. Each shows confirmed rates where they were found, notes, and the sources used. For the United Kingdom, the United States and Germany no rates were confirmed, so those pages give notes and sources only. Any other country shows that it has not been checked, rather than a guess. The guides are reference text and do not affect the estimate, and none was independently re-verified.

[Back to the documentation index](README.md)
