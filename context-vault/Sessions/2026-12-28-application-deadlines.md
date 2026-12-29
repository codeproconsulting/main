# Application deadlines and case return

[[../Feature Ledger]] · [[../Session Wall]] · [[2026-12-28-appointment-agenda]]

## Scope

W047–W049 and M018. Find a case by stage and deadline across pages, recognise two cases for one enquiry, return from a linked workflow and reflect confirmed changes in the agenda. Keep directory, checklist, reviewer and notification actions separate. Preserve older clients and avoid live writes.

## 29 December · Implementation and checks

The connected case work includes W050 and W051. The CRM and current Staff client apply stage and deadline conditions before paging. One-hour windows preserve their anchor, and the restricted queue keeps its cursor. Staff search is explicitly page-only. Unflagged clients keep their old response. The personal agenda can fall back to a limited read if a stage index is unavailable. Denied access fails closed.

The directory, selected case, filtered list, related enquiry and linked task use validated return paths. Staff opens one tool at a time. Case creation checks the selected enquiry and a submission identifier. Review precedes a stage or case detail change. Reviewer choices, checklist application and case tracking use distinct confirmations. Task and tracking receipts are checked before presenting success. Today and Saved refetch confirmed changes.

The initial navigation import failed in the direct test environment. The test now uses the existing Vite loader. An access test exposed a lookup before the expected denial. The early permission check now runs first. The Android preview exposed repeated sibling keys and a crowded reminder panel. The final picker mounts just the chosen tool, with distinct keys and two reminder choices. A backgrounding test was updated to use the refresh label for an already loaded checklist, and a duplicate import lint warning was removed.

The final local run passed 1,258 CRM tests, typecheck, build, browser workflows, 476 layout views and shared preview. Staff typecheck, lint, 736 tests and Android and iOS exports passed. Preview compatibility matched Android 1.0.5 (7). The fictional API 36 preview exercised checklist cancellation, scoped deadlines, an unavailable reviewer, discard confirmation, withdrawal, saved refresh and opening and returning from a newly scheduled task. The original applicant label survives the save in a component test. Staff source `41110f03` was confirmed on its main branch. See [[../Changes/2026-12-29]].

## External boundary

The existing target needs its own case-stage and due-time query checks and signed-device pilot. No public release, import, schema work, data transfer, worker activation, OTA or binary publication occurred. [[../Session Wall]] owns the next action.
