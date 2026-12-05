# CRM-BULK-TASK-01 — bulk follow-up creation

Implement approved previewed bulk follow-up creation across web and native. Inspect current follow-up idempotency, permissions and bulk controls first. Keep target, deployment and physical-device acceptance separate.

Web and native manager bulk follow-up creation is staged with a preview, per-item outcomes and deterministic IDs. Existing task creation rechecks current role and lead version under lock; unassigned, closed and stale enquiries are rejected. Synthetic service/API/UI tests pass. Target/browser/device acceptance remains pending.

The preview displays assigned counselor names from the first 100 active staff, with a generic fallback; assignment is still rechecked under the lead lock. This batch supports title and due date only; advanced task settings remain in the individual follow-up workflow.

A synthetic production-lock test verifies that a task created before its final audit fails leaves the lead and staff locks held for administrator reconciliation; subsequent batch items are not attempted.
