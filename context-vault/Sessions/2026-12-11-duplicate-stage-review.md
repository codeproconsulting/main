---
tags: [session, crm, mobile]
---
# Duplicate stage review

Source stages a default-off manager-only stage decision on web and native. Both enquiry versions, same contact/service/destination, owner/team and non-closed, non-converted stages are rechecked under locks. The source stage remains unchanged; the retained stage changes only after an explicit reason and a pending audit. Custom-field and next-action gates are called when enabled. Uncertain writes retain locks for supervised reconciliation.

Synthetic service checks cover authorization, stale versions, owner/team, closed/converted restrictions, no-op and ambiguous writes. Synthetic mobile HTTP checks cover gates and a decision; native interaction checks cover selection and versioned submission. Policy-gate-enabled integration, concurrent edits, rendered web and real target/device acceptance remain pending. Native source commit `cdc85c7` remains local; native typecheck, lint and 405 tests passed. No target data, flags or deployment were changed. See [[Session Wall]].

Synthetic integration now verifies required custom fields on the retained enquiry, next-action enforcement and version conflicts under both local lock orders. Web and native previews explain closed, converted, invalid or mismatched cases and disable stage selection; direct HTTP still enforces the rule. Rendered web and actual target policy/concurrency acceptance remain pending.

Native blocker display is local in commit `52c0fd7`; typecheck, lint and 406 native tests pass.
