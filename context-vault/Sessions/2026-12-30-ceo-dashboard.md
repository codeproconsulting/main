# CEO dashboard and office funding

[[../Session Wall|Current work]] · [[2026-12-29-marketing-cpl|Marketing spend]] · [[2026-12-29-settings-review|Staff review]]

The owner requested lead totals and recorded counsellor work on the first tab, dated amounts received from the CEO, a remaining balance without a fixed budget, PKR, and optional receipts. Both clients must agree. Financial access stays with the existing owner role.

## Implemented

- `/admin` and Staff Today show office-wide lead totals and period activity for the owner and administrator. Current assignments cover all stages. Today or This month changes incoming CRM leads and logged actions using the office calendar. The owner alone has the cash summary and the finance entry point.
- `/admin/finance/funds` and Staff CEO funds show the opening balance, dated transfers, spending, available funds or shortfall, and separate optional spending target. A prior-month transfer changes later opening balances. Correct an entry with a reasoned void. All data used for the running total must be complete.
- The Staff API exposes `executive` and `finance-funding`. A request checks the participant, status and role again before returning financial data. Both clients preserve the reviewed version, bind writes to PKR and handle a lost acknowledgement without recording the same transfer twice.
- New Finance defaults to PKR. Preserve old GBP records and drafts. Staff declines an incompatible currency or incomplete historical report. Payment references and receipts remain optional. Attach evidence later from the saved expense.

## Acceptance evidence

The Android API 36 sample office started December with PKR 35,000 received and PKR 13,000 spent. Recording PKR 12,000.50 for 17 November changed December availability to PKR 34,000.50. Posting PKR 500 from an expense draft without a receipt then showed PKR 13,500 spent and PKR 33,500.50 left on Android and web. No November target was needed. A separate administrator session showed the team view without cash.

`tests/ceo-dashboard.test.mjs` covers date boundaries, paged counts, permission changes, replay, concurrent changes and partial data. `scripts/check-ceo-dashboard.mjs` and `scripts/check-paired-preview.mjs` verified corrections and role limits across clients. See [[../Changes/2026-12-30]] for the combined checks and addressed failures.

## Remaining external work

Use the [PKR guide](../../deploy/FINANCE-PKR.md) before any target change. The funding register and marketing attribute are independent. No live data, workers, release branches, device installations or distribution channels changed. Staff source is `fa41065`. See [[../Session Wall]] for the next bounded task.
