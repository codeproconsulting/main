---
tags: [session, continuation, active]
---
# Session wall

Generated from `session-state.json` by `npm run session:status`. Edit that structured record, then regenerate this note. Human decisions and detailed history belong in [[Sessions/2026-12-30-studio-review]].

## Resume here

**Session:** 2026-12-30-studio-review

**Active feature:** CRM-STUDIO-REVIEW-01

**State:** completed

**Objective:** Help publishers find a post, edit and return to their queue, compare revisions and choose media safely in the CRM and Staff app.

This feature is complete. On **continue**, start the next bounded session named in Exact next actions; preserve this feature's evidence and do not redo completed checks without a reason. Verify current files and drift before trusting the checkpoint.

## In scope

- Web W076–W080 and Staff M035 library, editor, safe revision review and media choices.

## Out of scope

- No public Ghost switch, real publishing, import, production data, deployments or live flag changes.

## Acceptance checks

| ID | Check | Status | Evidence or exact gap |
| --- | --- | --- | --- |
| LIBRARY | Keep searches and page context, scope archive choices to visible posts and explain outcomes. | passed | CRM filters, approval queue, archive outcomes and Android return passed. |
| EDITOR | Preserve draft and editor protections while distinguishing title, URL, state and actions. | passed | Draft creation, protected editor, reader and URL safeguards passed. |
| HISTORY | Compare current and previous content with clear restore impact. Block damaged, stale and unauthorized restores. | passed | Version 1 restored as 3. Mismatch, stale, invalid, unauthorized and lost acknowledgement cases passed. |
| MEDIA | Review image details and visibility, preserve selection and handle broken previews. | passed | Private upload, size limit, keyboard focus, visibility, broken preview and later-page picker passed. |
| CHECKS | Check both clients with synthetic data and run the applicable suites and release builds. | passed | 1,303 CRM tests, 784 Staff tests, 16 delivery checks, 27 paired stages, 476 browser layouts, API 36, both platform exports and Android compatibility passed. |

## Exact next actions

1. Reconcile the reviewed Espo follow-up fields against the target, prepare safe updates for existing enquiries and verify both clients. Never restart the interrupted writer without recovery evidence.
   Files: `docs/ESPO-ONGOING-SYNC.md`, `scripts/espo-sync.mjs`, `app/admin/enquiry-profile.ts`, `../Proconsulting-App/src/LeadFollowUps.tsx`

2. Separate operator acceptance. Discover the live release, confirm PKR history and backups, then rehearse the two scoped Finance additions and pilot the compatible Staff client after server approval. No automatic promotion or OTA.
   Files: `deploy/FINANCE-PKR.md`, `deploy/DELIVERY.md`, `deploy/STAFF-ANDROID.md`

3. Target acceptance is deferred. Confirm deployed web and worker version, storage limits, current writer state, backup and lock evidence before the first supervised pilot. Do not transfer the private file without approval.
   Files: `docs/LEAD-SHEET.md`, `deploy/CRM-DEPLOYMENT.md`

## Known risks and unfinished work

- Accepted by Resend is not confirmation of delivery. Display only signed event evidence. Missing collections and partial provider history must stay explicit.
- Only the owner sees finance. Verify the actual account role and new API before the signed pilot. The target may have a legacy currency, old drafts or unconfirmed writes.
- A change from the old implicit GBP to PKR needs an explicit cutover decision. Never reinterpret old records. Transfers and campaign allocation need their own private schema checks and independent activation.
- Funding covers recorded transfers and expenses. Reconcile the opening position and old costs before using cash left as an office balance. An incomplete register must withhold totals.

## Verification

- **passed**: `npm run typecheck` (2026-12-30T06:30:24.966Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-nWbbhA/typecheck.log`
- **passed**: `npm run test` (2026-12-30T06:31:38.920Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-nWbbhA/test.log`
- **passed**: `npm run build` (2026-12-30T06:31:47.497Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-nWbbhA/build.log`

Source inventory matches verified checkpoint: **yes**. Passing general checks does not automatically complete feature acceptance.

## External state

- **gitBranch**: CRM source on crm-workspace. Website main 293c5689 and CRM production 67e9ae43 are separate reviewed revisions. Staff uses its own main.
- **mobileDashboardDesign**: Use the single mobile guide. Light login with the original colour logo and bundled study-abroad illustration supersedes the prototype. The dashboard still respects appearance choice.
- **nativeSource**: Staff main fd5ce26, verified upstream. Source only.
- **emulatorControl**: Approved emulator only. Android API 36 confirmed restart with scoped synthetic work, Help with keyboard, scheduling and picker cancellation. See the 35-route Staff report.
- **production**: Prior operator history describes separate releases with local notes. Discover the current target rather than assuming a revision. No live service, currency, schema, data or channel changed here.
- **documentEmail**: Default off. Only synthetic worker and client verification. No deployment, provisioning, sender validation or customer contact.
- **dailyOperations**: Source and synthetic local checks only. Calendar and inbox links keep whitelisted filter values. No change to deployed versions, roles, schema or worker activation.
- **managementReports**: Local source and isolated checks only. Optional enquiry field support needs a coordinated upgrade and the new private template attribute. No flags, schema, message delivery or production releases changed.
- **pairedPreview**: 27 isolated stages, 476 layouts, API 36 and 155 local review views. No external writes.
- **releaseBoundaries**: An internal EAS Android build completed on 17 December. The signed APK, original signer, preview runtime, staged digest and emulator 5 → 6 → 7 sequence passed. First attempt stopped on an absolute project path and was superseded by a clean archive. No OTA, public release, production write, import or iOS binary. See [[Changes/2026-12-17#Signed Staff and light sign-in]].
- **espo**: Local comparison and creation only on fictional data. No actual Espo or Appwrite calls. The reader is not scheduled. Operator handoff in docs/ESPO-ONGOING-SYNC.md.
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

[[Feature Ledger]] · [[03 Implementation Status]] · [[05 Maintenance]]
