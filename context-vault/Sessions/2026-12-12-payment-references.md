# Customer payment references

Initial owner-only server service and source-only private collection schema are staged behind `CRM_PAYMENT_REFERENCES_ENABLED`, default off. Records contain a reference and status; no amount or payment processing. Create uses a deterministic ID; ambiguous writes retain locks. Status change uses versions and stores the latest reason in the private record. Audit activities omit reference and reason. Gated owner-only web and native lead interfaces are source-staged; per-version private history is source-staged. Target authorization, failure recovery and private schema remain unverified.

Synthetic test checks owner restriction, validation, duplicate form, stale version, revocation and audit privacy. No production data or infrastructure changed.

Read-only owner payment inspection is separately gated by `CRM_PAYMENT_REFERENCE_INSPECTION_ENABLED` and, for mobile, `CRM_MOBILE_PAYMENT_REFERENCE_INSPECTION_ENABLED`. It reads a single record and history version plus at most 100 lead activities. Evidence may be incomplete or stale and does not prove an earlier write has stopped. It never modifies records or releases locks; supervised recovery remains unfinished.

Native source now stores a minimal owner- and lead-bound attempt marker before a payment write, confirms secure storage, and restores read-only inspection after reopening. It does not store reference or reason in this marker. The marker clears only after a confirmed write; explicit supervised disposition and real-device lifecycle acceptance remain unfinished. Synthetic account, overwrite, lost acknowledgment, concurrency and restart interaction checks pass.

Follow-up source validates marker fields strictly, remounts the payment workspace on account or lead changes, and permits navigation after an uncertain attempt while keeping new payment writes blocked. Synthetic tests and typecheck/lint pass; physical device and supervised marker disposition remain pending.

The owner-only payment recovery queue is gated by `CRM_PAYMENT_RECOVERY_QUEUE_ENABLED`; native access additionally requires `CRM_MOBILE_PAYMENT_RECOVERY_QUEUE_ENABLED` and the existing mobile payment/inspection gates. The queue needs the source-defined activity event and payment-history state indexes, which are not provisioned. Results are bounded live evidence; overlapping or moving rows are possible. It never modifies records or releases locks.

Confirmed-write payment reconciliation is source-staged behind `CRM_PAYMENT_RECONCILIATION_ENABLED`, default off. It requires independently verified writer drain and exclusive maintenance, a private plan/journal and an active declared owner; human identity is not authenticated. It changes history/audit only and never releases locks. Absent writes, interrupted reconciliation and target acceptance remain unresolved; see `deploy/PAYMENT-RECONCILIATION.md`.

## Interrupted reconciliation recovery, 13 December

Added a separately gated supervised recovery path for an existing deterministic repair activity. Six synthetic tests pass, including lost acknowledgements after repair creation, history completion, source audit completion and repair completion, as well as mismatched evidence. It does not change payment records, release locks, clear mobile markers or authenticate the declared operator. Disposable-target tests, mobile marker disposition and deployed acceptance remain pending. Preserve W1 redesign changes while continuing.

## Inspection evidence, 13 December

Web and native owner-only inspection now expose the already-returned payment ID and matching audit IDs, events and states. A bounded scan explicitly warns when older entries may exist. Inspection remains read-only and does not clear the mobile marker, release locks or establish a write outcome. Focused web and native component tests pass; mobile typecheck, lint and full tests pass. Native source checkpoint is local. Actual device, disposable-target and deployment acceptance remain pending.

## Marker race and final audit identity

Native marker mark and clear share per-key in-process exclusion, and the active owner session is rechecked before deletion. A synthetic delayed deletion test verifies another mark cannot race it. This does not provide cross-process exclusion or resolve an unknown server outcome. The operator recovery now verifies final repair identity and writes confirmation when revisiting a completed repair. Seven reconciliation tests and eight focused mobile tests pass; mobile typecheck, lint and full tests passed. Device and disposable-target acceptance remain pending.


## Reviewed intent requirement · 14 December

The source-stage supervised reconciliation requires the operator’s independently reviewed intended status and intended reference for creation or status-change reason for later versions. It rejects a mismatch before journal or target writes. Eleven focused synthetic payment checks pass, including mismatches and interruption recovery. The plan contains sensitive evidence and must remain private. Existing mobile markers lack the original values, so the tool cannot prove original intent and must not be used where independent intent evidence is absent. Target, device, lock disposition and release acceptance remain pending.


## Native original-intent comparison · 14 December

Native source stores a SHA-256 intent digest alongside new owner- and lead-bound secure payment markers. The original reference or reason is not stored in that marker or sent to the inspection endpoint. On an uncertain attempt the owner can locally compare a candidate status and value; a match is not proof of server outcome, authenticated operator intent, writer drain or permission to retry, clear a marker or release locks. Legacy markers are retained and require independent evidence. Source uses a pure JavaScript hash dependency; no native module was added. Android bundle export passed. One unrelated offline-enquiry test failed in the first full run and passed individually and in the subsequent full run. The npm production dependency audit reports one low, one moderate and one high advisory in Expo dependency chains; assess separately before release. Device and target acceptance remain pending.


## Mobile dependency patch · 14 December

Updated the locked compatible patch releases for three transitive Expo dependencies flagged by npm audit. The subsequent production-dependency audit reported zero known vulnerabilities at this checkpoint. This does not establish device or release acceptance.


## Owner inspection comparison · 14 December

The existing owner-scoped read-only inspection response now includes the recorded status-change reason. Web and native source show the recorded reference and reason so an owner can compare the private server evidence with the intended change. The inspection remains no-store and role-gated. It does not establish whether a write can still arrive, authenticate an offline operator plan, clear a marker or release locks. Synthetic service, route and web component tests pass; target, browser and device acceptance remain pending.


## Native comparison of inspected evidence · 14 December

Native source compares a new device-bound intent digest with the currently visible server reference or change reason and the recorded status. Missing fields, older clients, a different payment, version drift and inconsistent current status produce an unavailable comparison; a mismatch is reported separately. Prior inspection evidence is cleared before requesting a refresh. A match is only a comparison, not confirmation, a disposition or permission to retry. No marker or lock is cleared. Target and device verification remain pending.


## Disposition trust boundary · 14 December

Source review confirms the native comparison is local: the inspection request explicitly removes `intentDigest`, and the supervised reconciliation command compares operator-supplied plan values rather than receiving an authenticated device attestation. The stored digest is an unkeyed SHA-256 comparison value, not a signature or proof of who entered an intent. A matching comparison therefore cannot establish writer drain, confirm an absent write, authorize marker deletion, or prove an authenticated operator approved the original attempt. Do not implement marker clearing based on this comparison alone. A complete disposition still needs a design that binds authenticated operator review to independently established maintenance and durable recovery evidence, followed by disposable-target and device checks.


## Authenticated owner review source · 14 December

Staged a separately gated owner-authenticated acknowledgement of an existing completed reconciliation on web and native. The server rechecks current access and exact payment, history, source audit and repair state before recording an idempotent activity; it does not store the private reference, reason or device digest in that activity. Both clients require an explicit review confirmation. Neither the review nor its response clears a device marker, releases a lock, proves device intent or verifies writer drain. Unconfirmed writes remain blocked for review. Payment-related activity events are now filtered from general web/native timelines for non-owner roles, preserving pagination over hidden events. Feature, schema, target, actual browser/device and distributed-lock acceptance remain pending; both new gates remain off.


## Server comparison of an owner-supplied fingerprint · 14 December

A separately gated mobile review may send the device marker fingerprint and creation submission ID to the authenticated server. The server recomputes the fingerprint from the configured dashboard origin, current owner and exact payment evidence. It records a matching comparison as a second owner-only activity without recording the original reference or reason. Existing no-fingerprint review records remain unchanged; same-ID retries reconcile the two activities independently. This is an authenticated owner declaration and a digest match, not device authentication, proof of writer drain, an absent-write decision or authorization to clear a marker or lock. The comparison gate remains off. Target, device, retention, distributed-write and release acceptance remain pending.


The native review also accepts a manually entered audit identifier when the bounded activity scan omits it; the server still checks the exact source and completed repair. Focused service and authenticated API tests, full web verification and native typecheck/lint/480 tests/both exports passed. Native commits `08c12d7` and `3997cff` are local. No target or device acceptance is implied.
