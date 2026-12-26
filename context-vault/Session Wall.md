---
tags: [session, continuation, active]
---
# Session wall

Generated from `session-state.json` by `npm run session:status`. Edit that structured record, then regenerate this note. Human decisions and detailed history belong in [[Sessions/2026-12-23-push-deploy]].

## Resume here

**Session:** 2026-12-23-push-deploy

**Active feature:** OPS-PUSH-DELIVERY-01

**State:** in_progress

**Objective:** Release tested GitHub pushes to the existing CRM and website independently with rollback and one-time Hermes setup.

A user saying **continue** means resume this feature's next unfinished acceptance check. Do not start unrelated modules or repeat completed infrastructure work. Verify current files and drift before trusting the checkpoint.

## In scope

- Web and Staff API delivery on the CRM host, current public website on its own branch, compatible older clients, isolated builds and local failure rehearsal.

## Out of scope

- Direct VPS or DNS changes from this checkout, private imports, schema changes, new workers, publishing a mobile update and Ghost cutover.

## Acceptance checks

| ID | Check | Status | Evidence or exact gap |
| --- | --- | --- | --- |
| CI | Validate clean branch-specific builds and tests. Untrusted review jobs cannot deploy. | pending | 26 December review. Website main 293c5689 passed checks and rehearsal. CRM workspace 1a2be240 passed, but production run 51540695318 on the same revision failed the Chromium step. Local follow-up passed typecheck, 1,221 tests, build and browser checks across 448 views and 7,924 control measurements. Corrected hosted runs are pending. See [[Changes/2026-12-26]]. |
| VPS | Prepare the exact successful branch tip outside active checkouts, preserve live settings and applicant storage, verify loopback and public health, and restore the prior release on failure. | passed | Source verified. Two isolated local builds and a failed third revision on each service recovered under real PM2 and Nginx. Live installation and HTTPS confirmation are external. |
| RECOVERY | Rehearse duplicate, stale and failed deliveries, recovery, disabled delivery, role isolation and a clean release on the supported runtimes. | passed | Sixteen isolated tests passed. Both lines passed local Nginx and PM2 switch, automatic fallback and manual rollback. GitHub verified real signed submission and polling with a test audience. Ubuntu rehearsal validated isolated users, installer, Nginx and PM2 under an operator mask of 077. |
| HANDOFF | Push scoped verified changes and document one Hermes prompt with discovery, activation, acceptance and rollback. Keep external installation explicit. | pending | The operator guides are present on both branches. The earlier draft referred to a failed CRM run and was withdrawn. Await successful checks before issuing the pinned handoff. |

## Exact next actions

1. Check the new crm-workspace run on GitHub. If verification, signed identity and rehearsal pass, review the diff against crm-production, advance that branch and confirm its own verification and rehearsal. Replace the hold notice with the verified Hermes handoff before any VPS activation.
   Files: `app/admin/layout.tsx`, `app/admin/leads.tsx`, `scripts/check-lead-continuity.mjs`, `scripts/check-staff-layout.mjs`, `tests/helpers/browser-check.mjs`, `tests/browser-check.test.mjs`, `tests/lead-filters-web.test.mjs`, `tests/workspace-shell-redesign.test.mjs`, `.github/workflows/delivery.yml`, `context-vault/Hermes Production Activation.md`, `deploy/HERMES-CICD.md`, `deploy/DELIVERY.md`

2. Target acceptance is deferred. Confirm deployed web and worker version, storage limits, current writer state, backup and lock evidence before the first supervised pilot. Do not transfer the private file without approval.
   Files: `docs/LEAD-SHEET.md`, `deploy/CRM-DEPLOYMENT.md`

## Known risks and unfinished work

- Never pull into an active checkout. Confirm the true live intake, drain writes and preserve the real private store. Historical Git copies need separate owner remediation. Keep the prior public tag local.
- Direct sheets have no stable external ID. Keep them distinct from the interrupted historical snapshot. Never import the same contact from Espo and a sheet without review.
- Live contact matching, production state and the signed physical device are unverified. Keep the legacy job separate and preserve its locks.
- Search must remain transient and scoped to current access. Do not restore pending changes, cache private searches on disk or retry uncertain writes.
- A new task belongs to the existing active owner. It must not overwrite a manually entered next date or send customer communications.
- View names need an additive optional attribute before enabling that capability on the target. Keep existing unnamed filters readable on rollback.
- Matching contact keys can mean a shared contact. Never infer identity or merge automatically. No new lead until the reviewed choices are current. Offline work and the target release remain separate.

## Verification

- **passed**: `npm run typecheck` (2026-12-24T08:11:18.214Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-ZcH10t/typecheck.log`
- **passed**: `npm run test` (2026-12-24T08:12:26.445Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-ZcH10t/test.log`
- **passed**: `npm run build` (2026-12-24T08:12:34.352Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-ZcH10t/build.log`

Source inventory matches verified checkpoint: **yes**. Passing general checks does not automatically complete feature acceptance.

## External state

- **gitBranch**: Release review on 26 December. Website main 293c5689. CRM readiness fixes based on crm-workspace and crm-production 1a2be240. Staff main c384d70 was last recorded separately.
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
- **delivery**: Website run 51314366508 passed verification and rehearsal with release skipped. CRM workspace 51314511745 passed. Production 51540695318 failed on Chromium before rehearsal. Updated remote checks and the corrected handoff remain pending. No VPS activation verified.

[[Feature Ledger]] · [[03 Implementation Status]] · [[05 Maintenance]]
