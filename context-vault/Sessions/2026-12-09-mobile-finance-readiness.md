# Mobile finance readiness

Native Finance stages audited monthly and annual CSV text sharing through the owner-only server finance export services. Monthly sharing requires an explicit disclosure and confirmation because it includes expense descriptions, payees, references and voided rows; it always exports the full month, not the filtered view. Annual sharing contains the existing aggregate summary. Device share destinations receive the content and may not create a file. An availability epoch prevents a pending export from opening the share sheet after backgrounding. A separately gated capability preserves the browser fallback for older servers.

An unconfirmed budget write now blocks another attempt and asks the owner to leave Finance and inspect the current record. Synthetic checks cover owner service audit, denied non-owner/gated API, native share confirmation, background cancellation and budget uncertainty. Actual target, scanner, app/device and rollout acceptance remain pending. No live finance changes or deployment occurred; original Espo import remains stopped. [[../Feature Ledger]]

Local verification: CRM verifier passed typecheck, full tests and build; native typecheck/lint and 303 tests passed before a final in-flight budget guard, followed by native typecheck/lint and four focused finance interactions. Initial lint errors were corrected. Full authenticated owner API, actual share destinations and target/device acceptance remain pending.

A synthetic authenticated mobile API fixture now exercises owner monthly and yearly CSV responses and verifies two export audits; counselors and managers are denied and the gate defaults off. The first owner-route fixture lacked expense collections and a later assertion expected unquoted CSV; both fixture issues were corrected. No live records were accessed.

A fresh read-only Finance metadata check on 10 December passed for the configured target's expenses, budgets, activities, locks and private receipt bucket. The local scanner socket was not configured, so scanner behavior was not tested. The check does not prove the VPS runtime, authenticated owner access or the mobile release is ready.
