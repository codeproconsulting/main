---
tags: [session, continuation, active]
---
# Session wall

Generated from `session-state.json` by `npm run session:status`. Edit that structured record, then regenerate this note. Human decisions and detailed history belong in [[Sessions/2026-12-28-application-deadlines]].

## Resume here

**Session:** 2026-12-28-application-deadlines

**Active feature:** CRM-APPLICATION-DEADLINES-01

**State:** completed

**Objective:** Locate the right application and deadline in CRM and Staff, preserve return across case tools and refresh the schedule after confirmation.

This feature is complete. On **continue**, start the next bounded session named in Exact next actions; preserve this feature's evidence and do not redo completed checks without a reason. Verify current files and drift before trusting the checkpoint.

## In scope

- W047–W051 and M018. Scoped application filters, directory and case return, separate drafts and reviewer settings, checklist, tracking, linked tasks and Staff agenda refresh.

## Out of scope

- No schema change, import, delivery activation, production write, publishing or public website change.

## Acceptance checks

| ID | Check | Status | Evidence or exact gap |
| --- | --- | --- | --- |
| QUEUE | Apply stage and deadline filtering ahead of paging for current CRM and Staff clients. Handle unsupported queries, permissions and expiry. | passed | Stage and active time windows run before paging. API tests covered wrong owner, restricted scope, expired view, unavailable index and 403 with no fallback. Browser verified 28 overdue records across two pages. |
| RETURN | Distinguish two cases for an enquiry and return from linked workflows or a selected partner. | passed | The browser restored the selected row on page two and the chosen partner after one creation. Two courses for one enquiry stayed distinct on Android. ADB Back reopened the correct case and linked task. |
| TOOLS | Protect case drafts, keep reviewer and checklist changes independent and confirm the intended application. | passed | Browser checks covered template preview and cancellation, complete checklist, unavailable reviewer, protected withdrawal, multiline tracking and linked follow-up. Native tests blocked wrong case or version, unconfirmed tracking and mismatched tasks. |
| STAFF | Keep filters and context in memory, verify changes, update saved schedule after acknowledgement and handle older servers. | passed | Staff main 41110f03. API 36 paired preview confirmed case task creation, return and retained course after withdrawal in Today and Saved. Older contracts, refresh and private page search tested. No physical or signed-device claim. |
| VERIFY | Run feature, project, preview and compatibility checks. Keep local, signed and target evidence separate. | passed | Final npm run session:verify passed typecheck, 1,258 tests and build. preview:leads, preview:layout (476 views and 8,456 measurements) and preview:check passed. Staff typecheck, lint, 736 tests, both exports and Android preview 1.0.5 (7) compatibility passed. Earlier test-loader, authorization order, duplicate key, label and import issues resolved. |

## Exact next actions

1. Next source workflow after this requested Git checkpoint: W052–W054 and M019–M020. Compare manager and personal consultation credit by period and destination, drill into the dated session and return to the same report. Verify existing attribution and role rules before filling gaps. Use fictional cases. Keep release acceptance separate.
   Files: `app/admin/consultations.server.ts`, `app/admin/consultation-report.tsx`, `app/admin/my-consultations.tsx`, `../Proconsulting-App/src/ConsultationReport.tsx`, `../Proconsulting-App/src/PersonalConsultations.tsx`, `context-vault/Design/Mobile Dashboard Execution.md`, `context-vault/Web UI Redesign.md`

2. Operator follow-up. Use [[Hermes Production Activation]] to recheck the exact reviewed heads, preserve live settings and data, then verify the releases independently. Confirm both live headers, release jobs, unchanged replay and rollback state. This requires the VPS operator.
   Files: `context-vault/Hermes Production Activation.md`, `deploy/HERMES-CICD.md`, `deploy/DELIVERY.md`

3. Target acceptance is deferred. Confirm deployed web and worker version, storage limits, current writer state, backup and lock evidence before the first supervised pilot. Do not transfer the private file without approval.
   Files: `docs/LEAD-SHEET.md`, `deploy/CRM-DEPLOYMENT.md`

## Known risks and unfinished work

- Verify target case-stage, owner, lead, deadline and task ordering queries on staging and verify a signed Staff pilot before promotion. Authenticated pushes and GitHub signing-key recognition are distinct.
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

- **passed**: `npm run typecheck` (2026-12-29T00:09:33.293Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-mdfX8u/typecheck.log`
- **passed**: `npm run test` (2026-12-29T00:10:52.334Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-mdfX8u/test.log`
- **passed**: `npm run build` (2026-12-29T00:11:00.953Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-mdfX8u/build.log`

Source inventory matches verified checkpoint: **yes**. Passing general checks does not automatically complete feature acceptance.

## External state

- **gitBranch**: CRM source on crm-workspace. Website main 293c5689 and CRM production 67e9ae43 are separate reviewed revisions. Staff uses its own main.
- **mobileDashboardDesign**: Use the single mobile guide. Light login with the original colour logo and bundled study-abroad illustration supersedes the prototype. The dashboard still respects appearance choice.
- **nativeSource**: Staff main 41110f03 was pushed and read back with the requested SSH identity. Local signatures verified. No OTA, APK or iOS release was sent.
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
- **overduePreview**: a181a103 passed hosted run 52272628717 verify, identity and rehearsal. Release skipped.
- **appointmentAgenda**: CRM workspace 991e2b94 passed hosted run 52341861624. Staff f6590a7b pushed. Release skipped.
- **applicationDeadlines**: Local acceptance complete. No production promotion, target query proof, signed pilot, schema change, worker or import. The GitHub signing badge requires separate signing-key recognition.

[[Feature Ledger]] · [[03 Implementation Status]] · [[05 Maintenance]]
