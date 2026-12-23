---
tags: [session, continuation, active]
---
# Session wall

Generated from `session-state.json` by `npm run session:status`. Edit that structured record, then regenerate this note. Human decisions and detailed history belong in [[Sessions/2026-12-22-enquiry-review]].

## Resume here

**Session:** 2026-12-22-enquiry-review

**Active feature:** CRM-ENQUIRY-REVIEW-01

**State:** completed

**Objective:** Check matching enquiries before creation and preserve the study intake through web, Staff and offline recovery

This feature is complete. On **continue**, start the next bounded session named in Exact next actions; preserve this feature's evidence and do not redo completed checks without a reason. Verify current files and drift before trusting the checkpoint.

## In scope

- Check matching enquiries before creation and preserve the study intake through web, Staff and offline recovery

## Out of scope

- Production deployment, CRM data operations, historical import, new native libraries or publishing an update.

## Acceptance checks

| ID | Check | Status | Evidence or exact gap |
| --- | --- | --- | --- |
| SERVER | Match normalized contact keys in the current scope only. Distinguish a new enquiry from the original submission, recheck the review before writing and persist a supported intake without overwriting education data. | passed | Five server tests passed for scoped matching, changed or revoked access, education profile recovery and replay. See the linked 22 December enquiry review. |
| WEB | Review before creation on the new lead form. Offer links to scoped records, require an explicit choice for a separate enquiry, and preserve the original request during retry. | passed | The existing browser and paired checks passed for phone-width entry, explicit separate creation, a dropped reply and retry of the original reference. |
| STAFF | Complete the same review on Staff. Keep prepared drafts, offline pending sends, stale results and lost acknowledgements safe, with older-server fallback. | passed | Nine focused checks passed, including earlier direct client coverage, match confirmation, restart, retained drafts and older-server handling. |
| CHECKS | Verify with focused tests, synthetic web and Staff API, a phone-width browser, Android Expo Go, both repositories and Android update compatibility. | passed | CRM typecheck, 1,217 tests, build and matching inventory. 448 browser layouts and paired Android sample passed. Staff typecheck, lint, 671 tests, both exports and build 7 guard passed. |

## Exact next actions

1. Prepare and rehearse push-triggered delivery for the existing isolated VPS releases and give Hermes the one-time setup and rollback procedure.
   Files: `deploy/CRM-DEPLOYMENT.md`, `deploy/HAMY-CRM-HANDOFF.md`, `deploy/ecosystem.config.cjs`, `scripts/start.mjs`

2. Target acceptance is deferred. Confirm deployed web and worker version, storage limits, current writer state, backup and lock evidence before the first supervised pilot. Do not transfer the private file without approval.
   Files: `docs/LEAD-SHEET.md`, `deploy/CRM-DEPLOYMENT.md`

## Known risks and unfinished work

- Direct sheets have no stable external ID. Keep them distinct from the interrupted historical snapshot. Never import the same contact from Espo and a sheet without review.
- Live contact matching, production state and the signed physical device are unverified. Keep the legacy job separate and preserve its locks.
- Search must remain transient and scoped to current access. Do not restore pending changes, cache private searches on disk or retry uncertain writes.
- A new task belongs to the existing active owner. It must not overwrite a manually entered next date or send customer communications.
- View names need an additive optional attribute before enabling that capability on the target. Keep existing unnamed filters readable on rollback.
- Matching contact keys can mean a shared contact. Never infer identity or merge automatically. No new lead until the reviewed choices are current. Offline work and the target release remain separate.

## Verification

- **passed**: `npm run typecheck` (2026-12-22T17:42:00.095Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-JOnWJe/typecheck.log`
- **passed**: `npm run test` (2026-12-22T17:43:07.238Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-JOnWJe/test.log`
- **passed**: `npm run build` (2026-12-22T17:43:14.756Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-JOnWJe/build.log`

Source inventory matches verified checkpoint: **yes**. Passing general checks does not automatically complete feature acceptance.

## External state

- **gitBranch**: CRM crm-workspace contains staged modules beyond main. Staff main c384d70 matched upstream.
- **mobileDashboardDesign**: Use the single mobile guide. Light login with the original colour logo and bundled study-abroad illustration supersedes the prototype. The dashboard still respects appearance choice.
- **nativeSource**: Staff main c384d70 pushed. The build 7 preview compatibility guard passed. No OTA release published.
- **emulatorControl**: Approved emulator only. Android API 36 confirmed restart with scoped synthetic work, Help with keyboard, scheduling and picker cancellation. See the 35-route Staff report.
- **production**: No deployment by this session. The last supplied CRM checkout was detached at 6456c0d. Earlier live anonymous checks showed core routes and some missing newer endpoints. Obtain the actual served revision and use [[06 Deployment]]. Ghost and Espo remain unchanged. Live PKR and schema acceptance are pending.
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

[[Feature Ledger]] · [[03 Implementation Status]] · [[05 Maintenance]]
