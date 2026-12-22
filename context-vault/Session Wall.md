---
tags: [session, continuation, active]
---
# Session wall

Generated from `session-state.json` by `npm run session:status`. Edit that structured record, then regenerate this note. Human decisions and detailed history belong in [[Sessions/2026-12-22-selected-follow-ups]].

## Resume here

**Session:** 2026-12-22-selected-follow-ups

**Active feature:** CRM-LEAD-FOLLOW-UP-BATCH-01

**State:** completed

**Objective:** Schedule follow-ups for the current selection on web and Staff

This feature is complete. On **continue**, start the next bounded session named in Exact next actions; preserve this feature's evidence and do not redo completed checks without a reason. Verify current files and drift before trusting the checkpoint.

## In scope

- Schedule follow-ups for the current selection on web and Staff

## Out of scope

- Production deployment, CRM data operations, historical import, new native libraries or publishing an update.

## Acceptance checks

| ID | Check | Status | Evidence or exact gap |
| --- | --- | --- | --- |
| WEB | Use page two and a mixed set, confirm eligible names and due time, return to the same results and see new tasks. | passed | Chrome page two, mixed selection, PKT, Keep editing, Back, no replay, both names and references on web. |
| API | Enforce capability, view membership, assignment, auxiliary filters, version, actor, idempotency and per-record outcomes. Retain older clients. | passed | Server tests and the paired client exercised access, version, tag/intake, conflicts, valid dates, unchanged tasks, reminder offsets and retries. |
| STAFF | Use the native PKT picker and review. Protect against double submit, interruptions and ambiguous replies. Keep legacy scheduling available on older servers. | passed | Android emulator scheduled two, excluded one and showed both in Tasks. Component tests cover interruption, lost reply, denied access, fallbacks and offline label suppression. |
| CHECK | Verify browser and Staff integration, layout, repository tests, exports and Android update compatibility locally. | passed | CRM typecheck, 1209 tests and build, lead and paired previews, 434 layout views. Staff typecheck, lint, 655 tests, both exports and Android 1.0.5 (7) native guard passed. |

## Exact next actions

1. Give private saved lead views clear names, supported-filter previews, reliable apply and confirmed removal on web and Staff.
   Files: `app/admin/lead-views.server.ts`, `app/admin/leads.tsx`, `../Proconsulting-App/src/SavedLeadViews.tsx`

2. Target acceptance is deferred. Confirm deployed web and worker version, storage limits, current writer state, backup and lock evidence before the first supervised pilot. Do not transfer the private file without approval.
   Files: `docs/LEAD-SHEET.md`, `deploy/CRM-DEPLOYMENT.md`

## Known risks and unfinished work

- Direct sheets have no stable external ID. Keep them distinct from the interrupted historical snapshot. Never import the same contact from Espo and a sheet without review.
- Live contact matching, production state and the signed physical device are unverified. Keep the legacy job separate and preserve its locks.
- Search must remain transient and scoped to current access. Do not restore pending changes, cache private searches on disk or retry uncertain writes.
- A new task belongs to the existing active owner. It must not overwrite a manually entered next date or send customer communications.

## Verification

- **passed**: `npm run typecheck` (2026-12-22T15:15:32.154Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-S8fK5N/typecheck.log`
- **passed**: `npm run test` (2026-12-22T15:16:39.711Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-S8fK5N/test.log`
- **passed**: `npm run build` (2026-12-22T15:16:47.226Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-S8fK5N/build.log`

Source inventory matches verified checkpoint: **yes**. Passing general checks does not automatically complete feature acceptance.

## External state

- **gitBranch**: CRM crm-workspace contains origin/main plus staged modules. Staff main 9a84613 pushed and matched upstream.
- **mobileDashboardDesign**: Use the single mobile guide. Light login with the original colour logo and bundled study-abroad illustration supersedes the prototype. The dashboard still respects appearance choice.
- **nativeSource**: Staff main 9a84613 matched the Staff 1.0.5 (7) preview native baseline. Bundle exports and local Android checks passed. No OTA published.
- **emulatorControl**: Approved emulator only. Android API 36 confirmed restart with scoped synthetic work, Help with keyboard, scheduling and picker cancellation. See the 35-route Staff report.
- **production**: No deployment by this session. The last supplied CRM checkout was detached at 6456c0d. Earlier live anonymous checks showed core routes and some missing newer endpoints. Obtain the actual served revision and use [[06 Deployment]]. Ghost and Espo remain unchanged. Live PKR and schema acceptance are pending.
- **documentEmail**: Default off. Only synthetic worker and client verification. No deployment, provisioning, sender validation or customer contact.
- **dailyOperations**: Source and synthetic local checks only. Calendar and inbox links keep whitelisted filter values. No change to deployed versions, roles, schema or worker activation.
- **managementReports**: Local source and isolated checks only. Optional enquiry field support needs a coordinated upgrade and the new private template attribute. No flags, schema, message delivery or production releases changed.
- **pairedPreview**: Local fixtures only. Lost replies, denied access, case conflict, two distinct tasks, follow-ups, finance and reporting passed. Seven widths across six roles passed.
- **releaseBoundaries**: An internal EAS Android build completed on 17 December. The signed APK, original signer, preview runtime, staged digest and emulator 5 → 6 → 7 sequence passed. First attempt stopped on an absolute project path and was superseded by a clean archive. No OTA, public release, production write, import or iOS binary. See [[Changes/2026-12-17#Signed Staff and light sign-in]].
- **espo**: Local comparison and creation only on fictional data. No actual Espo or Appwrite calls. The reader is not scheduled. Operator handoff in docs/ESPO-ONGOING-SYNC.md.
- **leadSheet**: Local inspection and disposable worker rehearsal only. No real upload, Appwrite contact comparison, server change or release. Confirm live permissions, existing jobs, rollback, worker and physical pilot separately.
- **leadContinuity**: Verified locally with synthetic data on 22 December. Use docs/LEAD-WORKSPACE.md for a release pilot.
- **selectedFollowUps**: Paired Android and browser verified the same fictional tasks. Target switches, worker notifications and device acceptance pending.

[[Feature Ledger]] · [[03 Implementation Status]] · [[05 Maintenance]]
