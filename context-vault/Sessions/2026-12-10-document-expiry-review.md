# Document expiry review

Default-off source stages a live web/native list of expired documents and those expiring within 30 elapsed days, shown in Pakistan time. Global management can review the global queue; counselors query only their current owned enquiries. Each candidate rechecks staff and lead access under the existing locks, excludes superseded document versions, and exposes only category, expiry day, state and scoped enquiry/document identifiers. The flow opens the existing enquiry documents workspace; it does not send messages. Restricted team managers are not yet supported.

Counselor scanning is bounded to 5,000 owned enquiries with document query batches of 50 and at most four concurrent batches. Results can change between pages, invalid expiry values are not reported, and filtered pages can stop with a visible limited warning. Existing version-chain, lead-owner and expiry indexes are prerequisites; actual target query and capacity must be verified. Six synthetic service tests cover own/foreign scope, replaced records, pagination, bounded scope, revocation and reassignment. Mobile API and native rendered pagination/retry checks pass; native typecheck/lint/370 tests pass, native `04b6e45` local only. Rendered web, real multiprocess races, target schema/load, device and deployment remain pending. No infrastructure or provider action.

11 December continuation: authenticated web loader and rendered link/pagination checks pass; no-store is set on the web response. Restricted team-manager scope and actual target/multiprocess/device acceptance remain pending.

Integrity continuation: a candidate's immediate replacement links are checked against existing same-enquiry, same-category documents before the record is hidden as superseded. Missing or cross-enquiry links now fail visibly for reconciliation. Focused synthetic integrity, web loader and rendered tests pass; this adds target reads and does not replace a full document-chain audit.

11 December team continuation: separately gated active-team scope is now staged for web and native. Web opens the existing scoped document review. Native team users receive a read-only queue with enquiry name/category/expiry and a counselor/CRM handoff; native team document review actions remain unfinished. The service rechecks staff, team status and enquiry membership and does not scan other teams' document candidates. Synthetic team, role-change, inactive-team, authenticated web/mobile and native component checks pass. Native `3c1140f` is local only; target query/load, real races, browser/device and release remain pending.

Team metadata continuation: separately gated native team status/expiry editing now reuses the versioned document review service. It rechecks current staff, active team, enquiry scope, prior expiry and review version, and rejects replaced or broken-linked documents. The app preserves a draft through background access rechecks and freezes uncertain writes; this changes metadata and does not verify document contents. Synthetic scope, flag, stale version, broken/replaced link, lost acknowledgement and native lifecycle checks pass. Native typecheck/lint/373 tests pass; native `8e5594c` is local only. Real target and multiprocess race, physical-device and deployment acceptance remain pending.

## 11 December — private continuation and recovery

Implemented encrypted, one-hour staff/role/team-bound review cursors so a page containing only hidden or superseded records can advance without returning their identifiers. Each page rechecks current access; the list remains a live scan. Native has an explicit restart after a stale page; web shows a restart link when the cursor is invalid or expired. Synthetic service checks cover empty hidden pages, tampering and another staff member; native interaction covers restart. Browser, device, target query and multiprocess race acceptance remain pending; no deployment or flag activation occurred.

## 11 December — team mobile list accessibility

The team-only mobile workspace presents document review inside a fixed-height panel. Its list now scrolls independently, including the pager and edit controls, while the general workspace retains its existing parent scrolling. Six synthetic interaction checks, native typecheck and lint passed. Actual screen rendering, full workspace lifecycle and physical-device acceptance remain open; no deployment or OTA publication.

## 11 December — separate-process access contention

A local synthetic HTTP Appwrite model and two isolated Node processes exercise actual review, document-version linking and staff-access revocation services with production-mode locks. Replacement and revocation each return a conflict while review holds the applicable lock; after review, replacement and revocation succeed and later stale review is denied. The test confirms final synthetic documents and released locks. Seventeen targeted tests pass. This does not verify real Appwrite atomicity, enquiry reassignment races, crash recovery, native workspace lifecycle, browser or device acceptance. No infrastructure or production data was used.

## 11 December — reassignment contention

The separate-process synthetic HTTP test now exercises the real lead handoff service alongside team document review. A concurrent handoff fails on the held enquiry lock; after review completes, handoff succeeds and the former counselor is denied. The existing team manager can still review because the lead remains in that team; ownership and team are separate fields. CRM verifier typecheck/tests/build pass. Real Appwrite lock behavior, full native workspace lifecycle and authenticated browser/device acceptance remain open. Next implement scoped native preview of team documents, with fresh authorization and temporary-copy cleanup, so managers can inspect content before editing metadata.

## 11 December — native team document preview

Staged a separate default-off mobile team preview: current staff/team/lead scope, expiry window, scan marker and current version are checked before private download; only supported MIME is projected. The native screen verifies the current page and version after download, guards edits/navigation while handling a temporary copy, and removes its copy on return from the device viewer. Viewer applications may retain their own copies. Service and authenticated HTTP tests, native interaction tests, typecheck and lint pass; real Appwrite/scanner, full workspace background/copy-failure handling and device acceptance remain pending. No deployment, flag activation or OTA.

## 11 December — preview cleanup interruption

Native preview now retains the cleanup action if deleting its temporary copy fails during an access denial; it invokes the denial handler after the user successfully retries removal. Synthetic tests cover late download after background, abort, changed access, cleanup failure/retry and denial. Native typecheck/lint and 382 tests and CRM verifier typecheck/tests/build pass; mobile commit 72ae545 is local. Forced unmount and integrated workspace behavior, real device/viewer and target acceptance remain open. External viewer copies cannot be revoked.

## 11 December — leftover preview recovery

A separately identified leftover team-preview cache file now produces an explicit removal action on a later preview attempt, including retry if deletion fails; editing/navigation remains guarded until cleanup. The removal only addresses the app-owned copy and cannot revoke copies held by an external viewer. Native typecheck/lint and 13 focused tests pass; the full 383-test native suite passed before the final guard and one additional focused helper test. CRM verifier passed. Full workspace forced-unmount, real device and target acceptance remain pending. Native commit 70c6270 is local only.

## 11 December — cross-session preview isolation

Before the first team preview of a new authenticated session, the app clears its isolated team-preview cache, including documents the new staff member cannot access; failure stops preview and can be retried. A single in-flight team download guard prevents an earlier session download racing that cleanup. Cleanup occurs on the next preview or app initialization, not guaranteed at sign-out, and external viewer copies cannot be removed. Native typecheck/lint and 16 focused checks pass; 386 native tests passed before the final in-flight guard. CRM verifier passed. Actual workspace, device and target acceptance remain pending. Native commits 4ae94b3 and 46495aa are local.

## 11 December — combined navigation guard

A synthetic shell renders the real native review, preview and navigation-guard components together. It verifies an open temporary copy blocks navigation, cleanup restores the unsaved-edit confirmation, and cancelling that confirmation preserves the draft. Native typecheck/lint/388 tests and CRM verifier passed; mobile test commit afb9c37 is local. The synthetic shell is not NativeWorkspace: forced session expiry, real device/viewer and target acceptance remain pending. The next independent source focus is the approved duplicate survivor/field-conflict workflow; this feature is not marked complete.
