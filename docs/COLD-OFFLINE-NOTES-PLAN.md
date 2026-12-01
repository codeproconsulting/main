# MOB-40: notes from saved enquiries after offline restart

Approved basis: remaining standalone/offline mobile workflow after MOB-39. Reuse its queue, permissions, pending panel and explicit foreground sync. No offline stage/assignment/finance/document editing or private contact/history cache.

## Cached forms

An opt-in authenticated workspace projection returns one server-issued submission UUID for each of its at-most-25 visible enquiry summaries, bound to current staff ID and a finite server expiry. These UUIDs are idempotency identifiers, not access grants. The native snapshot allowlists and clamps this metadata to its own expiry and session; actor mismatch, invalid IDs, duplicates, foreign enquiries or expired metadata disable saved-note forms. Existing servers/caches without it remain read-only. Drop optional form metadata first if snapshot capacity would otherwise be exceeded.

Offer a native saved-enquiry note form while the snapshot and session are valid, including after cold offline restore. It shows only the already cached summary, not a full enquiry/contact/history. Local queueing is explicit and keeps the text until durable persistence confirms. Background hides the form, expiry/account changes remove it, and navigation/update guards protect drafts and writes. No network request is needed to compose or queue. Sending still uses live identity and current addNote permissions.

## Token consumption and crash ordering

Consume a cached UUID atomically with its queued note in the same SecureStore publication. Retain a bounded set of consumed UUIDs after successful delivery or explicit discard; these actions must never make a cached form reusable. Exact replay of a still-pending note is idempotent, but another payload or a previously consumed/completed form is rejected. Refresh online for a new form; do not mint a fresh retry identity on-device.

Compact consumed UUIDs only after a verified fresh online workspace has been fully saved, retaining any IDs present in that new cache. Never prune from wall-clock expiry alone. Before cache publication, failures retain the old consumed set. After successful cache publication, older forms are no longer restorable, so compaction is safe. Refresh must not race an open saved-note form. Keep pending notes untouched during compaction. A crash between queue publication and UI/cache updates must still leave the old token consumed.

Queue storage evolves to version 2 with a consumed-token set, reading legacy version 1 without data loss. Unknown formats fail closed. Older queue clients cannot read version 2; do not publish or roll back incompatible client source without acceptance. Both formats stay encrypted and separate from disposable workspace cache. Existing five-note capacity remains; consumed-token history is also bounded and never silently evicted.

## Acceptance

- Scoped opt-in API projection, no extra applicant fields, actor/expiry/ID/cache allowlisting and legacy/capacity compatibility.
- Atomic consumed-token history, version-1 migration, retry/delivery/discard preservation, non-destructive failures, and cache-publication-before-compaction ordering.
- Actual Router cold offline compose/queue/restart, used-form denial, draft/background/expiry/account/update guards, and current-permission sync. General CRM checks and native typecheck/lint/tests/both exports.

No new schema, provider, native dependency/config/runtime, deployment, Android tooling, physical-device acceptance or APK/OTA publication. Do not call metadata or a storage helper alone the completed workflow.
