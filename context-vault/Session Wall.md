---
tags: [session, continuation, active]
---
# Session wall

Generated from `session-state.json` by `npm run session:status`. Edit that structured record, then regenerate this note. Human decisions and detailed history belong in [[Sessions/2026-12-28-overdue-preview]].

## Resume here

**Session:** 2026-12-28-overdue-preview

**Active feature:** CRM-OVERDUE-PREVIEW-01

**State:** completed

**Objective:** Review a page of overdue follow-ups, open the selected work and return to the same preview and inbox on CRM and Staff.

This feature is complete. On **continue**, start the next bounded session named in Exact next actions; preserve this feature's evidence and do not redo completed checks without a reason. Verify current files and drift before trusting the checkpoint.

## In scope

- W043 and the overdue preview within M015, scoped access and recovery, mobile and web navigation.

## Out of scope

- No scheduled sends, new delivery channels, worker changes, schema changes, import, production promotion or mobile publication.

## Acceptance checks

| ID | Check | Status | Evidence or exact gap |
| --- | --- | --- | --- |
| WEB | Review current overdue work from an older inbox page, then resume the selected page after visiting a task or enquiry. | passed | Desktop and narrow Chromium exercised overdue page two, return to the row, confirmed completion, changed page status and original older unread list. Task and owning enquiry paths are allowlisted. |
| STAFF | Keep the Staff preview, page and navigation after editing, handle stale sessions, failures and empty results. | passed | Android API 36 exercised the older inbox, page two, task open, Back, completion and return. Six complete compact rows fit on the tested screen. Component tests cover read retry, moved rows, denial and empty pages. |
| SCOPE | Preserve personal and delegated access. Keep preview visits read-only and settings separate. | passed | Personal read verifies current account, team and role, linked enquiry, task and delegation. Explicit preference only. No send or acknowledgement on viewing. |
| VERIFY | Pass the CRM checks, browser and mobile workflow, compatibility and both local exports. | passed | CRM typecheck, 1,256 tests, build, lead and paired browser checks passed. Chromium network suspension interrupted the first layout pass. Recovery passed all 476 views and 8,400 controls. Staff typecheck, lint, 715 tests, compatibility and both local exports passed. |

## Exact next actions

1. Continue the same daily workflow into W044–W046 and M016–M017. Preserve appointment list, day and scope on return. Keep saved agenda searches, chronology and expiry clear. Use an isolated role and synthetic bookings. Retain the aggregate preflight, reviewed staging candidate and signed-client checks before rollout.
   Files: `app/admin/work.tsx`, `app/admin/appointment-week.tsx`, `app/admin/work-navigation.ts`, `../Proconsulting-App/src/SavedAgenda.tsx`, `../Proconsulting-App/src/Appointments.tsx`, `../Proconsulting-App/src/AppointmentWeek.tsx`

2. Operator follow-up. Use [[Hermes Production Activation]] to recheck the exact reviewed heads, preserve live settings and data, then verify the releases independently. Confirm both live headers, release jobs, unchanged replay and rollback state. This requires the VPS operator.
   Files: `context-vault/Hermes Production Activation.md`, `deploy/HERMES-CICD.md`, `deploy/DELIVERY.md`

3. Target acceptance is deferred. Confirm deployed web and worker version, storage limits, current writer state, backup and lock evidence before the first supervised pilot. Do not transfer the private file without approval.
   Files: `docs/LEAD-SHEET.md`, `deploy/CRM-DEPLOYMENT.md`

## Known risks and unfinished work

- Never pull into an active checkout. Confirm the true live intake, drain writes and preserve the real private store. Historical Git copies need separate owner remediation. Keep the prior public tag local.
- Direct sheets have no stable external ID. Keep them distinct from the interrupted historical snapshot. Never import the same contact from Espo and a sheet without review.
- Live contact matching, production state and the signed physical device are unverified. Keep the legacy job separate and preserve its locks.
- Search must remain transient and scoped to current access. Do not restore pending changes, cache private searches on disk or retry uncertain writes.
- A new task belongs to the existing active owner. It must not overwrite a manually entered next date or send customer communications.
- View names need an additive optional attribute before enabling that capability on the target. Keep existing unnamed filters readable on rollback.
- Matching contact keys can mean a shared contact. Never infer identity or merge automatically. No new lead until the reviewed choices are current. Offline work and the target release remain separate.
- Verify the target Appwrite date shape, range queries, indexes and access before promoting reminders. A signed preview with retained access and drafts remains a separate rollout check.
- Task totals use the current date-filter capability. Run the read-only follow-up preflight in staging and confirm roles, filters and the signed client before rollout.

## Verification

- **passed**: `npm run typecheck` (2026-12-28T09:56:57.176Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-LiIkvo/typecheck.log`
- **passed**: `npm run test` (2026-12-28T09:58:06.162Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-LiIkvo/test.log`
- **passed**: `npm run build` (2026-12-28T09:58:14.119Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-LiIkvo/build.log`

Source inventory matches verified checkpoint: **yes**. Passing general checks does not automatically complete feature acceptance.

## External state

- **gitBranch**: CRM source on crm-workspace. Website main 293c5689 and CRM production 67e9ae43 are separate reviewed revisions. Staff uses its own main.
- **mobileDashboardDesign**: Use the single mobile guide. Light login with the original colour logo and bundled study-abroad illustration supersedes the prototype. The dashboard still respects appearance choice.
- **nativeSource**: Staff main 216f5d6d pushed. Android 1.0.5 (7) preview compatibility check passed. No new signed binary or update sent.
- **emulatorControl**: Approved emulator only. Android API 36 confirmed restart with scoped synthetic work, Help with keyboard, scheduling and picker cancellation. See the 35-route Staff report.
- **production**: No traffic change by this session. The website and CRM login responded with HTTP 200. Both delivery endpoints returned 404 with no live revision confirmed. The last operator report described a detached CRM. Preserve its local notes and discover current target state on the VPS.
- **documentEmail**: Default off. Only synthetic worker and client verification. No deployment, provisioning, sender validation or customer contact.
- **dailyOperations**: Source and synthetic local checks only. Calendar and inbox links keep whitelisted filter values. No change to deployed versions, roles, schema or worker activation.
- **managementReports**: Local source and isolated checks only. Optional enquiry field support needs a coordinated upgrade and the new private template attribute. No flags, schema, message delivery or production releases changed.
- **pairedPreview**: Local fixtures only. Lost replies, denied access, case conflict, two distinct tasks, follow-ups, finance and reporting passed. Seven widths across six roles passed.
- **releaseBoundaries**: An internal EAS Android build completed on 17 December. The signed APK, original signer, preview runtime, staged digest and emulator 5 → 6 → 7 sequence passed. First attempt stopped on an absolute project path and was superseded by a clean archive. No OTA, public release, production write, import or iOS binary. See [[Changes/2026-12-17#Signed Staff and light sign-in]].
- **espo**: Local comparison and creation only on fictional data. No actual Espo or Appwrite calls. The reader is not scheduled. Operator handoff in docs/ESPO-ONGOING-SYNC.md.
- **leadSheet**: Local inspection and disposable worker rehearsal only. No real upload, Appwrite contact comparison, server change or release. Confirm live permissions, existing jobs, rollback, worker and physical pilot separately.
- **leadContinuity**: Verified locally with synthetic data on 22 December. Use docs/LEAD-WORKSPACE.md for a release pilot.
- **selectedFollowUps**: Paired Android and browser verified the same fictional tasks. Target switches, worker notifications and device acceptance pending.
- **privateViews**: Paired web and Expo Go verified against isolated data. View names require the optional lead_views field and capability. No live change.
- **enquiryReview**: Local web and Staff acceptance passed using fictional records. Target and signed-device pilot remain open.
- **delivery**: Website main 293c5689 and CRM production 67e9ae43 passed GitHub verification and Ubuntu rehearsal. The CRM workspace also passed signed identity verification. Both production jobs skipped release. The one-time VPS installation and independent live checks remain with the operator.
- **enquiryReminders**: CRM workspace ec638a09 and Staff main 91f36c4 pushed. Local checks passed. No feature promotion, publication or live data changes.
- **followUpTotals**: CRM 12ac1e6c and Staff fb8b2046 pushed. Hosted CRM run 52246827544 passed verification, identity and rehearsal. Release skipped.
- **followUpReturn**: CRM 5d9f7584 and Staff c82f905f pushed. Hosted CRM run 52258719639 timed out while reopening an enquiry. The version-aware fix and the original scenario passed locally in this checkpoint.
- **reminderInbox**: CRM 5a140109 and Staff a49986cc pushed. Hosted run 52269058592 passed verify, identity and rehearsal. Release skipped.
- **overduePreview**: Local web and Staff checks passed. Live target, signed phone and channel delivery remain separate.

[[Feature Ledger]] · [[03 Implementation Status]] · [[05 Maintenance]]
