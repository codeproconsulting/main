# CASE-DETAILS-01 — application tracking details

The approved plan includes application references, conditions, decisions and next actions. Implement scoped, versioned web/native editing with privacy-preserving audit; next action is a note unless separately linked to a follow-up. Target schema, device and deployment remain separate. [[Feature Ledger]]

## Staged application tracking

A private `case_tracking_details` record keyed by application holds reference, conditions, decision and next-action note. Shared service rechecks current staff, enquiry ownership and application version under locks; a separate tracking version prevents stale edits. Audit records include IDs and versions but no raw tracking values. Unknown writes or audit completion retain locks for targeted reconciliation. Next action does not create a follow-up.

Web and native editing are staged behind default-off gates. Synthetic service tests cover scope, validation, stale versions, lost acknowledgements and audit privacy; synthetic web loader/action, mobile API and native draft/reconciliation checks pass. CRM verifier and native typecheck/lint/147 tests pass. Native `3574415` remains local. Restricted team-manager access and web unsaved-navigation protection remain unfinished. New collection, target access/recovery, browser/device and release acceptance are pending.

## Restricted-team access and draft protection

Restricted managers can now use tracking on web and through separately gated team-only native endpoints and application discovery. Current staff, active team, application version, lead scope and assignment are rechecked; general mobile endpoints retain their existing restricted-manager guard. Team discovery uses the existing 500-enquiry limit and safe reference cursor. The isolated native team workspace adds application list and tracking, not the full CRM.

Web edits block navigation/unload and retain text while uncertain or a stale version is detected; retry is frozen until reload/reconciliation. Native team drafts remain in memory while backgrounded, hidden until the team/application access check succeeds on return; process death does not preserve them. Synthetic checks cover foreign team, in-flight team move, role loss, flags, web guard, native team endpoint selection and background draft visibility. Focused 106 tests, CRM verifier, native typecheck/lint/149 tests pass. An earlier focused run failed because its synthetic dependency inventory unintentionally included an unrelated collection; fixture setup was confined to the new test and the final checks passed. Native `522f7e1` is local only.

Target collection/query, concurrency/reconciliation, full native router/account-switch and real browser/device acceptance remain pending; no provisioning, deployment or OTA action occurred.
