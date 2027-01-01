---
tags: [session, continuation, active]
---
# Session wall

Generated from `session-state.json` by `npm run session:status`. Edit that structured record, then regenerate this note. Human decisions and detailed history belong in [[Sessions/2026-12-30-espo-catchup]].

## Resume here

**Session:** 2026-12-30-espo-catchup

**Active feature:** MIG-ESPO-CATCHUP-01

**State:** in_progress

**Objective:** Show imported follow-ups in CRM and Staff, then reconcile the latest all-fields export against Appwrite without losing edits.

A user saying **continue** means resume this feature's next unfinished acceptance check. Do not start unrelated modules or repeat completed infrastructure work. Verify current files and drift before trusting the checkpoint.

## In scope

- Preserve Espo responses through the exact frozen CRM reader, review owner and admin progress in the separate workspace, and reconcile the current export in supervised batches on the Mac.

## Out of scope

- No Espo edits, lead deletion, manual unlocking, duplicate importers, Hostinger backup operations, website or Ghost changes, unapproved traffic switches or Staff publication.

## Acceptance checks

| ID | Check | Status | Evidence or exact gap |
| --- | --- | --- | --- |
| SOURCE | Reconcile all source rows, owner identities and statuses against the earlier export and journal. | passed | Browser export of 7,279 distinct source identities retained every baseline ID. Checked all 62 columns, nine owners and twelve statuses against 5,433 earlier rows and the interrupted journal. The read-only snapshot simulation verified both passes and 2,059 details with zero mismatches, including a same-time edit. |
| CLIENTS | Show current responses and superseded text on the permitted lead in both clients. | passed | The frozen reader passed isolated web and Staff checks and both Staff client contracts locally. Build 7 reads corrected text. Updated Staff exposes earlier text. Separate aggregate report passed synthetic web and native API 36 checks. Live role acceptance remains part of TARGET. |
| SAFETY | Test repeat imports, conflicting edits, unavailable targets, incomplete source files and uncertain writes. | passed | CRM typecheck, 1,354 tests, build, 17 delivery checks and 27 paired stages passed locally. Rehearsed 25, 855 and 2,000 memory-only writes with a final zero-change review and no network. Staff typecheck, lint, 792 tests and exports passed. Frozen reader probes returned 200, 401 and 302. See [[Changes/2027-01-01]]. |
| TARGET | Confirm the serving compatible reader, permissions, historical entry and owned locks in an exclusive window. | blocked | Hermes verified the 766 original inputs, the signer and the isolated reader. Fresh measurement stopped before execution due to lost shell operators. Corrected block passed on Mac. Production approval, actual role checks, all-host drain and historical lock reconciliation are open. |
| IMPORT | Reconcile and verify the source snapshot in Appwrite and review changes made during the migration. | blocked | 1 January read-only comparison against 30 December export found 4,611 existing, 4,399 exact, 212 updates and 2,668 missing. Old pending record matched. Full rehearsal previously reached zero proposals. No production writes or final export. Espo stays active. |

## Exact next actions

1. Use the fenced, pipe-free measurement with Hermes. Require the fresh frozen record and current serving identity. On HOLD resolve the reported stage only. On PASS obtain a separate CRM-only decision from Fida and verify the actual serving build and scoped web and Staff access. Never rebuild the frozen release.
   Files: `docs/HERMES-ESPO-REMEASURE.md`, `docs/ESPO-VPS-HANDOFF.md`, `scripts/prepare-espo-candidate.mjs`

2. Obtain a current unfiltered all-fields Espo export. Preserve the 30 December file as a checkpoint. Verify mappings, source coverage, new edits, target access and a fresh GET-only assessment. Supply only a private aggregate to any later compatible reporting release.
   Files: `docs/ESPO-CATCHUP.md`, `scripts/espo-snapshot.mjs`, `scripts/espo-catchup.mjs`, `app/admin/espo-status.server.ts`

3. Hermes must confirm an agreed window and all-host writer, request, retry and queue drain with Fida. The Mac alone may then recheck the old journal and recover the confirmed entry under exclusive access. Use the reviewed mapping and exact original evidence.
   Files: `docs/ESPO-CATCHUP.md`, `scripts/espo-recover-confirmed.mjs`, `scripts/espo-inspect-journal.mjs`

4. Mac only. Review and reconcile with explicit write limits and a UTC stop time. Require a new comparison and ordered receipts for each batch. Stop on uncertainty. Verify a final agreed source cutoff, zero proposals, owners, stages, current and earlier replies, notes and tasks. Coordinate explicit writer handback. Keep Staff distribution separate.
   Files: `docs/ESPO-CATCHUP.md`, `scripts/espo-catchup.mjs`, `scripts/espo-refresh.mjs`, `scripts/espo-catchup-recovery.mjs`, `docs/LEAD-WORKSPACE.md`, `deploy/STAFF-ANDROID.md`

5. Separate operator acceptance. Discover the live release, confirm PKR history and backups, then rehearse the two scoped Finance additions and pilot the compatible Staff client after server approval. No automatic promotion or OTA.
   Files: `deploy/FINANCE-PKR.md`, `deploy/DELIVERY.md`, `deploy/STAFF-ANDROID.md`

6. Target acceptance is deferred. Confirm deployed web and worker version, storage limits, current writer state, backup and lock evidence before the first supervised pilot. Do not transfer the private file without approval.
   Files: `docs/LEAD-SHEET.md`, `deploy/CRM-DEPLOYMENT.md`

## Known risks and unfinished work

- Espo changes continue. Refresh the snapshot before cutover and preserve intermediate files. Lead exports exclude related Stream, tasks and attachments.
- The current read verified historical lock owners. Recheck in an exclusive maintenance window. A matching owner does not prove old requests have drained. Never bypass a pending write or delete a lock by hand.
- An older reader may display superseded responses. Verify actual CRM release, channel and signed update separately. Earlier Git trees contain a private runtime directory. Only use the validated allowlist in the release helper, never promote them in full.
- Accepted by Resend is not confirmation of delivery. Display only signed event evidence. Missing collections and partial provider history must stay explicit.
- Only the owner sees finance. Verify the actual account role and new API before the signed pilot. The target may have a legacy currency, old drafts or unconfirmed writes.
- A change from the old implicit GBP to PKR needs an explicit cutover decision. Never reinterpret old records. Transfers and campaign allocation need their own private schema checks and independent activation.
- Funding covers recorded transfers and expenses. Reconcile the opening position and old costs before using cash left as an office balance. An incomplete register must withhold totals.

## Verification

- **passed**: `npm run typecheck` (2027-01-01T11:39:31.302Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-owPllz/typecheck.log`
- **passed**: `npm run test` (2027-01-01T11:40:43.767Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-owPllz/test.log`
- **passed**: `npm run build` (2027-01-01T11:40:51.978Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-owPllz/build.log`

Source inventory matches verified checkpoint: **yes**. Passing general checks does not automatically complete feature acceptance.

## External state

- **gitBranch**: CRM source on crm-workspace. Website main 293c5689 and CRM production 67e9ae43 are separate reviewed revisions. Staff uses its own main.
- **mobileDashboardDesign**: Use the single mobile guide. Light login with the original colour logo and bundled study-abroad illustration supersedes the prototype. The dashboard still respects appearance choice.
- **nativeSource**: Staff main ca4653e4feefb976e8587b7f980572dbf19443ff, signed and verified upstream. Optional migration summary checked in Expo Go. Preview 1.0.5 (7) native compatibility passed. No OTA or APK publication.
- **emulatorControl**: Approved emulator only. Android API 36 confirmed restart with scoped synthetic work, Help with keyboard, scheduling and picker cancellation. See the 35-route Staff report.
- **production**: Hermes identified Nginx, loopback 3001, PM2 proconsulting-crm and 766 matching inputs at 286c3663. Protect both the serving service and 6456c0d8 rollback with its four local documentation changes. No switch reported.
- **documentEmail**: Default off. Only synthetic worker and client verification. No deployment, provisioning, sender validation or customer contact.
- **dailyOperations**: Source and synthetic local checks only. Calendar and inbox links keep whitelisted filter values. No change to deployed versions, roles, schema or worker activation.
- **managementReports**: Local source and isolated checks only. Optional enquiry field support needs a coordinated upgrade and the new private template attribute. No flags, schema, message delivery or production releases changed.
- **pairedPreview**: 27 isolated paired stages, 68 role and page combinations, 476 views, 8,673 control measurements. API 36 Expo Go showed and refreshed aggregate response checks. Earlier coverage includes follow-ups, PKT scheduling and priority.
- **releaseBoundaries**: An internal EAS Android build completed on 17 December. The signed APK, original signer, preview runtime, staged digest and emulator 5 → 6 → 7 sequence passed. First attempt stopped on an absolute project path and was superseded by a clean archive. No OTA, public release, production write, import or iOS binary. See [[Changes/2026-12-17#Signed Staff and light sign-in]].
- **espo**: 1 January GET-only read against the 30 December snapshot. 4,611 existing of 7,279. 212 need updating and 2,668 creating. The historical entry matched. Import and lead locks remain. No new writes. No local Espo integration role. Use docs/ESPO-CATCHUP.md.
- **leadSheet**: Local inspection and disposable worker rehearsal only. No real upload, Appwrite contact comparison, server change or release. Confirm live permissions, existing jobs, rollback, worker and physical pilot separately.
- **leadContinuity**: Verified locally with synthetic data on 22 December. Use docs/LEAD-WORKSPACE.md for a release pilot.
- **selectedFollowUps**: Paired Android and browser verified the same fictional tasks. Target switches, worker notifications and device acceptance pending.
- **privateViews**: Paired web and Expo Go verified against isolated data. View names require the optional lead_views field and capability. No live change.
- **enquiryReview**: Local web and Staff acceptance passed using fictional records. Target and signed-device pilot remain open.
- **delivery**: The earlier CRM Finance checkpoint 1612956f passed GitHub run 52668301023. Identity, verification and Ubuntu rehearsal succeeded. Release skipped. The later report requires its own CI result.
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
- **cohortReadiness**: Staff 1e99a28 and CRM e83ba70 pushed as signed source. GitHub run 52466883701 pending at start. No production or app release.
- **officeFunding**: Owner finance and administrator team reporting passed locally. Appwrite funding and marketing readiness, true currency history and pilot acceptance remain unverified on the target.
- **ceoDashboard**: Signed source confirmed on CRM crm-workspace at 1612956f and Staff main at fa41065. See Sessions/2026-12-30-ceo-dashboard.md. The target is separate.
- **emailReport**: Email delivery is read-only. Check the current private metadata and release candidate separately. The local test used no provider or live addresses.
- **studio**: Internal editorial queues and revision review verified locally only. Ghost stays active.
- **espoFollowUps**: Hermes reports approved signer, verified five files, 1,178 tests, synthetic checks and isolated frozen build from the 425f4c92 kit. 767 source and 357 compiled files. Protected original matched. Pending fresh VPS remeasurement with docs/HERMES-ESPO-REMEASURE.md. The workspace progress view is a separate later release.
- **espoMaintenance**: Fida Ali is duty administrator and manages Hostinger backups separately. Hermes coordinates all writers. Mac is sole importer. December proposal expired. A proposed 1 January 23:00–23:30 PKT is unconfirmed. No exclusive access or maintenance inferred. Reconfirm times, request drain and acknowledgements before recovery.
- **espoWorkspace**: 648d1d05 passed 1,353 tests locally and in a clean UTC archive. GitHub run 53132432880 failed during service tests with no public test location. Added a restricted reporter. Check the latest crm-workspace Actions run before release planning. This does not alter the frozen candidate.

[[Feature Ledger]] · [[03 Implementation Status]] · [[05 Maintenance]]
