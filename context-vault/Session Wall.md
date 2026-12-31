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

- Numbered responses and corrections on the exact serving CRM and two Staff clients, verified source-only staging, Appwrite recovery, bounded migration batches and final reconciliation.

## Out of scope

- No source edits, deleting leads, automatic lock recovery, public site changes or release promotions.

## Acceptance checks

| ID | Check | Status | Evidence or exact gap |
| --- | --- | --- | --- |
| SOURCE | Reconcile all source rows, owner identities and statuses against the earlier export and journal. | passed | Browser export of 7,279 distinct source identities retained every baseline ID. Checked all 62 columns, nine owners and twelve statuses against 5,433 earlier rows and the interrupted journal. The read-only snapshot simulation verified both passes and 2,059 details with zero mismatches, including a same-time edit. |
| CLIENTS | Show current responses and superseded text on the permitted lead in both clients. | passed | The serving-source candidate passed against both Staff client contracts. Build 7 sees corrected original fields. The newer client also shows earlier text. Web notes and PKT tasks survived reload and appeared in Staff. Previous Android API 36 acceptance was synthetic. No new binary or OTA published. |
| SAFETY | Test repeat imports, conflicting edits, unavailable targets, incomplete source files and uncertain writes. | passed | Workspace typecheck, 1,342 tests and build passed. The 286c3663 isolated export passed the production audit, typecheck, 1,178 tests, build, both client contracts and synthetic browser checks at four widths. The compiled-file fingerprint was unchanged across the synthetic tests. Earlier bases have separate evidence. |
| TARGET | Verify the live target, interrupted writer, ownership, permissions and recovery evidence. | blocked | Live Appwrite GET and historical pending record matched. Hermes confirmed all 766 inputs at 286c3663 and rollback 6456c0d8. The Mac prepared the matching reader. VPS approval, live reader acceptance, database and storage restore proof, cross-host drain and supervised journal recovery remain outstanding. |
| IMPORT | Reconcile and verify the source snapshot in Appwrite and review changes made during the migration. | blocked | 31 December GET-only inspection found 4,611 existing identities. Rehearsal matched 4,399, updated 212 and created 2,668 only in memory. All 7,279 identities, 8,441 current and 35 earlier answers verified with zero replay writes. No live import. Refresh the source before cutover. |

## Exact next actions

1. Use the pinned handoff for 286c3663. Hermes coordinates with the VPS administrator. Verify trusted builder and signer, isolated acceptance, approved CRM-only release, recovery proof and cross-host drain. The proposed window is unconfirmed. Keep Espo active.
   Files: `docs/HERMES-ESPO-RELEASE-PROMPT.md`, `docs/ESPO-VPS-HANDOFF.md`, `scripts/prepare-espo-candidate.mjs`, `scripts/stage-espo-reader.sh`, `scripts/check-espo-reader.mjs`

2. Add and test a time cutoff and maximum write count for supervised batches before using a short maintenance window. Preserve uncertainty, receipts, the original journal and protected snapshots.
   Files: `scripts/espo-catchup.mjs`, `scripts/espo-refresh.mjs`, `tests/espo-catchup.test.mjs`, `docs/ESPO-CATCHUP.md`

3. Take a fresh all-fields snapshot for the handoff. Preserve every intermediate file and receipt. Confirm mapping, permissions and old lock owners. Only the Mac operator may recover the confirmed old entry in verified exclusive maintenance. Review the bound plan again, reconcile and require a zero-change review.
   Files: `docs/ESPO-CATCHUP.md`, `scripts/espo-snapshot.mjs`, `scripts/espo-catchup.mjs`, `docs/ESPO-LEAD-MIGRATION.md`

4. Verify live Staff and web with approved roles. Confirm corrected and previous answers, notes, PKT tasks, assignments and original statuses. Coordinate final source cutoff, protected readback and explicit handback. Publish mobile separately after pilot.
   Files: `docs/LEAD-WORKSPACE.md`, `deploy/STAFF-ANDROID.md`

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

- **passed**: `npm run typecheck` (2026-12-31T06:24:52.945Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-uj1M34/typecheck.log`
- **passed**: `npm run test` (2026-12-31T06:26:05.523Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-uj1M34/test.log`
- **passed**: `npm run build` (2026-12-31T06:26:13.696Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-uj1M34/build.log`

Source inventory matches verified checkpoint: **yes**. Passing general checks does not automatically complete feature acceptance.

## External state

- **gitBranch**: CRM source on crm-workspace. Website main 293c5689 and CRM production 67e9ae43 are separate reviewed revisions. Staff uses its own main.
- **mobileDashboardDesign**: Use the single mobile guide. Light login with the original colour logo and bundled study-abroad illustration supersedes the prototype. The dashboard still respects appearance choice.
- **nativeSource**: Staff main 7b69313852c23937ad1b55ff5a9f41444597c1d4, signed and verified upstream. No OTA or APK publication.
- **emulatorControl**: Approved emulator only. Android API 36 confirmed restart with scoped synthetic work, Help with keyboard, scheduling and picker cancellation. See the 35-route Staff report.
- **production**: Hermes confirmed Nginx, port 3001, PM2 and the 766-file source at 286c3663. Preserve rollback 6456c0d8 including four local documentation changes. Neither the original compiled bytes nor a new production deployment were confirmed. No automatic delivery setup on this host was established.
- **documentEmail**: Default off. Only synthetic worker and client verification. No deployment, provisioning, sender validation or customer contact.
- **dailyOperations**: Source and synthetic local checks only. Calendar and inbox links keep whitelisted filter values. No change to deployed versions, roles, schema or worker activation.
- **managementReports**: Local source and isolated checks only. Optional enquiry field support needs a coordinated upgrade and the new private template attribute. No flags, schema, message delivery or production releases changed.
- **pairedPreview**: 27 isolated stages, lead continuity, 476 layout checks from earlier work and Android API 36 prioritisation, history and scheduling. Combined CRM candidate passed 18 paired stages and browser checks. No external data in previews.
- **releaseBoundaries**: An internal EAS Android build completed on 17 December. The signed APK, original signer, preview runtime, staged digest and emulator 5 → 6 → 7 sequence passed. First attempt stopped on an absolute project path and was superseded by a clean archive. No OTA, public release, production write, import or iOS binary. See [[Changes/2026-12-17#Signed Staff and light sign-in]].
- **espo**: Protected browser export and historical journal retained. No integration role configured locally. Read-only target review found 4,611 original leads. Last confirmed row matches and two historical locks remain. 2,668 creates and 212 updates staged only in memory. Keep Espo active. See docs/ESPO-CATCHUP.md.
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
- **espoFollowUps**: The 286c3663 reader is staged in a signed release kit. Source export and Git yielded identical 767 files. The candidate was verified on the Mac with Staff 7b69313 and earlier build 7 source. GitHub lists this public signing identity for login only. VPS approval and independent trust are pending. No Staff release.
- **espoMaintenance**: User designated Hermes to coordinate with the VPS administrator. Proposed 31 December 23:00–23:30 PKT has no confirmed start. Database and storage recovery, writer and retry isolation, approval and a fresh source are still needed.

[[Feature Ledger]] · [[03 Implementation Status]] · [[05 Maintenance]]
