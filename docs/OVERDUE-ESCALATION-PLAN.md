# REMIND-04: overdue task escalation

In progress; no delivery implemented. Approved basis: implementation plan section 8 task-overdue escalation and management configuration. Keep internal staff notification distinct from customer outreach.

## Required source workflow

Reuse the existing reminder worker, private notification storage, lead locks and worker health. Management must configure an enabled state and positive finite overdue threshold through an authorized settings workflow; first inspect existing private settings patterns. Default off. Avoid notifying every manager by default: configure eligible responsible recipients, validate current active global management roles, and re-read eligibility under locks. Team-restricted manager targeting is not safe through current global notification scope and requires explicit scope handling before support.

One durable notification identity per current task version, due time, current owner and recipient. Preserve normal assignee reminders. Pending recurrence, completed/cancelled, closed leads, stale owner metadata and invalid dates never escalate. Missing/inactive/revoked recipients are skipped without widening access. Configuration failure must not silently enable escalation or break ordinary reminders. Notification revalidation must hide obsolete notifications after task/lead/role/configuration changes; mark-read repeats the same checks. A manager acknowledgement must not complete the counsellor's task.

Native API must map escalation to its existing task target explicitly rather than passing a new kind to an older client. Web/native copy must distinguish a manager escalation from an assignee reminder. Tests must exercise enable/disable, invalid settings, threshold boundary, role/scope changes, recurrence pending rows, deduplication/retry, current ownership, stale versions, worker failure and manager acknowledgement. Current notification schema and query compatibility need review before any added fields/indexes are proposed.

## Deferred release gates

No schema provisioning, worker activation, VPS deployment, Android tooling, device acceptance or OTA. Resend remains the selected email provider, but this feature must not begin email sends: any future escalation email requires the existing consent/outbox/provider acceptance and a separate explicit opt-in. First-contact/unassigned-lead SLA and digests remain separate approved backlog items.

## Implemented source contract

Recipient selection reuses the private staff directory: each active global manager/admin/owner has an optional `overdueHours` setting. Empty/0 is off; canonical integers 1–720 enable elapsed-hour escalation for that responsible recipient. This avoids another settings collection and enables explicit selection without broadcasting to unconfigured management. The matching optional notification `escalationHours` binds each notice to the threshold; identity also includes task ID/version, current owner, due time and recipient. Changing a threshold invalidates prior notices; disabling/re-enabling the same threshold reuses the prior read state instead of flooding users. UI retains the existing first-100-active-staff directory limit.

Both settings clients submit the observed prior value. Shared service rejects stale changes, revalidates actor/recipient under staff:access, audits the requested change and confirms lost write acknowledgements by readback. Unknown results retain the lock. Web/native reload does not claim to clear a retained lock. Native settings remain online-only; drafts and staff directory are not added to offline snapshots. Older servers omit the workspace capability, so the native menu hides this control.

Worker delivery is opt-in through ENABLE_TASK_ESCALATIONS. Under the existing lead then staff lock order it rechecks current recipient settings/role and current assignee, independently writes deterministic private escalation notices and isolates per-recipient failures. A roster failure degrades worker health while ordinary assignee reminders continue. Escalations never call the Resend enqueue adapter. Task inbox validates current policy, parent/source metadata, role and threshold; mark-read also takes the staff lock. Native API maps task-escalation to the existing task target and adds only an optional escalation marker.

Local acceptance evidence is recorded in the session vault. Schema provisioning, target query acceptance, worker activation, VPS deployment, native device tests and OTA remain deferred; no installed-phone or production behavior is claimed.
