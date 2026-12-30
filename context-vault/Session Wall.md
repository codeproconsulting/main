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

- Numbered responses, previous versions, safe reconciliation, import and aggregate verification.

## Out of scope

- No source edits, deleting leads, automatic lock recovery, public site changes or release promotions.

## Acceptance checks

| ID | Check | Status | Evidence or exact gap |
| --- | --- | --- | --- |
| SOURCE | Reconcile all source rows, owner identities and statuses against the earlier export and journal. | passed | Browser export of 7,279 distinct source identities retained every baseline ID. Checked all 62 columns, nine owners and twelve statuses against 5,433 earlier rows and the interrupted journal. The read-only snapshot simulation verified both passes and 2,059 details with zero mismatches, including a same-time edit. |
| CLIENTS | Show current responses and superseded text on the permitted lead in both clients. | passed | Local paired checks, browser lead journey and API 36 Expo Go sample verified three current fields and expandable earlier wording with scoped access. Staff main 3d88b0b. |
| SAFETY | Test repeat imports, conflicting edits, unavailable targets, incomplete source files and uncertain writes. | passed | CRM 1,335 tests including 103 Espo tests, 16 delivery checks, Staff 786 tests, builds and 27 paired stages passed. Corrected a stale bare 404 fixture. Simulated recovery verified lost replies, preserved changes and zero writes on repeat. The scoped patch passed 1,221 tests and 448 views. Population, masked-field and changed-page checks passed. |
| TARGET | Verify the live target, interrupted writer, ownership, permissions and recovery evidence. | blocked | HTTP 502 from Appwrite health and authenticated reads. Verify live release, schema, permissions, backup restore evidence, writer and request drain, then inspect exact previous lock ownership. |
| IMPORT | Reconcile and verify the source snapshot in Appwrite and review changes made during the migration. | blocked | The prior journal confirms 4,611 records before interrupted cleanup. No current live count or new write verified. Complete recovery, supervised reconciliation and a fresh export after service restoration. |

## Exact next actions

1. Read the current Hermes report and recheck Appwrite health and authenticated read access. Confirm actual release and rollback, staff access, schema, recovery evidence and writer state. Keep Espo active while blocked.
   Files: `docs/ESPO-VPS-HANDOFF.md`, `docs/HERMES-ESPO-RELEASE-PROMPT.md`, `docs/ESPO-CATCHUP.md`

2. Refresh all fields from the authorised Espo browser or the source-only snapshot reader with an approved read-only role. Retain previous snapshots in order and review blanked fields. Inspect the target, historical journal and owners. Resolve conflicts and drain writers before supervised historical recovery. Reconcile, compare a final export and keep receipts. Use the later recovery tool only after a catch-up interruption.
   Files: `scripts/espo-snapshot.mjs`, `scripts/espo-catchup.mjs`, `scripts/espo-refresh.mjs`, `scripts/espo-recover-confirmed.mjs`, `scripts/espo-catchup-recovery.mjs`

3. Confirm latest and earlier responses, assignments and statuses through approved web and Staff accounts. Verify zero remaining writes. Treat related entities and a signed phone release separately.
   Files: `docs/LEAD-WORKSPACE.md`, `app/admin/lead.tsx`, `app/admin/mobile-api.ts`

4. Separate operator acceptance. Discover the live release, confirm PKR history and backups, then rehearse the two scoped Finance additions and pilot the compatible Staff client after server approval. No automatic promotion or OTA.
   Files: `deploy/FINANCE-PKR.md`, `deploy/DELIVERY.md`, `deploy/STAFF-ANDROID.md`

5. Target acceptance is deferred. Confirm deployed web and worker version, storage limits, current writer state, backup and lock evidence before the first supervised pilot. Do not transfer the private file without approval.
   Files: `docs/LEAD-SHEET.md`, `deploy/CRM-DEPLOYMENT.md`

## Known risks and unfinished work

- Espo changes continue. Refresh the snapshot before cutover and preserve intermediate files. Lead exports exclude related Stream, tasks and attachments.
- A confirmed journal entry before cleanup does not demonstrate current target ownership. Never bypass pending writes or remove a lock by hand.
- The older client may show earlier text. Verify the CRM release, native channel and signed update separately.
- Accepted by Resend is not confirmation of delivery. Display only signed event evidence. Missing collections and partial provider history must stay explicit.
- Only the owner sees finance. Verify the actual account role and new API before the signed pilot. The target may have a legacy currency, old drafts or unconfirmed writes.
- A change from the old implicit GBP to PKR needs an explicit cutover decision. Never reinterpret old records. Transfers and campaign allocation need their own private schema checks and independent activation.
- Funding covers recorded transfers and expenses. Reconcile the opening position and old costs before using cash left as an office balance. An incomplete register must withhold totals.

## Verification

- **passed**: `npm run typecheck` (2026-12-30T12:00:22.934Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-akgxkx/typecheck.log`
- **passed**: `npm run test` (2026-12-30T12:01:41.341Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-akgxkx/test.log`
- **passed**: `npm run build` (2026-12-30T12:01:50.504Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-akgxkx/build.log`

Source inventory matches verified checkpoint: **yes**. Passing general checks does not automatically complete feature acceptance.

## External state

- **gitBranch**: CRM source on crm-workspace. Website main 293c5689 and CRM production 67e9ae43 are separate reviewed revisions. Staff uses its own main.
- **mobileDashboardDesign**: Use the single mobile guide. Light login with the original colour logo and bundled study-abroad illustration supersedes the prototype. The dashboard still respects appearance choice.
- **nativeSource**: Staff main 3d88b0b, verified upstream. Source only.
- **emulatorControl**: Approved emulator only. Android API 36 confirmed restart with scoped synthetic work, Help with keyboard, scheduling and picker cancellation. See the 35-route Staff report.
- **production**: CRM login HTTP 200. Actual serving release still requires operator confirmation. Appwrite health and protected reads HTTP 502. No live service, currency, schema, lead or channel changed.
- **documentEmail**: Default off. Only synthetic worker and client verification. No deployment, provisioning, sender validation or customer contact.
- **dailyOperations**: Source and synthetic local checks only. Calendar and inbox links keep whitelisted filter values. No change to deployed versions, roles, schema or worker activation.
- **managementReports**: Local source and isolated checks only. Optional enquiry field support needs a coordinated upgrade and the new private template attribute. No flags, schema, message delivery or production releases changed.
- **pairedPreview**: 27 isolated stages, lead journey, 476 layouts and API 36 responses verified. The focused release candidate passed 18 paired stages. No external writes.
- **releaseBoundaries**: An internal EAS Android build completed on 17 December. The signed APK, original signer, preview runtime, staged digest and emulator 5 → 6 → 7 sequence passed. First attempt stopped on an absolute project path and was superseded by a clean archive. No OTA, public release, production write, import or iOS binary. See [[Changes/2026-12-17#Signed Staff and light sign-in]].
- **espo**: All-results export reviewed privately. Later browser connection unavailable. Read-only API role not configured locally. Source reader verified against saved exports only. HTTP 502 on Appwrite health and protected inventory. Login HTML returned 200. No live recovery or new lead writes. See docs/ESPO-CATCHUP.md.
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
- **espoFollowUps**: Web and Staff tested with current and earlier responses. Signed CRM b1205ffa and 0db1499b passed hosted verification and rehearsal with release skipped. Pinned CRM patch unchanged. Read-only snapshot reader verified locally.

[[Feature Ledger]] · [[03 Implementation Status]] · [[05 Maintenance]]
