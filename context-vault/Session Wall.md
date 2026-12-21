---
tags: [session, continuation, active]
---
# Session wall

Generated from `session-state.json` by `npm run session:status`. Edit that structured record, then regenerate this note. Human decisions and detailed history belong in [[Sessions/2026-12-21-staff-workflow]].

## Resume here

**Session:** 2026-12-21-staff-workflow

**Active feature:** UI-MOBILE-DASHBOARD

**State:** in_progress

**Objective:** Finish the connected Staff workflow for repeat sign-in, imported follow-ups, scheduling, compact controls and recovery across Android and the CRM.

A user saying **continue** means resume this feature's next unfinished acceptance check. Do not start unrelated modules or repeat completed infrastructure work. Verify current files and drift before trusting the checkpoint.

## In scope

- One connected workflow in ../Proconsulting-App and this CRM. Use the single mobile design guide, linked report and synthetic paired review.
- Preserve pending Staff release and device checks while new product implementation continues.

## Out of scope

- No VPS action, production writes, Espo import or recovery, public blog change, provider delivery, store rollout or OTA publication.

## Acceptance checks

| ID | Check | Status | Evidence or exact gap |
| --- | --- | --- | --- |
| D-HANDOFF | Use one current mobile guide and preserve original evidence. | passed | 35 stable IDs match all 35 Expo files. Resolved vault links and verified 8 earlier native records, 229 prior external observations and 225 historical risks against the prior checkpoint. Four superseded risk directions were neutralised. |
| D1-SOURCE | Native opening, appearance, primary routes, day planning and prepared follow-up review. | passed | Mobile 3bdbe7f. Local source checks and partial synthetic Android observations in [[Sessions/2026-12-15-mobile-implementation]]. |
| D2-SOURCE | Owner ledger, period and currency guards, device draft recovery and receipts. | passed | Mobile 3bdbe7f resolves the prior ref lint errors. Typecheck, lint and mobile tests passed. Disposable target and device checks remain open. |
| D3-RECORDS | Complete assignment, recorded consultation attribution, linked enquiries and recovery. | passed | Source verified. Native 7c57d5d and CRM tests cover assignment and interruption, protected consultation recovery, saved credit after reassignment, country counts, contact links, share scope and return. Signed lifecycle and role screenshots are D7. |
| D4-OPERATIONS | Connect reminders, tasks, history, appointments and applications to saved and interrupted states. | passed | Mobile 0b54ea2 passed type checking, lint and 555 tests. The 15 daily workflow checks include reminder to closed history and back, cross-midnight overlaps, rescheduling, cancellation, lost responses, wrong IDs and versions, checklist holds and manager conflicts. Two expiry boundaries are independently covered. CRM passed type checking, 1,151 tests and production build. Isolated Chrome verified the escalation review, case type, deadlines and snooze preview. |
| D5-MANAGEMENT | Connect scoped reports and versioned settings with clear filter and coverage states. | passed | Native ffae01b passed type checking, lint and 571 tests. Full CRM verification passed type checking, 1,155 tests and production build. Offline isolated Chrome exercised field insertion, review, validation, stale drafts, blocked handoff, changed enquiry versions and anchored deadline navigation. Source checks cover complete, partial and zero bases, changing filters mid-read, access after backgrounding and preserving settings drafts. |
| D6-STUDIO | Connect publishing, restricted roles and remaining local queues. | passed | Source and isolated integration passed. Native 20ecafb passed lint, types and 592 tests. CRM passed type checking, 1,165 tests and build. Editor preview, versioned review, publisher visibility, team routes, six scoped queues and expense retries covered. See [[Changes/2026-12-16#D6 and the paired preview]]. |
| D7-STAFF-INSTALLER | Verify a signed Android build with the light original-logo login, matching Android identity, web return and protected installer against local staff fixtures. | passed | Staff source 6bbfa73 and release tools fca0109. Android build 7 matched the original 1.0.4 signer. API 36 upgraded 5 → 6 → 7 and retained app UID and first-install time. Offline startup and cold reopen showed the light login. Web at 320, 390 and 1376 px, six sample roles, digest refusal, full download checksum, older API coexistence and monthly and yearly PKR role checks passed. CRM types, 1,173 tests, production build and paired check passed. Mobile types, lint, 624 tests, Android and iOS exports and native compatibility guard passed. No production claim. |
| D7-STAFF-WORKFLOW | Verify post-build recovery, lead follow-ups, office scheduling, picker handling and control layout. | passed | Staff 3aa6a69 on main. Android API 36 force-stop and picker cancellation, 638 tests, lint, types, both exports and build 7 compatibility passed. CRM typecheck, 1,178 tests, build, paired recovery and 7,189 control measurements in 420 views passed. See [[Changes/2026-12-21#Staff workflow checkpoint]]. |
| D7-ACCEPTANCE | Verify the remaining route, lifecycle and accessibility matrix and signed release compatibility. | pending | Synthetic case conflicts, lost replies, checklist denial and document picker cancellation passed. Physical pending-work continuity, real attachment interruption, spoken accessibility, iOS interaction, target sign-in and controlled update activation remain open. See [[Changes/2026-12-21#Staff workflow checkpoint]]. |

## Exact next actions

1. Use the operator handoff for the pinned CRM release. Record a sanitized deployment report, actual PM2 cwd and revision, schema and anonymous checks, approved test-role reads, PKR readiness and authenticated installer digest. Use one physical phone for a direct 1.0.4 → 1.0.5 (7) update with protected test drafts and pending work. Keep the existing app. Resolve any mismatch before wider installation.
   Files: `deploy/STAFF-ANDROID.md`, `scripts/check-staff-schema.mjs`, `scripts/check-crm-edge.mjs`, `scripts/check-staff-session.mjs`, `deploy/FINANCE-PKR.md`, `../Proconsulting-App/docs/MOBILE-1.0.5.md`

2. On a designated pilot, exercise a physical file provider, camera and permission loss during an attachment, stale access and changes between app restarts. Confirm a single saved result. Reuse the synthetic checks already passed.
   Files: `docs/PAIRED-PREVIEW.md`, `tests/helpers/paired-preview.mjs`, `app/admin/mobile-api.ts`, `../Proconsulting-App/src/Applications.tsx`, `../Proconsulting-App/src/DocumentUpload.tsx`, `../Proconsulting-App/docs/DEVICE-ACCEPTANCE.md`

3. Finish physical spoken TalkBack, iOS VoiceOver and the pending accessibility matrix. Exercise a separately approved compatible update, restart and rollback with synthetic saved work on a designated pilot. Do not publish to staff for testing.
   Files: `../Proconsulting-App/docs/ACCOUNT-UPDATE-ACCEPTANCE.md`, `../Proconsulting-App/docs/DEVICE-ACCEPTANCE.md`, `../Proconsulting-App/context-vault/Over-the-air updates.md`, `../Proconsulting-App/scripts/check-android-update.mjs`

4. While physical acceptance remains external, implement the one-way Espo lead bridge first, then continue internal CRM work from the web guide.
   Files: `docs/ESPO-ONGOING-SYNC.md`, `scripts/espo-lead-import.mjs`, `context-vault/Web UI Redesign.md`

## Known risks and unfinished work

- Build 7 predates Staff 3aa6a69. Neither the paired server changes nor a compatible Staff update are confirmed deployed. See [[Changes/2026-12-21#Staff workflow checkpoint]].
- The signed installer is separate from the Staff source repository. The 1.0.4 runtime cannot receive 1.0.5 OTA updates. Do not distribute intermediate build 6 or the separate sample APK. An Expo download is temporary.
- Only synthetic accounts were used. Emulator identity continuity does not prove physical pending-work retention or server acceptance. The test run first exposed a stale empty-settings assertion. The corrected check covers the single installer link and denial of privileged destinations. All repository checks now pass.
- Keep currency and draft identity bound to the original record. No silent conversion, repeated submission or loss of a blocked draft.
- Ghost delivery stays active. Espo import and recovery remain outside scope. No duplicate import, lock change, production or provider action from this plan.
- Historical observations and unresolved checks from other workflows are indexed in [[History/Checkpoint reference]]. Consult the relevant evidence when switching scope.

## Verification

- **passed**: `npm run typecheck` (2026-12-21T08:37:06.636Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-BQwFMV/typecheck.log`
- **passed**: `npm run test` (2026-12-21T08:38:11.250Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-BQwFMV/test.log`
- **passed**: `npm run build` (2026-12-21T08:38:19.401Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-BQwFMV/build.log`

Source inventory matches verified checkpoint: **yes**. Passing general checks does not automatically complete feature acceptance.

## External state

- **gitBranch**: crm-workspace
- **mobileDashboardDesign**: Use the single mobile guide. Light login with the original colour logo and bundled study-abroad illustration supersedes the prototype. The dashboard still respects appearance choice.
- **nativeSource**: Staff main 3aa6a69 pushed. Android and iOS export passed. Checked Android preview runtime 1.0.5 build 7. No newer release.
- **emulatorControl**: Approved emulator only. Android API 36 confirmed restart with scoped synthetic work, Help with keyboard, scheduling and picker cancellation. See the 35-route Staff report.
- **production**: No deployment by this session. The last supplied CRM checkout was detached at 6456c0d. Earlier live anonymous checks showed core routes and some missing newer endpoints. Obtain the actual served revision and use [[06 Deployment]]. Ghost and Espo remain unchanged. Live PKR and schema acceptance are pending.
- **documentEmail**: Default off. Only synthetic worker and client verification. No deployment, provisioning, sender validation or customer contact.
- **dailyOperations**: Source and synthetic local checks only. Calendar and inbox links keep whitelisted filter values. No change to deployed versions, roles, schema or worker activation.
- **managementReports**: Local source and isolated checks only. Optional enquiry field support needs a coordinated upgrade and the new private template attribute. No flags, schema, message delivery or production releases changed.
- **pairedPreview**: Local fixtures only. Lost replies, denied access, case conflict, two distinct tasks, follow-ups, finance and reporting passed. Seven widths across six roles passed.
- **releaseBoundaries**: An internal EAS Android build completed on 17 December. The signed APK, original signer, preview runtime, staged digest and emulator 5 → 6 → 7 sequence passed. First attempt stopped on an absolute project path and was superseded by a clean archive. No OTA, public release, production write, import or iOS binary. See [[Changes/2026-12-17#Signed Staff and light sign-in]].

[[Feature Ledger]] · [[03 Implementation Status]] · [[05 Maintenance]]
