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

- Numbered responses, earlier versions, page priority for undated enquiries, safe reconciliation, import and aggregate verification.

## Out of scope

- No source edits, deleting leads, automatic lock recovery, public site changes or release promotions.

## Acceptance checks

| ID | Check | Status | Evidence or exact gap |
| --- | --- | --- | --- |
| SOURCE | Reconcile all source rows, owner identities and statuses against the earlier export and journal. | passed | Browser export of 7,279 distinct source identities retained every baseline ID. Checked all 62 columns, nine owners and twelve statuses against 5,433 earlier rows and the interrupted journal. The read-only snapshot simulation verified both passes and 2,059 details with zero mismatches, including a same-time edit. |
| CLIENTS | Show current responses and superseded text on the permitted lead in both clients. | passed | Web and Staff passed assigned response access, history, page priority, count links and scheduling. Android API 36 opened three current and one earlier response, scheduled a task and cleared the hint on return. Staff 7b69313 signed and verified on origin/main. Live acceptance remains separate. |
| SAFETY | Test repeat imports, conflicting edits, unavailable targets, incomplete source files and uncertain writes. | passed | 1,340 CRM tests, 789 Staff tests, builds and preview checks passed. The prior CRM candidate passed 197 tests and the newer base passed 1,223. Four browser widths and the actual Staff client passed on both applications. Exact-source extraction matched all three reviewed inputs. Read-only live-data simulation verified every proposed payload and zero repeat changes. |
| TARGET | Verify the live target, interrupted writer, ownership, permissions and recovery evidence. | blocked | Public and authenticated Appwrite reads recovered. All 21 legacy collection definitions verified by GET. Both held locks belong to the earlier writer and the confirmed record matches. The serving CRM differs from 67e9ae43. Confirm the precise commit, application drift, rollback, restore evidence and exclusive maintenance. |
| IMPORT | Reconcile and verify the source snapshot in Appwrite and review changes made during the migration. | blocked | 4,611 previous identities found, 4,399 unchanged, 212 proposed updates and 2,668 missing. Last confirmed row matches. No live recovery or writes. Memory-only verification reached 7,279 with 8,441 current and 35 earlier responses. Fresh source and supervised recovery remain. |

## Exact next actions

1. Obtain actual running and rollback revisions from Hermes. Match the application manifest against the three tested inputs with the preparation tool. Keep the real checkout intact. Confirm backup recovery, staff acceptance and a drained exclusive CRM window. Espo remains active.
   Files: `docs/ESPO-VPS-HANDOFF.md`, `docs/HERMES-ESPO-RELEASE-PROMPT.md`, `docs/ESPO-CATCHUP.md`, `scripts/prepare-espo-candidate.mjs`

2. Refresh all fields from the authorised Espo browser or the source-only snapshot reader with an approved read-only role. Retain previous snapshots in order and review blanked fields. Inspect the target, historical journal and owners. Resolve conflicts and drain writers before supervised historical recovery. Reconcile, compare a final export and keep receipts. Use the later recovery tool only after a catch-up interruption.
   Files: `scripts/espo-snapshot.mjs`, `scripts/espo-catchup.mjs`, `scripts/espo-refresh.mjs`, `scripts/espo-recover-confirmed.mjs`, `scripts/espo-catchup-recovery.mjs`

3. Verify the corrected and earlier responses, note, scheduling, assignments and original statuses on approved web and Staff accounts. Verify optional list priority only on the newer compatible API. Require zero outstanding proposals before handover. Keep related entities and signing separate.
   Files: `docs/LEAD-WORKSPACE.md`, `app/admin/lead.tsx`, `app/admin/mobile-api.ts`, `app/admin/response-coverage.server.ts`

4. Separate operator acceptance. Discover the live release, confirm PKR history and backups, then rehearse the two scoped Finance additions and pilot the compatible Staff client after server approval. No automatic promotion or OTA.
   Files: `deploy/FINANCE-PKR.md`, `deploy/DELIVERY.md`, `deploy/STAFF-ANDROID.md`

5. Target acceptance is deferred. Confirm deployed web and worker version, storage limits, current writer state, backup and lock evidence before the first supervised pilot. Do not transfer the private file without approval.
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

- **passed**: `npm run typecheck` (2026-12-30T12:47:51.963Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-15wMoH/typecheck.log`
- **passed**: `npm run test` (2026-12-30T12:49:01.588Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-15wMoH/test.log`
- **passed**: `npm run build` (2026-12-30T12:49:09.428Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-15wMoH/build.log`

Source inventory matches verified checkpoint: **yes**. Passing general checks does not automatically complete feature acceptance.

## External state

- **gitBranch**: CRM source on crm-workspace. Website main 293c5689 and CRM production 67e9ae43 are separate reviewed revisions. Staff uses its own main.
- **mobileDashboardDesign**: Use the single mobile guide. Light login with the original colour logo and bundled study-abroad illustration supersedes the prototype. The dashboard still respects appearance choice.
- **nativeSource**: Staff main 7b69313852c23937ad1b55ff5a9f41444597c1d4, signed and verified upstream. No OTA or APK publication.
- **emulatorControl**: Approved emulator only. Android API 36 confirmed restart with scoped synthetic work, Help with keyboard, scheduling and picker cancellation. See the 35-route Staff report.
- **production**: Hermes restored the existing Appwrite services. Appwrite health and authorised database reads HTTP 200. The serving CRM differs from 67e9ae43. No CRM promotion, live lead write, lock release, schema or currency change.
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
- **espoFollowUps**: Staff 7b69313 and CRM dbd589d6 verified on GitHub. CRM hosted verify, identity and rehearsal passed, release skipped. The 6456c0d8 and e6417bee inputs have a tested detail and status fallback without priority on lists. The 67e9ae43 candidate also adds priority. No candidate verified live.

[[Feature Ledger]] · [[03 Implementation Status]] · [[05 Maintenance]]
