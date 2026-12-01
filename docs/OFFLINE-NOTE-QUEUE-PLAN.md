# MOB-39: durable native internal-note queue

Approved basis: the user's standalone native app and offline-support requirements, plus remaining offline edits in MOB-02. Build one connected queued-note workflow; existing read-only snapshots and all other mutation policies remain intact.

## Identity and permissions

Expose the current staff ID on authenticated mobile sign-in; old sessions without it cannot enable a durable queue and must sign in again. Bind encrypted note storage to that stable staff ID and CRM origin, never a name/email/token. A valid unexpired CRM-role session is required to read or change its queue. Queues survive session expiry/sign-out as encrypted pending work, but their text is hidden until the same account signs in again. Another account must not read, overwrite or sync them. Do not copy tokens into the queue.

Reuse server-issued note submission UUIDs and existing addNote idempotency. Server rechecks current staff and lead permissions for every attempt. Queuing creates no access grant; reassignment, deactivation, conflict or invalid payload moves work to review, never another lead or a fresh token. Never report local queuing as server delivery. No offline unversioned stage/assignment/finance/document edits in this feature.

## Durable storage

Use installed Expo SecureStore (SDK 58) with the existing device-only unlocked protection. Keep notes separate from disposable workspace cache; clearOffline must never delete unsent work. Bound the initial queue to five notes, each at most 5,000 characters. Chunk Unicode safely below native item limits. Publish an inactive storage bank completely before atomically selecting it; retain the previously published queue on failed writes. Read-back can confirm a lost manifest acknowledgement. Corrupt/inaccessible storage must fail closed without automatic deletion. Do not silently evict old notes for capacity or expiry.

A queued note is immutable and retains lead ID, submission ID, text and creation time. Deduplicate exact repeats; reject changed payload using the same submission ID. Persist attempted status before dispatch. Remove only after confirmed delivery or explicit user discard; uncertain delivery remains replayable with the same identity. A local removal failure after remote success must be safe to replay. Explain device storage/uninstall limits without promising data survives device loss.

## Native workflow and sync

Offer explicit queueing from an online-loaded enquiry with a server-issued token, including after connectivity loss or uncertain submission. Preserve unsaved edits until secure persistence is confirmed. Provide a native pending-notes view with status, explicit retry/sync and discard confirmation, background hiding, same-account recovery, capacity/storage errors and current session expiry handling. Clearing the workspace and signing out must explain pending notes are separate and preserved. Old-server sessions hide the capability gracefully.

Sync only in a foreground valid session after access is verified. Stop new sends on background/account/expiry changes; never race duplicate workers. Use existing idempotent note transport and preserve server errors. Review-required records do not auto-loop. Navigation/update/sign-out guards cover in-flight sync and nested drafts. No client data in docs or tests; all fixtures synthetic.

## Acceptance and gates

1. Identity projection and encrypted atomic storage: account/origin/expiry, Unicode/capacity, duplicate identity, read/write/manifest failures and durable restart/serialization.
2. Idempotent dispatch/recovery: lost replies, local remove failure, current access/conflict denial, foreground/expiry/account changes and no cross-account mutation.
3. Actual Router/native UI: queue/restart/retry/discard, draft/cache/account/background/update guards and old-server compatibility. CRM required checks, native typecheck/lint/tests and both exports.

No new native dependencies/config/runtime change intended. Deployment, Android tooling, physical-device acceptance, APK/OTA and provider actions remain deferred. SecureStore is not a backup; do not call this feature accepted after a storage helper alone.

## Storage and sync prerequisite checkpoint

Authenticated login now projects a stable staffId; authenticated GET identity returns only current staffId/role for dispatcher revalidation. Native Session keeps staffId optional so older sessions remain compatible and cannot open a durable queue until re-authentication. No schema or native configuration changed.

Native `queued-notes.ts` implements per-account/origin validation, five immutable queued records, Unicode-safe device-only SecureStore banks, integrity checks, manifest read-back after lost acknowledgements and non-destructive read/write failures. Workspace-cache keys are separate. Expired sessions cannot read notes, but same-account re-authentication can recover encrypted pending work. Old-bank cleanup is best effort after publication; no physical-erasure or backup guarantee is made.

`sync-queued-notes.ts` verifies server identity, persists attempted state before dispatch, retains stable IDs through lost replies/local removal failures, holds access/conflict/invalid records for review, and stops new sends when foreground/session checks fail. Single-worker protection avoids concurrent dispatch. Existing addNote continues current permission checks and deterministic deduplication.

Six targeted native storage/sync tests passed. These are mock-backed primitive tests, not a connected UI workflow. Queue controls, pending view, account/background/update guards and rendered acceptance remain unimplemented. Do not label the feature complete or publish this prerequisite alone.

## Connected native workflow

The native enquiry timeline now offers explicit device queueing with the original server-issued submission ID. Secure-store failure leaves its draft intact. A note transferred after uncertain direct delivery retains attempted status. Only confirmed local persistence clears the form; loading another note form requests a fresh server token and remounts the guarded enquiry form. Background completion updates the parent draft, avoiding a stuck sending state after the timeline unmounts.

Account and updates contains a native pending-note panel: per-account reads, explicit foreground sync, review/retry, guarded discard and background hiding. Workspace removal and sign-out preserve queued work. Global identity denial signs out locally; per-enquiry access/conflict/invalid errors remain held for review. Access-denied text remains hidden even when another attempt is allowed. Navigation, hardware back and update restart are blocked during writes. No background service or new native dependency was added.

Actual Expo Router checks in `/tmp/proconsulting-native-pending-notes.log` and `/tmp/proconsulting-native-pending-lifecycle.log` pass draft/storage failure, fresh form, separate cache removal, foreground/navigation/update guards, lost server reply, local removal failure, account isolation, cold recovery, background completion, access-review privacy, session expiry recovery, discard cancellation/stale confirmation and legacy-session hiding. Screenshots inspected at phone width. Earlier test-only failures assumed tabs were visible inside an enquiry, tried clicking a disabled tab and asserted before React committed a background update; assertions now follow actual navigation and lifecycle behavior. Lint also caught render-time clock/ref reads, which were replaced with lifecycle state.

Queue creation in this feature requires an already loaded online enquiry form; read-only saved enquiries do not yet offer cold-offline note creation. That remaining standalone/offline workflow must be tracked separately. Sync is explicitly requested while the app is open and always rechecks live identity/permissions. Physical-device and deployed delivery acceptance remain deferred.
