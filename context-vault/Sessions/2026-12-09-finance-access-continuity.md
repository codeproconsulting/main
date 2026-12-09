# Finance access continuity

Finance month reads recheck current owner status after querying; web and mobile monthly/yearly routes also revalidate their session and owner role before returning. Native Finance requires a fresh online access check after returning from the background, hides prior values until then, preserves an unfinished form and blocks a stale budget draft if its version changed. Synthetic service role-change and native background/draft/revocation checks pass. Actual Appwrite/session timing, device behavior and release remain pending. No production data or import locks changed. [[../Feature Ledger]]

Local checkpoint: CRM typecheck, full tests and build passed. Native typecheck/lint and 305 tests passed, then an additional focused stale-budget-version interaction passed. Annual summaries incur additional staff rechecks; representative target load and device/session behavior remain unverified.
