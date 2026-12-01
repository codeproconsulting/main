---
tags: [roadmap, implementation]
updated: 2026-10-29
---
# Roadmap

## Current increment

CMS-02, CMS-03, MEDIA-01 and REMIND-01 are verified locally (media/reminders also passed isolated real Appwrite checks). Start the next bounded **DOC-01** session, as specified in [[Session Wall]]. Keep one feature active, finish its acceptance checks, and record evidence before selecting another feature. [[Feature Ledger]] distinguishes staged modules from verified and planned work. General typecheck/tests/build checks do not close a feature automatically.

## Next increments

1. Appwrite-backed public content adapters, Ghost migration tooling, source preservation, media/URL reconciliation, and staged cutover.
2. Durable reminder outbox, scheduler, delivery retries, quiet hours, first-contact escalation, and provider email configuration.
3. Rich-text editing, revisions, review approval, previews, scheduled publishing, and redirect management.
4. Applications/cases, appointments, private documents, destination checklists, and deadlines.
5. Team-scoped managers, invitations/deactivation, assignment reconciliation, advanced reporting, exports, and distributed transactions.
6. WhatsApp/SMS/calendar/mailbox integrations, financial workflows, and a future client portal as separately configured features.

The detailed requirements and acceptance gates remain in `docs/CRM-CMS-APPWRITE-IMPLEMENTATION-PLAN.md`. Progress is recorded in [[03 Implementation Status]] and [[Changes/2026-10-29]].

CAL-01 appointments and DOC-01 private documents are accepted locally. TEAM-01 staff access is verified locally. REPORT-01 operational reporting and CSV export is verified locally. CRM-02 advanced lead operations is the next planned feature. DOC-01 production gates are tracked in [[06 Deployment]].

CRM-02 manual entry and normalized search passed local acceptance. The next CRM-02 slice is contact/enquiry separation and duplicate review.

CONSULT-01 consultation tracking passed local acceptance. Resume CRM-02 with contact/enquiry separation and duplicate review.

MOB-01 mobile builds are available for Android and iOS simulator testing. Live mobile sign-in requires the CRM HTTPS certificate and release. Resume CRM-02 as recorded in [[Session Wall]].

## Native follow-up lifecycle — 21 November

MOB-05 consultations, MOB-06 consultation reporting and MOB-07 follow-up actions are now implemented and accepted locally. Production/server/OTA/device gates remain separate. Finance rollout was explicitly deferred. Resume the exact next bounded build recorded in [[Session Wall]] rather than the historical next-feature notes above.

## Retry-safe follow-up creation — 21 November

MOB-08 adds follow-up creation on native and makes the shared web path retry-safe. Existing lifecycle editing and consultation reporting remain locally accepted. Production and device delivery remain deferred; continue from the exact next build in [[Session Wall]].

## Native appointments — 22 November

MOB-10 adds native appointment tracking/outcomes. Creation and rescheduling still use web. Device/server delivery is separate from local acceptance; resume the next bounded action in [[Session Wall]].

## Native appointment rescheduling — 22 November

MOB-11 completed local acceptance for native rescheduling. Next is online native booking creation from an assigned enquiry with duplicate prevention on retry. See [[Session Wall]].

## Blog Studio authoring — 22 November

The comprehensive web authoring pass is locally verified. Ghost migration acceptance and a native publishing interface remain separate work. The session wall retains the previously queued native appointment booking work.

## Native appointment booking — 23 November

The native booking workflow is feature-tested. The next planned mobile calendar feature is a read-only offline agenda within the existing encrypted workspace. Physical-device testing, the server release and the mobile update have separate acceptance steps.

## Offline mobile agenda — 23 November

MOB-13 completed the read-only native agenda. The next planned native workflow is the staff reminder inbox, reusing the existing web reminder permissions. VPS, mobile release and device verification are tracked separately.

## Native personal reminder inbox — 23 November

The native inbox is locally accepted. Next planned work is a scoped activity timeline in native lead details with the same restricted-manager visibility rules as the web CRM. [[Sessions/2026-11-23-02]]

## Native lead activity — 23 November

The native read-only timeline passed local acceptance. The next planned feature is adding an internal note from the native timeline with ownership checks and safe retry handling. [[Sessions/2026-11-23-03]]

## Native internal notes

Native internal notes passed local acceptance. Native application creation is the next planned feature.

## Native application creation

Native application creation passed local acceptance. The next feature extends the native application detail editor.

## Native application detail editing

The next planned mobile feature is application document status.

## Application document checklist

Application search and stage filtering are the next planned native feature.

## Native application search

The next planned application-list feature is a deadline view.

## Native application deadline filters

Next work is a native link from an application to its assigned lead.

## Application-to-lead navigation

The next native navigation feature is viewing existing applications from a lead.

## Lead applications

The next native navigation feature is a lead-scoped appointments list.

## Lead appointments

Next work adds the linked-lead action from appointment details.

## Appointment lead navigation

MOB-25 uses the existing scoped lead API to open appointment enquiries and returns to the original meeting. Pending edits require saving or reloading before navigation. CRM typecheck, 193 tests and build passed. Mobile typecheck, lint, 13 tests and both exports passed. Simulated controls verified draft protection, linked lead open, return and retained list scope. Mobile commit `711863e` is local. Publication and physical-device verification remain pending. [[Sessions/2026-11-25-03]]

## Native customer contact workflow

MOB-26 adds an online contact profile and explicit call, email and share actions. The profile includes enquiry source, service, destination, received date and next follow-up. It stays outside offline storage. Code lives in the CRM mobile API and the mobile checkout’s `src/ContactProfile.tsx`. CRM typecheck, 193 tests and build passed. Mobile typecheck, lint, 13 tests and both exports passed. Simulated controls verified call and email URLs, shared contact text and background clearing. API checks verified profile allowlisting and exclusion from workspace snapshots. Mobile commit `e084307` is local. Release and handset checks remain pending. [[Sessions/2026-11-25-04]]

## Original enquiry on mobile

MOB-27 projects intake-supported scalar fields through `app/admin/enquiry-profile.ts` into the online contact profile. Staff expand selectable text in the mobile contact panel. The saved workspace excludes this profile. CRM typecheck, 193 tests and build passed. Mobile typecheck, lint, 13 tests and both exports passed. Synthetic checks covered malformed and nested legacy values, zero and false, unknown keys, text bounds, expand and collapse, contact actions and background clearing. Mobile `8fe84ef` is local. Deployment, publication and handset checks remain pending. [[Sessions/2026-11-25-05]]

## Native follow-up history

MOB-28 provides completed and cancelled follow-ups with outcomes, paging and current task detail. The API uses personal scoped tasks and current lead access. The native component is `src/FollowUpHistory.tsx`. CRM typecheck, 193 tests and build passed. Mobile typecheck, lint, 13 tests and both exports passed. API checks covered authentication, invalid status, outcomes and reassignment. Simulated controls verified empty-page continuation, pagination, status reset, detail navigation and background clearing. Mobile `d603368` is local. Rollout and handset checks remain pending. [[Sessions/2026-11-25-06]]

## Lead follow-ups

MOB-29 extends the online history endpoint and native component with a fixed lead scope and open status. Each list checks current access and returns its lead scope for client verification. CRM typecheck, 193 tests and build passed. Mobile typecheck, lint, 13 tests and both exports passed. API checks verified scoped open tasks and invalid or unauthorized lead IDs. Simulated controls verified lead navigation, status switching, paging and task detail return. Mobile `0a17043` is local. Deployment, publication and handset checks remain pending. [[Sessions/2026-11-25-07]]

## Follow-up history position

MOB-30 stores status and page in the mobile workspace and reloads history when returning from detail. Scope changes and sign-out reset this navigation state. CRM typecheck, 193 tests and build passed. Mobile typecheck, lint, 13 tests and both exports passed. Simulated controls verified return to page two with its status intact and reset to page one on status change. Mobile `23f2411` is local. Publication and handset checks remain pending. [[Sessions/2026-11-28-01]]

## Saved application deadlines

MOB-31 adds a bounded, personal deadline section to the encrypted workspace and saved agenda. Closed cases are excluded, and timestamps use Karachi time. CRM typecheck, 193 tests and build passed. Mobile typecheck, lint, 13 tests and both exports passed. API checks verified current scope, closed case exclusion and response fields. SecureStore checks verified deadline restore and malformed-section removal. Mobile `187fcab` is local. Workspace interaction and physical-phone checks remain pending. [[Sessions/2026-11-28-02]]

## Offline deadline lifecycle

MOB-32 adds overdue and upcoming saved views and optional-query compatibility. CRM typecheck, 193 tests and build passed. Mobile typecheck, lint, 13 tests and both exports passed. Simulated workspace controls verified offline restart, partial indicators, overdue and upcoming filters, background hiding and signout. API checks verified legacy optional-query fallback while access failures remain errors. Mobile `bd85c67` is local. Rollout and handset acceptance remain pending. [[Sessions/2026-11-28-03]]

## Offline application browsing

MOB-33 adds up to 12 personal application summaries to the encrypted workspace and renders them in `src/SavedApplications.tsx` when offline. Local search and stage filters operate on the saved list. Optional-query fallback supports older installations. CRM typecheck, 193 tests and build passed. Mobile typecheck, lint, 13 tests and both exports passed. API checks verified personal scope and projection. Storage checks verified restore and malformed data handling. Simulated controls verified offline restart, search, stage filters, background hiding and signout. Mobile `e3a9e50` is local. Release and handset checks remain pending. [[Sessions/2026-11-28-04]]

## Mobile redesign programme

The planned six-phase execution programme is recorded in `docs/MOBILE-CRM-REDESIGN-PLAN.md`. Rendered previews established the navigation and density problems. Phase 1 covers the complete navigation foundation. Design implementation and physical-device acceptance are pending. Compatible updates can target the generated Android 1.0.4 preview runtime.

## Mobile navigation redesign

Continue phase 1 with complete form navigation guards and Android back/keyboard verification before moving to the next phase.

### Mobile phase 1 Router checkpoint

Primary/secondary file destinations, persistent workspace ownership, removal guards and top-level push normalization are implemented and locally accepted. MOBILE-REDESIGN-1 remains active for actual Android keyboard/back/safe-area/large-text and lifecycle acceptance. Phase 2 daily-work redesign is still planned; no unrelated module was started. See [[Session Wall]] and [[Sessions/2026-11-28-05]].

## Native manual enquiries — 29 November 2026

MOB-34 native manual entry closes a web/native parity gap with local source acceptance. Native/device/production gates remain separate. Next approved parity work: native saved lead stage/priority views using the existing private lead_views service; inspect scope and permissions before implementation.

## Native saved lead views — 29 November 2026

MOB-35 implements native private stage/priority saved views using the existing web service. Online lead filters now run before server pagination; search/pages/detail retain applied scope. The client rejects nonempty filters not echoed by an older server. A focused native route supports save/remove/select, stable uncertain retries, background/navigation protection and post-write list recovery. Refresh resets applied filters with search; urgent-first remains per-page. API/shared suite passed 27 tests; mobile typecheck/lint, 26 tests and both exports passed. Actual Router fixtures passed scoped pagination, private view workflow, expiry/unsupported-server rejection, retry/background, missing schema and access denial; compact previews inspected. No deployment, schema change, native tooling or OTA publication.

## Native assignment acceptance

MOB-36 native manager assignment is locally accepted. Manager-only bounded API projects active eligible assignee IDs/names and delegates changes to shared updateLead; version, lead/staff/calendar locking and linked transfer remain shared. Assignment ignores injected classification/follow-up fields. Native Edit panel requires a reason, protects other drafts, invalidates offline cache before write, freezes unknown handoff writes for operator review and guards stale asynchronous callbacks after unmount. Metadata reload never claims partial handoff reconciliation. Shared/API tests passed 38; mobile typecheck/lint, 27 tests and both exports passed; actual Router synthetic cache/stale/uncertain/save/reload checks passed. No deployment or OTA. Directory uses existing 100-active-staff cap; an absent owner is labelled not listed, not assumed inactive.

## Confirmed-contact native acceptance

MOB-38 native confirmed-contact enquiry browsing is locally accepted. Manager-only GET contact-enquiries reuses linkedContactProfile and revalidates anchor contact group/version and current staff after read. Projection excludes other enquiry phone/email, raw owner IDs and internal details. Native read-only list supports paging, empty-page continuation, guarded detail and return to the original anchor/page, reload and access-denial cleanup. Actual Router synthetic scope/error/return checks passed; preview inspected. No contact mutation, merge, offline storage, schema changes, deployment or publication.

## Shared snooze acceptance — 30 November 2026

REMIND-02 snooze is locally accepted on web/native. Shared task mutation accepts finite 1h/1d/3d presets, advances from later of due/server now, requires a reason, increments version and records Follow-up snoozed. API tests reject invalid presets, stale/closed tasks and exclude old-version reminders. Web conditional form duration/reason submission and native reason/payload/uncertain reload checks passed; screenshot inspected. Mobile capability flag hides snooze on older servers. No schema, native dependency, provider activation or release changes. Recurrence and escalation remain separate backlog.

## Recurring follow-up source acceptance — 30 November 2026

REMIND-03 source workflow is locally accepted: anchored daily/weekly/monthly creation, completion with one deterministic pending successor, confirmed activation, manager recovery on web/native, cancellation and anchor-preserving snooze. Failure tests cover each persistence stage, lost acknowledgements, duplicate/concurrent requests, scope/version/active-owner guards, pending handoff, duplicate blockers and stale/pending reminder exclusion. Web rendered controls and actual Expo Router synthetic native flows passed, including uncertain retry/freeze/reload and capability compatibility. Native typecheck/lint, 28 tests and both platform exports passed. General CRM checks are recorded in [[Session Wall]]. No schema provisioning, VPS deployment, worker activation, Android tooling, physical-device acceptance or OTA publication. Default-off flag remains required; retained locks need targeted operator reconciliation after owners stop.

## Overdue escalation source — 30 November 2026

REMIND-04 overdue escalation source is connected across worker, web and native; final general acceptance/checkpoint remains to record. Source-dependent tests run synthetically. Provisioning, worker activation, deployment, physical-device and OTA checks remain separate deferred gates. Task types/priority/completion metadata remain approved follow-up source work in section 8.

## Task classification and completion source — 30 November 2026

REMIND-05 is locally verified for task classification and completion metadata across web/native, including recurring successors and scoped completed history. General/feature checks passed; schema and releases remain separately deferred. Delegation and configurable reminder offsets remain approved task-workflow backlog from section 8.


## REMIND-06 observed source drift — 30 November 2026

Resume REMIND-06 final verification and checkpoint reconciliation, rather than starting unrelated work. Shared lifecycle, web task review and native delegation are implemented in the working trees. Confirm native bundle outcomes and rendered evidence, review unresolved failures, then update structured acceptance and continuation actions. Provisioning, deployment, worker activation, Android/device testing and publication remain deferred.

[[Session Wall]] · [[Feature Ledger]] · [[05 Maintenance]]


## Task delegation source acceptance

REMIND-06 source acceptance is now complete, superseding the maintenance-only pending observation above. Final CRM verifier `/tmp/proconsulting-delegation-checkpoint.log` passed typecheck/tests/build. Native typecheck/lint, 28 tests and Android/iOS exports passed; rendered web/native workflows and phone-width screenshot reviewed. Native checkpoint 05c0659 is local only (no remote). Tests cover scoped grants, audit/retry failures, current identity, recurrence/handoff, reminders and guarded contact/cache behavior. All three structured source criteria passed. Schema, deployment, worker activation, Android/device acceptance and APK/OTA remain deferred; flag default-off. Next approved source focus is task reminder offsets (section 8).


## REMIND-07 policy prerequisite

Started REMIND-07 configurable task reminder times from approved section 8 after pushed delegation 7696a76 (native 05c0659 local only). Contract `docs/TASK-REMINDER-OFFSETS-PLAN.md`; pure parser accepts bounded canonical 0/60/1440-minute offsets with mandatory due reminder, shared trigger windows suppress missed advance reminders at/after due, and optional notice validation preserves legacy due behavior. Targeted 43 tests passed in `/tmp/proconsulting-offset-policy.log`. This prerequisite is not wired into persistence, worker, inbox capability or clients; feature acceptance stays pending. No schema, deployment or publication.


## REMIND-07 connected source workflow

REMIND-07 now connects canonical reminder times to creation retry binding, reasoned/versioned settings edits, recurring successors, bounded worker queries and current inbox validation. Web/native controls are capability-gated; due-only IDs and escalation use the actual deadline. Advance notices are in-app only and delegated provider exclusions remain intact. Connected 95 tests, rendered web/native checks and native typecheck/lint, 28 tests/both exports passed. Screenshots inspected. Optional task/notice fields remain unapplied, flag default-off; no release, worker activation, device or OTA acceptance.


## REMIND-08 connected source

REMIND-08 appointment reminder timing is connected across shared policy, booking/settings edits, worker/inbox and web/native controls. Manager-only canonical 60/1440-minute settings preserve retry/version/scope rules and existing one-hour IDs. One-day delivery is in-app only. Connected 72 tests passed, with earlier handoff regression; rendered web/native reason/version, uncertain reload, legacy hiding and booking retry checks passed. Optional appointments.reminderOffsets field and flag remain unapplied/default-off. Final general/native verification still required; no release, provider, device or OTA action.


## REMIND-09 maintenance observation — 1 December 2026

Continue REMIND-09 acceptance, starting with the settings GET returning 409 in the HTTP fixture. Inspect current case stage/deadline/assignment and the actual response before deciding whether source or test setup is wrong. Then finish failure/role/inbox tests, rendered web/native draft/cache/uncertain flows, native exports and required CRM verification. Do not begin another feature or enable release.

[[Session Wall]] · [[Feature Ledger]]


## REMIND-09 connected acceptance progress

REMIND-09 source is connected across shared settings/policy, worker/inbox, web and native controls. Explicit active global reviewer nomination creates no access grant and never broadcasts to the directory. Optional case offset/reviewer fields are source-only; flag remains default-off. Targeted 78 tests passed (`/tmp/proconsulting-case-reminder-guarded.log`), including lost/unknown writes, role guards, handoff and review delivery isolation. Rendered web/native cross-draft/cache/uncertain/reload/legacy checks passed; styled screenshots inspected. The earlier HTTP409 was correct for an empty deadline; the fixture now verifies rejection and sets a deadline through the API. Native typecheck/lint and 29 tests passed; final exports/general checks remain required. No deployment/provider/device/publication changes.


## Scoped web reminder navigation

REMIND-10 fixes the ledger-recorded web task reminder navigation gap. `notification-links.ts` routes task/escalation notices to `/admin/tasks/:id` only when the existing task-workspace capability is enabled; legacy disabled mode keeps lead links, and appointment/case/review targets remain their scoped record routes. `requireStaff` continues denying restricted managers at the inbox boundary (the initial test assumption that they could load legacy links was corrected; no permissions widened). IDs are URL-encoded. Targeted 48 tests passed in `/tmp/proconsulting-reminder-links-scope-accepted.log`; rendered actual Notifications view verifies all five targets, task click and disabled fallback (`/tmp/proconsulting-reminder-links-rendered.log`). No native source, schema, worker, provider or release change. General verification pending.


## MOB-39 durable note prerequisites

MOB-39 next connects explicit queueing to LeadTimeline, preserving the original server submission ID after uncertain delivery. Add same-account pending-note review/sync/discard UI and foreground/expiry/account/update guards. Validate actual Router restart and failure flows before feature acceptance; Android/device and publication remain deferred.


## MOB-39 connected native workflow

MOB-39 connected acceptance is in final verification. One explicit remaining offline gap is note creation from a saved enquiry after cold offline start: current queueing requires an already loaded online form and server nonce. Keep that as the next named source workflow, with current permission checks and no fresh-ID uncertain retry.
