---
tags: [session, continuation, active]
---
# Session wall

Generated from `session-state.json` by `npm run session:status`. Edit that structured record, then regenerate this note. Human decisions and detailed history belong in [[Sessions/2026-12-29-cohort-readiness]].

## Resume here

**Session:** 2026-12-29-cohort-readiness

**Active feature:** CRM-COHORT-READINESS-01

**State:** completed

**Objective:** Compare enquiry creation cohorts, current applications and document gaps across web and Staff. Share only the selected, complete figures after a fresh permission check.

This feature is complete. On **continue**, start the next bounded session named in Exact next actions; preserve this feature's evidence and do not redo completed checks without a reason. Verify current files and drift before trusting the checkpoint.

## In scope

- W060–W062 and M027–M029. Coverage, application counts, checklist evidence, navigation and exact CSV selection.

## Out of scope

- No schema change, import, delivery activation, production write, publishing or public website change.

## Acceptance checks

| ID | Check | Status | Evidence or exact gap |
| --- | --- | --- | --- |
| CONVERSION | Make UTC enquiry denominators, current stage, sources, campaign remainders, excluded rows and unavailable rates explicit. | passed | Matched 8 of 29 at three months, 30 included at six, campaign privacy, top groups, overflow and complete-only rates on web and Staff. |
| APPLICATIONS | Count each enquiry once regardless of number of cases. Reconcile case stages and separate unknown enrolment from confirmed outcomes. | passed | Counted 27 cases on 26 enquiries and one enrolled enquiry despite two enrolled cases. Unknown outcome excluded from 28 known. |
| DOCUMENTS | Preserve page scope, checklist state, missing or unknown evidence and Previous. Never infer readiness from absent requirements. | passed | Two readiness pages checked. Android Back and web checklist return restored the selected application. Missing, superseded, invalid and over-limit evidence stayed unassessed or incomplete. |
| SHARE | Reject stale or incomplete shares and out-of-scope rows. Retain compatibility with older clients without granting new permissions. | passed | Server change and duplicate selectors returned 409 and 400. Checked team scope, confirmed page-only selection, old-server read-only behaviour, denied, stale and delayed confirmations. |
| CHECKS | Verify services, real isolated web navigation, Staff interactions, emulator, builds, checks and the preceding delivery status. | passed | CRM 1,281 tests, typecheck, build and three previews including 476 layout views passed. Staff 757 tests, lint, typecheck, both bundles, preview build 7 compatibility and Android emulator passed. Prior correction CI passed. |

## Exact next actions

1. Implement W072–W074 and M031–M033 as one settings workflow. Protect proposed checklist, message and field changes through validation, review, cancellation and stale versions. Check the preceding source run independently.
   Files: `app/admin/checklist-templates.tsx`, `app/admin/message-templates.tsx`, `app/admin/custom-field-settings.tsx`, `app/admin/mobile-api.ts`, `../Proconsulting-App/src/ChecklistTemplateSettings.tsx`, `../Proconsulting-App/src/MessageTemplateSettings.tsx`, `../Proconsulting-App/src/CustomFieldSettings.tsx`

2. Operator follow-up. Use [[Hermes Production Activation]] to recheck the exact reviewed heads, preserve live settings and data, then verify the releases independently. Confirm both live headers, release jobs, unchanged replay and rollback state. This requires the VPS operator.
   Files: `context-vault/Hermes Production Activation.md`, `deploy/HERMES-CICD.md`, `deploy/DELIVERY.md`

3. Target acceptance is deferred. Confirm deployed web and worker version, storage limits, current writer state, backup and lock evidence before the first supervised pilot. Do not transfer the private file without approval.
   Files: `docs/LEAD-SHEET.md`, `deploy/CRM-DEPLOYMENT.md`

## Known risks and unfinished work

- Check each cohort and readiness flag, Appwrite indexes, latency, trusted CSV recipients and signed handset separately. Unversioned clients retain existing CSV behaviour.
- Verify owner and age query ordering, filtered team access, stage availability and earlier app compatibility in staging. Signed pilot and production delivery are separate.
- Confirm enabled projection and loss controls, full query forwarding and live Appwrite filters in staging. Older Staff APIs cannot compare aggregate snapshots. The signed pilot remains separate.
- Management and personal totals use different eligibility. Verify Appwrite filters, limits, current ownership and private CSV routes in staging. Keep personal summary and export controls separately gated. No signed handset or rollout evidence.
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

- **passed**: `npm run typecheck` (2026-12-29T06:39:48.836Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-alW5tP/typecheck.log`
- **passed**: `npm run test` (2026-12-29T06:41:03.821Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-alW5tP/test.log`
- **passed**: `npm run build` (2026-12-29T06:41:12.199Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-alW5tP/build.log`

Source inventory matches verified checkpoint: **yes**. Passing general checks does not automatically complete feature acceptance.

## External state

- **gitBranch**: CRM source on crm-workspace. Website main 293c5689 and CRM production 67e9ae43 are separate reviewed revisions. Staff uses its own main.
- **mobileDashboardDesign**: Use the single mobile guide. Light login with the original colour logo and bundled study-abroad illustration supersedes the prototype. The dashboard still respects appearance choice.
- **nativeSource**: Staff 1e99a28 pushed to main. Local Android preview 1.0.5 build 7 compatibility passed. No distribution.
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
- **applicationDeadlines**: CRM 74a6a3a7 and Staff 41110f03 signed with the requested identity and pushed. GitHub run 52415775860 verification, identity and Ubuntu rehearsal passed. Release skipped.
- **consultationReturn**: CRM d4a5c5c3 and Staff cbcc60f5 signed and pushed. GitHub run 52419923310 passed verification, identity and Ubuntu rehearsal. Production skipped.
- **operationalReports**: Staff d8a52150 and CRM 253cd89d signed and pushed. GitHub run 52426655339 passed verification, identity and Ubuntu rehearsal. Production skipped.
- **workloadReturn**: Staff dbb8030 and CRM 8bbda10 pushed. CRM correction a04ab89 passed GitHub run 52464871671 including isolated rehearsal. Release skipped.
- **cohortReadiness**: Staff 1e99a28 confirmed. No production change, real record share or OTA. Verify CRM source CI independently.

[[Feature Ledger]] · [[03 Implementation Status]] · [[05 Maintenance]]
