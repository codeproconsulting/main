# Office finance PKR source-stage rollout

The user requested PKR for office finance. The current source adds an opt-in PKR mode to web finance and a currency-aware native client. This is not deployed or accepted. The default remains GBP until a coordinated release. The finance dashboard redesign and device acceptance remain separate unfinished work.

## Behaviour

- In PKR mode, newly recorded expenses have currency PKR and amounts remain integer hundredths of a rupee. The web monthly and annual views format two decimal places. CSV records carry PKR in the currency column.
- A month with a different-currency expense or a budget without a verified PKR currency returns an error instead of producing a mixed total. An annual report fails if any included month cannot be safely reported. No stored value is reinterpreted or converted.
- Before a PKR expense or budget is written, the month is checked for incompatible records. A different-currency expense cannot be voided from the PKR workspace. An old web form without a matching currency token cannot submit in PKR mode.
- In PKR mode, finance and receipt endpoints reject older mobile clients that lack the currency-aware client header. Updated native source sends the header, binds writes and exports to the reviewed currency, and preserves the currency of saved drafts and offline summaries. A legacy draft is treated as GBP and is not submitted to a PKR workspace. Payment-reference and non-finance endpoints are not part of this switch.

## Before a release

1. Inspect the actual target with appropriately authorised aggregate checks. Identify recorded expense currencies, budget periods without a currency, unconfirmed expense attempts and device drafts. The local source does not establish production contents.
2. Decide the treatment of existing records with their owner. Genuine GBP amounts must retain their currency. An incorrectly labelled record requires a separately reviewed correction. No automatic exchange rate, bulk relabelling or conversion is supplied here.
3. Provision and verify the optional `currency` attribute for `expense_budgets` using the established Appwrite schema process. Existing budgets without a unit are treated as GBP for compatibility and are rejected in PKR reports. Confirm that this represents their actual meaning before any data correction.
4. Verify the staged PKR-aware mobile client on actual devices, including currency-bound drafts, cached snapshots, exports and rollback. Older apps must be prevented from interpreting rupees as pounds or submitting old drafts in the new currency. Verify a rollback and recoverable data before changing live configuration.
5. Stop and drain finance writers and in-flight requests during a currency mode change. Ensure every running server worker uses the same configuration and release. Mixed worker configurations can otherwise write different currencies. Set the intended mode through the private server environment, restart the approved processes and verify with synthetic records in a disposable target first.
6. Confirm PKR month, year, filtered amounts and CSV, missing budgets, voids, old records, old web forms, older mobile versions and owner-only access. Verify incomplete reports are visibly rejected. Treat deployment and real-device acceptance separately from local test results.

`CRM_OFFICE_CURRENCY` accepts `GBP` or `PKR`. An invalid setting fails closed. No production setting was changed by the source work. Do not enable PKR until the schema, legacy record treatment and client compatibility are ready.

## Reporting dates

The default month and year on the web, both CSV routes, the mobile API and Staff 1.0.5 use the Asia/Karachi office date. The mobile date picker uses the same calendar for “Use today’s date”. Selected periods and previously entered dates stay unchanged. No amount or currency is converted. In a disposable workspace check the December to January boundary at 19:00 UTC and leap day. Save a private draft and confirm it stays out of totals. Submit once, compare both clients and change the budget on the web. A retry with the same submission ID must leave one entry.
