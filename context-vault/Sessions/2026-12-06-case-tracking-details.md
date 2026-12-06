# CASE-DETAILS-01 — application tracking details

The approved plan includes application references, conditions, decisions and next actions. Implement scoped, versioned web/native editing with privacy-preserving audit; next action is a note unless separately linked to a follow-up. Target schema, device and deployment remain separate. [[Feature Ledger]]

## Staged application tracking

A private `case_tracking_details` record keyed by application holds reference, conditions, decision and next-action note. Shared service rechecks current staff, enquiry ownership and application version under locks; a separate tracking version prevents stale edits. Audit records include IDs and versions but no raw tracking values. Unknown writes or audit completion retain locks for targeted reconciliation. Next action does not create a follow-up.

Web and native editing are staged behind default-off gates. Synthetic service tests cover scope, validation, stale versions, lost acknowledgements and audit privacy; synthetic web loader/action, mobile API and native draft/reconciliation checks pass. CRM verifier and native typecheck/lint/147 tests pass. Native `3574415` remains local. Restricted team-manager access and web unsaved-navigation protection remain unfinished. New collection, target access/recovery, browser/device and release acceptance are pending.
