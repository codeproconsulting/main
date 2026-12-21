---
tags: [session, continuation, active]
---
# Session wall

Generated from `session-state.json` by `npm run session:status`. Edit that structured record, then regenerate this note. Human decisions and detailed history belong in [[Sessions/2026-12-21-lead-sheet]].

## Resume here

**Session:** 2026-12-21-lead-sheet

**Active feature:** CRM-LEAD-SHEET-01

**State:** completed

**Objective:** Accept the existing seven-column lead sheet unchanged on web and Staff, including original address and qualification, without requiring Espo IDs.

This feature is complete. On **continue**, start the next bounded session named in Exact next actions; preserve this feature's evidence and do not redo completed checks without a reason. Verify current files and drift before trusting the checkpoint.

## In scope

- Inspect the submitted spreadsheet locally in memory, validate the preset, support explicit batch choices and preserve the original fields through job staging, import, recovery and detail display.

## Out of scope

- No real upload, live import, Espo or Appwrite reads, deployment, analytics, applicant data in the vault or job recovery.

## Acceptance checks

| ID | Check | Status | Evidence or exact gap |
| --- | --- | --- | --- |
| MAP | Detect all seven fields and clean phone labels without country inference. | passed | Direct preset recognises all seven fields in any order, preserves originals and reports local numbers without guessing country codes. |
| DUP | Prove repeated uploads, change conflicts and owner checks do not overwrite leads. | passed | Tests cover repeated contacts, legacy phone labels, changed files, inactive owners, cross-source conflicts, replay after a status edit and no duplicate writes. |
| APPS | Use the preset in web and Staff and keep original address and education visible. | passed | Local Chromium and Expo Go accepted fictional sheets with counsellor selection. The emulator returned from the Android picker, validated and checked two contacts. Original sample bytes stayed intact. Address and last qualification are visible on authorised profiles. |
| VERIFY | Check the supplied format in memory and run the suites with synthetic values. | passed | In-memory review and profile comparison passed with no network calls on the supplied file. CRM typecheck, 1,203 tests and build passed. Staff lint, typecheck, 646 tests, both exports and Android 1.0.5 build 7 compatibility passed. Layout measured 7,651 controls in 434 views. |
| LIVE | Confirm staging and operator release on a disposable target. | passed | Dedicated ephemeral rehearsal staged on web, retried in Staff, requested one job, ran the real worker against a local fake HTTP target, reconciled, checked the assigned lead and education proposal and identified replay. No live release implied. |

## Exact next actions

1. Continue the lead workflow. Keep filtered lead search, paging and focus when returning from a detail. Make bulk changes reviewable and scoped to selected leads across web and Staff.
   Files: `app/admin/leads.tsx`, `app/admin/lead.tsx`, `../Proconsulting-App/src/BulkLeadUpdates.tsx`

2. Target acceptance is deferred. Confirm deployed web and worker version, storage limits, current writer state, backup and lock evidence before the first supervised pilot. Do not transfer the private file without approval.
   Files: `docs/LEAD-SHEET.md`, `deploy/CRM-DEPLOYMENT.md`

## Known risks and unfinished work

- Direct sheets have no stable external ID. Keep them distinct from the interrupted historical snapshot. Never import the same contact from Espo and a sheet without review.
- Live contact matching, production state and the signed physical device are unverified. Keep the legacy job separate and preserve its locks.

## Verification

- **passed**: `npm run typecheck` (2026-12-21T11:43:10.313Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-u3FXAp/typecheck.log`
- **passed**: `npm run test` (2026-12-21T11:44:16.682Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-u3FXAp/test.log`
- **passed**: `npm run build` (2026-12-21T11:44:24.847Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-u3FXAp/build.log`

Source inventory matches verified checkpoint: **yes**. Passing general checks does not automatically complete feature acceptance.

## External state

- **gitBranch**: Web checkpoint on crm-workspace. Upstream main fully contained, with unaccepted work kept off main. Staff 17bb8f2 pushed on main.
- **mobileDashboardDesign**: Use the single mobile guide. Light login with the original colour logo and bundled study-abroad illustration supersedes the prototype. The dashboard still respects appearance choice.
- **nativeSource**: Staff 17bb8f2 passed source checks, Android picker rehearsal and the build 7 compatibility guard. No OTA update sent.
- **emulatorControl**: Approved emulator only. Android API 36 confirmed restart with scoped synthetic work, Help with keyboard, scheduling and picker cancellation. See the 35-route Staff report.
- **production**: No deployment by this session. The last supplied CRM checkout was detached at 6456c0d. Earlier live anonymous checks showed core routes and some missing newer endpoints. Obtain the actual served revision and use [[06 Deployment]]. Ghost and Espo remain unchanged. Live PKR and schema acceptance are pending.
- **documentEmail**: Default off. Only synthetic worker and client verification. No deployment, provisioning, sender validation or customer contact.
- **dailyOperations**: Source and synthetic local checks only. Calendar and inbox links keep whitelisted filter values. No change to deployed versions, roles, schema or worker activation.
- **managementReports**: Local source and isolated checks only. Optional enquiry field support needs a coordinated upgrade and the new private template attribute. No flags, schema, message delivery or production releases changed.
- **pairedPreview**: Local fixtures only. Lost replies, denied access, case conflict, two distinct tasks, follow-ups, finance and reporting passed. Seven widths across six roles passed.
- **releaseBoundaries**: An internal EAS Android build completed on 17 December. The signed APK, original signer, preview runtime, staged digest and emulator 5 → 6 → 7 sequence passed. First attempt stopped on an absolute project path and was superseded by a clean archive. No OTA, public release, production write, import or iOS binary. See [[Changes/2026-12-17#Signed Staff and light sign-in]].
- **espo**: Local comparison and creation only on fictional data. No actual Espo or Appwrite calls. The reader is not scheduled. Operator handoff in docs/ESPO-ONGOING-SYNC.md.
- **leadSheet**: Local inspection and disposable worker rehearsal only. No real upload, Appwrite contact comparison, server change or release. Confirm live permissions, existing jobs, rollback, worker and physical pilot separately.

[[Feature Ledger]] · [[03 Implementation Status]] · [[05 Maintenance]]
