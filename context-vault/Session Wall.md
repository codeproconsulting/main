---
tags: [session, continuation, active]
---
# Session wall

Generated from `session-state.json` by `npm run session:status`. Edit that structured record, then regenerate this note. Human decisions and detailed history belong in [[Sessions/2026-12-30-ceo-dashboard]].

## Resume here

**Session:** 2026-12-30-ceo-dashboard

**Active feature:** CRM-CEO-FUNDING-01

**State:** completed

**Objective:** Open the CEO dashboard on the first CRM and Staff tab with team activity and a PKR running balance from dated CEO funds and office spending.

This feature is complete. On **continue**, start the next bounded session named in Exact next actions; preserve this feature's evidence and do not redo completed checks without a reason. Verify current files and drift before trusting the checkpoint.

## In scope

- Owner sees money received, spent, carried forward and remaining. Administrator sees lead and counsellor activity. Receipts are optional for all expenses.
- Complete the connected Marketing spend and Staff interface checks. Keep the original attribution and owner permissions.

## Out of scope

- No live schema change, currency conversion, deployment, APK or OTA publishing, or import.

## Acceptance checks

| ID | Check | Status | Evidence or exact gap |
| --- | --- | --- | --- |
| DASH | CRM Overview and Staff Today show all leads, period intake and counsellor activity. Keep Finance owner-only. | passed | CRM Overview and Staff Today show current counts and period activity. Role checks and Android owner and administrator captures confirmed the finance boundary. |
| FUNDS | Date and amount, multiple transfers, history, correction and carry-forward without a planned budget. | passed | Web and native recorded prior transfers, read back corrections, rejected stale actions and reconciled an optional target. PKR 12,000.50 carried into December and both clients read PKR 33,500.50 after a receipt-free cost. |
| PKR | PKR default across both surfaces with separate legacy safeguards and optional receipts. | passed | The default is PKR. Tests cover older GBP records and drafts, blocked incompatible entries, month-end validation and optional receipts. The live currency still needs operator review. |
| COMPAT | Paired web and Staff checks, access and no duplicate money after a lost response. Finish the pending Marketing and settings checks. | passed | 23 paired stages and 11 browser commands passed. Local replay, concurrent edit, incomplete report, lost acknowledgement and access tests passed. The marketing and settings sessions have separate evidence. |
| VERIFY | Run both complete test suites, builds and release preflight. Record verification and delivery limits. | passed | 1,292 CRM tests, 772 Staff tests and 16 delivery tests passed without skips. Both typechecks, Staff lint, CRM build, platform exports, preview runtime compatibility and 476 browser views passed. |

## Exact next actions

1. Review W075, the existing Resend delivery report. Verify references, attempt timing and the distinction between queued, accepted, delivered and suppressed. Use local examples only. Do not trigger email or live workers.
   Files: `context-vault/Web UI Redesign.md`, `app/admin/email-delivery.tsx`, `app/admin/email-delivery.server.ts`

2. Separate operator acceptance. Discover the live release, confirm PKR history and backups, then rehearse the two scoped Finance additions and pilot the compatible Staff client after server approval. No automatic promotion or OTA.
   Files: `deploy/FINANCE-PKR.md`, `deploy/DELIVERY.md`, `deploy/STAFF-ANDROID.md`

3. Target acceptance is deferred. Confirm deployed web and worker version, storage limits, current writer state, backup and lock evidence before the first supervised pilot. Do not transfer the private file without approval.
   Files: `docs/LEAD-SHEET.md`, `deploy/CRM-DEPLOYMENT.md`

## Known risks and unfinished work

- Only the owner sees finance. Verify the actual account role and new API before the signed pilot. The target may have a legacy currency, old drafts or unconfirmed writes.
- A change from the old implicit GBP to PKR needs an explicit cutover decision. Never reinterpret old records. Transfers and campaign allocation need their own private schema checks and independent activation.
- Funding covers recorded transfers and expenses. Reconcile the opening position and old costs before using cash left as an office balance. An incomplete register must withhold totals.

## Verification

- **passed**: `npm run typecheck` (2026-12-30T02:54:52.734Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-vQhg7T/typecheck.log`
- **passed**: `npm run test` (2026-12-30T02:56:05.916Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-vQhg7T/test.log`
- **passed**: `npm run build` (2026-12-30T02:56:14.217Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-vQhg7T/build.log`

Source inventory matches verified checkpoint: **yes**. Passing general checks does not automatically complete feature acceptance.

## External state

- **gitBranch**: CRM source on crm-workspace. Website main 293c5689 and CRM production 67e9ae43 are separate reviewed revisions. Staff uses its own main.
- **mobileDashboardDesign**: Use the single mobile guide. Light login with the original colour logo and bundled study-abroad illustration supersedes the prototype. The dashboard still respects appearance choice.
- **nativeSource**: Staff main fa41065 is signed locally and confirmed on GitHub. Preview runtime compatibility passed for Android 1.0.5 (7). No publication or device update.
- **emulatorControl**: Approved emulator only. Android API 36 confirmed restart with scoped synthetic work, Help with keyboard, scheduling and picker cancellation. See the 35-route Staff report.
- **production**: Prior operator history describes separate releases with local notes. Discover the current target rather than assuming a revision. No live service, currency, schema, data or channel changed here.
- **documentEmail**: Default off. Only synthetic worker and client verification. No deployment, provisioning, sender validation or customer contact.
- **dailyOperations**: Source and synthetic local checks only. Calendar and inbox links keep whitelisted filter values. No change to deployed versions, roles, schema or worker activation.
- **managementReports**: Local source and isolated checks only. Optional enquiry field support needs a coordinated upgrade and the new private template attribute. No flags, schema, message delivery or production releases changed.
- **pairedPreview**: 23 local paired stages, 476 browser views and the API 36 sample office passed. Web and Android confirmed both a previous-month transfer and an expense without a receipt.
- **releaseBoundaries**: An internal EAS Android build completed on 17 December. The signed APK, original signer, preview runtime, staged digest and emulator 5 → 6 → 7 sequence passed. First attempt stopped on an absolute project path and was superseded by a clean archive. No OTA, public release, production write, import or iOS binary. See [[Changes/2026-12-17#Signed Staff and light sign-in]].
- **espo**: Local comparison and creation only on fictional data. No actual Espo or Appwrite calls. The reader is not scheduled. Operator handoff in docs/ESPO-ONGOING-SYNC.md.
- **leadSheet**: Local inspection and disposable worker rehearsal only. No real upload, Appwrite contact comparison, server change or release. Confirm live permissions, existing jobs, rollback, worker and physical pilot separately.
- **leadContinuity**: Verified locally with synthetic data on 22 December. Use docs/LEAD-WORKSPACE.md for a release pilot.
- **selectedFollowUps**: Paired Android and browser verified the same fictional tasks. Target switches, worker notifications and device acceptance pending.
- **privateViews**: Paired web and Expo Go verified against isolated data. View names require the optional lead_views field and capability. No live change.
- **enquiryReview**: Local web and Staff acceptance passed using fictional records. Target and signed-device pilot remain open.
- **delivery**: Website main 293c5689 and CRM production 67e9ae43 remain separate release branches. CRM workspace is CI only. The previous cohort navigation check failed on GitHub. The reviewed local browser changes passed. Verify the signed source checkpoint and its own Actions run separately.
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

[[Feature Ledger]] · [[03 Implementation Status]] · [[05 Maintenance]]
