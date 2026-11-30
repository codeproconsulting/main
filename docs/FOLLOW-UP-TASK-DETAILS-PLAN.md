# REMIND-05: follow-up classification and completion metadata

Planned source feature, 30 November 2026. Approved basis: section 8 task types, priority and completion timestamp. Escalation source checkpoint ab286a6 is verified and pushed; native 0bba8fb remains local.

## Connected workflow

Add optional task classification distinct from lead priority: General/Call/Email/WhatsApp/Document request/Counselling/Application review/Payment follow-up, with existing Normal/High/Urgent priority values. Validate at shared service/API boundaries; never silently accept unsupported values. Legacy rows display General/Normal without backfilling or fabricating historical completion dates. Add optional server-generated completedAt only when completion is confirmed; clients must not choose it.

Create and versioned classification edits must be shared by web/native, require current role/lead/owner validation and preserve existing outcome/reason/audit behavior. Creation retries must bind classification to the existing submission identity. Changed classification is an ordinary task-version change: stale reminders must disappear, while deadlines and recurrence anchor remain intact. Never rewrite the prior completion or cancel state through a classification edit.

Recurring preparation must copy the parent classification into its durable successor payload. A lost acknowledgement or delayed retry must not change the recorded completion timestamp or successor payload. New schema writes must be default-off until additive attributes are available. Older clients/servers and non-recurring tasks must retain their existing contracts; do not advertise unsupported controls.

Update all task detail/list/API/native/offline projections that actually consume this metadata. Native drafts remain online-only; saved read-only task classification may be cached only through the existing allowlist and validation. Do not add contact data or arbitrary task payloads to snapshots. Source acceptance requires creation/retry conflict, current-scope versioned edits, recurrence propagation/recovery, completion timestamp uncertainty, legacy compatibility and web/native rendered flows plus required general checks.

## Deferred gates

Do not provision schema, deploy, activate workers, install Android tooling, build/publish a phone release or send Resend messages. These remain separately deferred. This contract records planned work, not an implemented task metadata feature.

## Source implementation checkpoint

Shared createTask binds explicit type/priority to the deterministic creation request; omitted legacy fields retain one-time compatibility. classify is a versioned Open-task mutation under lead/staff scope checks, with required reason and audit. Lost task acknowledgements are read back; unconfirmed classification/audit outcomes fail closed. Completion timestamps are server-only and a recurring successor never inherits its parent's completedAt. Recurrence journal requestedAt freezes recurring completion time and successors retain classification.

Web creation retains choices on retry, task cards display classification and task action forms edit it only with capability enabled. Native creation/detail/history and online/saved task cards display classification, with guarded uncertain writes and reload. The API supplies option lists and capability flags; older servers omit controls. Private offline task serialization/restore allowlists base card fields and recognized type/priority values, stripping outcomes, completion history and unrelated payload fields. Offline search includes classification. Priority does not alter the existing due-date order in this feature.

Feature-specific synthetic/rendered evidence is in the session vault. Optional attributes are locally defined only; actual schema, deployment, worker activation and phone/OTA acceptance remain deferred.

Web completed-task browsing now exposes server completion dates and recorded outcomes to current personal/global scope. Team-scoped completed queues retain metadata-only projection; their classification/date fields follow the schema gate. Completed pagination preserves the selected status, and management recovery remains a separate role/capability check. Historical ownership rules remain unchanged.
