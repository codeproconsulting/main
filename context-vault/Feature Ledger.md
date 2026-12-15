---
tags: [features, delivery, continuation]
---
# Feature ledger

Only **one feature** is the active session focus. “Code staged” means implementation exists but acceptance checks are incomplete. Global build success does not prove a feature works end to end. Keep the original comprehensive plan as the scope reference.

| ID | Feature | State | Remaining acceptance / dependencies |
| --- | --- | --- | --- |
| CORE-01 | Staff authentication, lead intake, counselor scope, original dashboard | Verified foundation locally | Production login, proxy, runtime key, and regression checks after subsequent changes |
| BRAND-01 | Repository logo and pink/blue/navy branding | Verified locally | Preserve throughout all new screens |
| CMS-02 | Ghost draft import and public-read readiness | Verified locally | Five acceptance checks pass; 32 tests/build/typecheck pass; no public cutover |
| CMS-03 | Visual editor, revisions, scheduled publishing | Verified locally | Six acceptance checks passed; 48 tests/build/typecheck and isolated browser workflow pass; production runner disabled, recovery limits documented |
| CMS-04 | Public content migration cutover | Planned | Historical URLs/redirects, media review, untagged post decision, publication reconciliation, provider switch and rollback rehearsal |
| MEDIA-01 | Editorial image uploads/publication | Verified locally + isolated Appwrite | Upload/permission/failure tests and browser toggle flow pass; private schema/default and real disposable storage check verified. Public website route rollout and VPS checks remain separate |
| REMIND-01 | In-app background reminders | Verified locally + isolated Appwrite schema | Due-task-only delivery, retries/dedup, current-scope inbox, task lifecycle, health and fail-closed recovery tested. VPS activation pending; appointment reminders verified in isolated worker and Chrome; case reminders verified in isolated worker and Chrome; provider reminders gated |
| REMIND-04 | Configurable overdue task escalation | Locally verified | Global management settings on web/native, deterministic private notifications and current-scope inbox; schema/worker/rollout/device/OTA deferred |
| REMIND-05 | Task classification and completion tracking | Locally verified | Web/native create/edit, recurring propagation, completion times, scoped completed history and safe offline classification; schema/rollout/device/OTA deferred |
| CASE-01 | Applications and immigration cases | Verified locally | Required fields/service stages, scoped lifecycle, handoff/recovery and built-app browser acceptance pass; VPS rollout and case reminder adapter pending |
| CAL-01 | Appointment booking | Verified locally | Conflict, timezone, outcome, scoped handoff and recovery tests plus built-app browser acceptance passed. Production rollout and reminder adapter pending |
| DOC-01 | Private client documents | Verified locally + isolated Appwrite storage | Synthetic scanner and built-app workflow passed. Real daemon acceptance, additive schema and VPS rollout pending |
| TEAM-01 | Team roles and deactivation | Verified locally | Role guards, handoff, revocation retry and retained locks passed. Staff schema and live Appwrite session acceptance pending |
| REPORT-01 | Operational counts and CSV export | Verified locally | Bounded totals, role gates, exact cap, audit and CSV safety passed. VPS smoke checks pending |
| CONSULT-01 | Counselor and destination consultation tracking | Verified locally | Browser recording and combined filters passed. Private collection provisioned; VPS smoke checks pending |
| MOB-01 | React Native staff app | Native preview builds verified | Android APK and iOS simulator archive available. CRM TLS and physical-device acceptance pending |
| MOB-02 | Native staff CRM | First slice implemented locally | Native lead/follow-up reads, warm offline snapshot, and encrypted cold-start read-only cache in the mobile repository (native build acceptance pending). Requires device acceptance, valid CRM TLS and API rollout. Editing, durable offline and feature parity remain open |
| MOB-03 | Shared mobile and web lead editing | Synthetic cross-platform update checks passed | Stage/priority, closure reasons, stale edit rejection and audit. Live release and physical-device acceptance pending |
| MOB-04 | Native lead search and pagination | Implemented locally | Synthetic API scope and query checks passed. Device checks after VPS rollout |
| CRM-02 | Advanced lead operations | Manual entry and contact search verified locally | Matching queries accepted by target Appwrite. Confirmed contact links implemented and tested synthetically. Chrome contact workflow passed in the isolated preview. Target contact-group schema and synthetic storage smoke passed. Production app rollout pending. Duplicate archive and restore verified locally and in target storage. Read-only linked contact profiles are implemented and verified synthetically. Shared contact master editing is locally accepted; full duplicate merge and its remaining dependencies are open. Saved stage/priority views verified in Chrome and target storage. Bulk stage and priority verified in synthetic service tests and Chrome. Bulk counselor assignment and owner filtering verified locally, with target unassigned query accepted. Duplicate archive review implemented and tested. Read-only dependency comparison and several individually supervised dependency moves are implemented; a full automatic merge remains unfinished. New search fields and backfill are pending on the VPS |
| CRM-03 | Assignment and team scopes | Manager-triggered routing verified locally and in target storage | VPS runtime acceptance, automatic intake worker verified locally and in target queue storage; activation pending, team-scoped web lead access and classification tooling verified; team administration and manager scope configuration verified in Chrome; read-only team linked queues verified in Chrome and target queries; team follow-up edits verified in Chrome; scoped application edits verified in Chrome; scoped appointment edits verified; aggregate reports verified in Chrome and target queries; team CSV verified in Chrome and target query; team consultation reads verified in Chrome and target query; team recording verified in Chrome; team document metadata verified; scanned downloads verified in Chrome; team reviews and opted-in uploads verified in Chrome; production scanner and activation pending |
| OPS-02 | Audit remediation | Implemented locally | Schema and local candidate intake verified against Appwrite. Target proxy and native device acceptance pending |
| OPS-01 | Production operations | Planned | Deployment access, existing edge, DNS/TLS, backup/restore, monitoring, narrow runtime key, stale-lock recovery |
| COMMS-01 | Email/WhatsApp/SMS delivery | Resend outbox and opt-in staff reminders and signed delivery events and suppression verified synthetically and against target query shapes; owner/admin email delivery dashboard and self-service staff consent implemented; local end-to-end pilot passed; consent attribute provisioned and Appwrite preflight passed; live pilot pending CRM TLS and Resend setup | Resend selected for email; verify sender/domain, server API/webhook adapter, durable outbox, retries, suppression and delivery tests. WhatsApp/SMS undecided; no provider activated |
| FIN-01 | Owner office expense register | Implemented on web and native mobile; Appwrite schema and synthetic storage verified | Browser/device acceptance and VPS rollout pending. GBP, monthly cap 1,000. Void corrections and optional payee/payment/reference and monthly search filters and copy-as-new entry implemented; one scanned receipt per expense implemented; production scanner and device checks pending |
| MOB-05 | Native per-lead consultations | Implemented and verified locally | Scoped history, paging and retry-safe completed-session recording share the web service. API tests, component browser check and mobile checks pass; server/OTA/device acceptance pending |
| MOB-06 | Native consultation reports | Implemented and verified locally | Counselor/destination/date filters, 25-row pagination and enquiry drill-down reuse web reports. Synthetic API, component browser and mobile checks passed; VPS/OTA/device acceptance pending |
| MOB-07 | Native follow-up lifecycle | Implemented and verified locally | Current detail, outcome, Complete/Cancel/Reschedule and stale/uncertain reload share web service. API and workspace component checks plus mobile checks passed; VPS/OTA/device acceptance pending |
| MOB-08 | Shared retry-safe follow-up creation | Implemented and verified locally | Stable task/audit IDs, retained web drafts and native lead form. Service/API, built web, native component and full checks passed; VPS/OTA/device acceptance pending |
| FIN-02 | Monthly office budgets | Implemented on web and native mobile; schema and synthetic storage verified | GBP budget versus active spend, versioned owner saves and yearly aggregate review/CSV. Deployment explicitly deferred by user on 21 November. Last probe: base edge passes; monthly/yearly Finance API routes return 404. VPS and device acceptance pending |
| EXT-01 | Calendar sync, payments, client portal | Planned | Separate requirements and provider setup after core acceptance |

## Completion rule

A feature closes only after its explicit acceptance checks pass, failures and permission boundaries are tested, deployment/configuration dependencies are documented, and the session wall records the evidence. Deployment is tracked separately. A blocked feature keeps its remaining work and can be deferred explicitly; it must not be silently marked complete.

See [[Sessions/2026-10-29-02]], [[03 Implementation Status]], and the full plan at `docs/CRM-CMS-APPWRITE-IMPLEMENTATION-PLAN.md`.

MOB-09 native applications: API and local component acceptance passed. Mobile checks and full main checks passed. Physical-device, VPS and OTA acceptance remain pending. Resume [[Session Wall]].

MOB-10 native appointments: scoped list/detail and versioned outcomes implemented locally. API/client/component checks passed; full-check evidence in [[Session Wall]]. Appointment creation/rescheduling, device and production acceptance remain separate.

## Native appointment rescheduling — 22 November

MOB-11 completed local acceptance for native appointment rescheduling. Release and physical-device checks remain pending. Evidence in [[Sessions/2026-11-22-03]].

## Blog Studio authoring — 22 November

CMS-05 Blog Studio rich authoring and private previews passed local acceptance. The feature reuses the existing Appwrite schema. Git release and production verification are separate. See [[Sessions/2026-11-22-04]].

## Native appointment booking — 23 November

MOB-12 native appointment creation is implemented and locally tested. Mobile checkpoint `6193625` is local to the mobile checkout. The matching API is included on the CRM feature branch. Release verification remains pending. See [[Sessions/2026-11-22-05]].

## Offline mobile agenda — 23 November

MOB-13 personal offline appointment agenda passed local service, storage and component acceptance. Mobile `aa25bfe` is local only. Release and handset checks are pending. [[Sessions/2026-11-23-01]]

## Native personal reminder inbox — 23 November

MOB-14 passed local acceptance for reminder paging, personal acknowledgements and native record links. Production release and physical-device verification are pending. Next planned feature is the native lead activity timeline. [[Sessions/2026-11-23-02]]

## Native lead activity — 23 November

MOB-15 is locally accepted. The next native timeline action is internal-note entry. Production and device acceptance remain pending. [[Sessions/2026-11-23-03]]

## Native internal notes

MOB-16 native internal notes passed local acceptance. [[Sessions/2026-11-23-04]]

## Native application creation

MOB-17 passed local acceptance. [[Sessions/2026-11-23-05]]

## Native application detail editing

MOB-18 native application detail editing passed local acceptance. [[Sessions/2026-11-23-06]]

## Application document checklist

MOB-19 document checklist passed local acceptance. [[Sessions/2026-11-23-07]]

## Native application search

MOB-20 native application search passed local acceptance. [[Sessions/2026-11-23-08]]

## Native application deadline filters

MOB-21 native deadline filters passed local acceptance. [[Sessions/2026-11-23-09]]

## Application-to-lead navigation

MOB-22 application-to-lead navigation passed local acceptance. [[Sessions/2026-11-24-01]]

## Lead applications

MOB-23 lead application navigation passed local acceptance. [[Sessions/2026-11-25-01]]

## Lead appointments

MOB-24 lead appointment navigation passed local acceptance. [[Sessions/2026-11-25-02]]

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

MOBILE-REDESIGN-1 is in progress. File-based Router destinations, shared authenticated state, grouped role menus and draft/removal guards passed local integration checks (20 mobile tests and both exports). Native Android acceptance remains pending; no publication. [[Sessions/2026-11-28-05]]

MOBILE-REDESIGN-2 is active: Today and lead discovery. Phase 1 remains locally verified with native acceptance deferred by user.

Phase 2 Today and lead discovery local acceptance passed, including compact rendered search/paging/filter checks. Production publication and phase 1 native acceptance remain separate.

MOBILE-REDESIGN-3 is active: lead sections and focused editing. Initial draft-retention checks pass; complete workflow acceptance remains pending. Phase 2 local acceptance is complete.

Phase 3 lead workspace local acceptance passed, including save/retry, hidden drafts, linked returns and access denial. Phase 4 operational screens are next; phase 1 native acceptance stays deferred.

MOBILE-REDESIGN-4 is active: operational screens. Shared office-time display is implemented; practical date/time entry and complete acceptance remain pending.

Phase 4 local acceptance passed for operational date-entry and existing guarded workflows. Phase 5 offline/account/update source work is next; native acceptance and publication remain separate.

MOBILE-REDESIGN-5 is active. Account and guarded manual update source checkpoint tested locally; offline lifecycle review and real delivery remain pending.

## Mobile storage recovery — 29 November 2026

Phase 5 source recovery acceptance passed: temporary read errors preserve saved data, startup/account retry works, failed removal is visible/retryable, expiry clears status and account replacement stays isolated. Mobile e673e4f local only. Physical-device/update-delivery gates remain pending. Continue approved phase 6 source work.

## Mobile role workflows — 29 November 2026

Phase 6 role workflows are locally accepted: result-first consultation reports with retained applied query/page and enquiry return; focused Finance Spending/Record/Budget sections, protected copy and uncertain retry, persistent bottom navigation and background-preserved forms; unread reminder triage with loaded-page counts, retained cursor filter and acknowledgment guard. Finance denial clears annual/monthly data and rechecks access. Mobile typecheck/lint, 24 tests and both exports passed, as did actual Router synthetic role/failure/background checks and the account-recovery regression. Screenshots at 390×844 and settled 320×568 inspected. Native/device/update delivery and deployed endpoint/role acceptance remain pending; no installation/publication/deployment.

## Native manual enquiries — 29 November 2026

MOB-34 native manual enquiries are implemented and locally accepted. A bounded authenticated manual-lead resource reuses the web service and returns only ID; actor-based deduplication, assignment and normalization remain shared. Native route/form retains memory-only drafts, freezes ambiguous retries, protects navigation/background state and invalidates offline data before writes. API/client and actual Router fixtures passed; mobile typecheck/lint, 25 tests and both exports passed. No schema/native change, deployment or publication; process-death/durable offline drafts remain unimplemented.

## Native saved lead views — 29 November 2026

MOB-35 implements native private stage/priority saved views using the existing web service. Online lead filters now run before server pagination; search/pages/detail retain applied scope. The client rejects nonempty filters not echoed by an older server. A focused native route supports save/remove/select, stable uncertain retries, background/navigation protection and post-write list recovery. Refresh resets applied filters with search; urgent-first remains per-page. API/shared suite passed 27 tests; mobile typecheck/lint, 26 tests and both exports passed. Actual Router fixtures passed scoped pagination, private view workflow, expiry/unsupported-server rejection, retry/background, missing schema and access denial; compact previews inspected. No deployment, schema change, native tooling or OTA publication.

## Native assignment work in progress

MOB-36 is in progress. Added manager-only native assignment metadata/action adapters using shared updateLead. The adapter preserves server stage/priority/nextFollowUp and returns ID/version only. Targeted API regression and typecheck passed for role denial, safe projection, stale version and injected-field rejection. Transfer/partial-handoff failure acceptance and native UI remain pending; this is not feature completion or deployment.

## Native assignment acceptance

MOB-36 native manager assignment is locally accepted. Manager-only bounded API projects active eligible assignee IDs/names and delegates changes to shared updateLead; version, lead/staff/calendar locking and linked transfer remain shared. Assignment ignores injected classification/follow-up fields. Native Edit panel requires a reason, protects other drafts, invalidates offline cache before write, freezes unknown handoff writes for operator review and guards stale asynchronous callbacks after unmount. Metadata reload never claims partial handoff reconciliation. Shared/API tests passed 38; mobile typecheck/lint, 27 tests and both exports passed; actual Router synthetic cache/stale/uncertain/save/reload checks passed. No deployment or OTA. Directory uses existing 100-active-staff cap; an absent owner is labelled not listed, not assumed inactive.

## Native owner filter in progress

MOB-37 is in progress: manager-only owner directory projection and owner-aware native lead paging added. The server validates owner IDs, supports unassigned via the existing shared service and denies counsellor owner filters. Native filter drafts include an online-only assignee selector; saved stage/priority views do not save owners. API tests passed role denial, safe projection, unassigned and selected-owner scope. Native rendered/pagination/cancellation acceptance remains pending; no release.

## Owner filter rendered acceptance

MOB-37 native owner filtering passed rendered manager apply/cancel, combined owner/stage/priority/search paging, record return, saved-view owner clearing and counsellor visibility checks. Compact visual review exposed controls squeezed by static filter layout; expanded filters now use a scrollable panel and temporarily hide the result list/summary. Apply is reachable at 320x568. Metadata and owner IDs remain online-only; existing shared staff directory cap applies. Native API/client tests and typecheck/lint pass. Final bundles/general checks and checkpoint remain pending.

## Native linked contact enquiries in progress

MOB-38 linked-contact browsing is in progress. Added a manager-only native GET contact-enquiries adapter over linkedContactProfile, with minimal anchor/row projection and group/version revalidation after reads. Native route/component provides paging and record drill-down/return; source flag exposes entry only to management for confirmed groups. API tests pass projection privacy, 27 linked rows across pages, changed-group rejection, missing group and counsellor denial. Native client test added. Rendered acceptance and final bundles remain pending. No deployment, schema change or publication.

## Confirmed-contact native acceptance

MOB-38 native confirmed-contact enquiry browsing is locally accepted. Manager-only GET contact-enquiries reuses linkedContactProfile and revalidates anchor contact group/version and current staff after read. Projection excludes other enquiry phone/email, raw owner IDs and internal details. Native read-only list supports paging, empty-page continuation, guarded detail and return to the original anchor/page, reload and access-denial cleanup. Actual Router synthetic scope/error/return checks passed; preview inspected. No contact mutation, merge, offline storage, schema changes, deployment or publication.

## Shared follow-up snooze in progress

REMIND-02 snooze is in progress across shared service, web and native. Added finite 1h/1d/3d deadlines from max(current due, server now), required reasons, task version increments and distinct audit event. Web form shows duration only for snooze; native capability flag avoids offering it on older servers. API/time tests pass valid/invalid presets, future deadline preservation and stale version rejection. Native typecheck/lint pass. Reminder invalidation and rendered UI acceptance remain pending; no schema or release changes.

## Shared snooze acceptance — 30 November 2026

REMIND-02 snooze is locally accepted on web/native. Shared task mutation accepts finite 1h/1d/3d presets, advances from later of due/server now, requires a reason, increments version and records Follow-up snoozed. API tests reject invalid presets, stale/closed tasks and exclude old-version reminders. Web conditional form duration/reason submission and native reason/payload/uncertain reload checks passed; screenshot inspected. Mobile capability flag hides snooze on older servers. No schema, native dependency, provider activation or release changes. Recurrence and escalation remain separate backlog.

## Recurrence contract and calendar prerequisite

REMIND-03 recurrence is in progress. Added docs/FOLLOW-UP-RECURRENCE-PLAN.md with anchored calendar, cancellation, idempotent successor/pending visibility and partial-write recovery requirements. Added isolated task-recurrence calendar helper/tests for missed dates, early completion, office timezone, month-end clamp and leap-year behavior. This helper is not wired into task creation/completion: persistence, schema, worker/read-side gates and web/native controls remain unimplemented. No schema or deployment changes.

## Recurrence schema/state prerequisite

REMIND-03 schema/state prerequisite added: optional task recurrence rule, anchor, parent ID/version and next ID in the local schema definition and Task type. No schema was applied. Pending recurrence uses a distinct status so existing Open-only queue/reminder queries exclude it. A tested pure activation gate checks confirmed completed parent, IDs, version, lead, supported frequency and anchor. This is not yet wired to task persistence or readers; pending handoff handling, operation journal/recovery and UI remain required before enabling recurrence.

## Recurrence creation persistence in progress

Recurring task creation is now wired behind the default-off CRM_TASK_RECURRENCE_ENABLED gate. The shared service validates daily/weekly/monthly, binds rule to the existing deterministic submission/audit identity and stores the original normalized due timestamp as recurrenceAnchor. Tests pass disabled/invalid rules, identical replay, one task only and changed/removed-rule rejection. Mobile creation adapter forwards and validates an explicit recurrence field rather than silently discarding it. Recurring completion intentionally fails closed until successor persistence/recovery is wired. Do not enable the flag or deploy this incomplete feature.

## Recurrence successor journal prerequisite

Recurrence persistence prerequisite: task-recurrence.server.ts now prepares a deterministic pending successor through a durable completion journal. It freezes the first requested deadline and verifies retries against actor, parent/version, outcome, owner and calendar payload. Lost journal/task acknowledgements are read back; one task/journal remains. A later retry cannot shift the due time. Tests pass replay and changed-context rejection. Parent completion/activation/recovery are still unwired; recurring completion remains fail-closed and recurrence remains off by default. No production writes or deployment.

## Recurrence completion/activation in progress

Recurring completion is now wired behind the existing default-off flag. Under lead/staff locks it revalidates actor and lead ownership, journals/prepares one pending successor, confirms the versioned parent completion (including lost-write readback), then activates the successor and completes its journal. Activation verifies parent/link metadata and never reopens an already active or completed successor. Tests pass complete-once, stale repeated completion, activation replay and closed successor preservation. Partial-write recovery entry points, pending-task handoffs, capability/UI and full failure acceptance remain unfinished; do not enable or deploy recurrence.

## Recurrence recovery and pending handoffs in progress

Recurrence recovery service added: manager-only current-actor/lead/assignee/version checks, completed-parent/pending-successor activation through the same lead/staff locks, explicit audit and fail-closed uncertainty. Tests simulate activation outage after parent completion, verify pending child hidden from ordinary detail reads, deny counsellor/stale recovery and recover without duplicate tasks or version resets. Lead handoffs now include Pending recurrence tasks with Open tasks. Closed leads cannot generate/activate a successor. Production retained locks still require the documented targeted operator reconciliation; recovery never bypasses them. API/UI recovery and remaining failure/handoff acceptance remain pending; feature stays disabled.

## Recurring follow-up source acceptance — 30 November 2026

REMIND-03 source workflow is locally accepted: anchored daily/weekly/monthly creation, completion with one deterministic pending successor, confirmed activation, manager recovery on web/native, cancellation and anchor-preserving snooze. Failure tests cover each persistence stage, lost acknowledgements, duplicate/concurrent requests, scope/version/active-owner guards, pending handoff, duplicate blockers and stale/pending reminder exclusion. Web rendered controls and actual Expo Router synthetic native flows passed, including uncertain retry/freeze/reload and capability compatibility. Native typecheck/lint, 28 tests and both platform exports passed. General CRM checks are recorded in [[Session Wall]]. No schema provisioning, VPS deployment, worker activation, Android tooling, physical-device acceptance or OTA publication. Default-off flag remains required; retained locks need targeted operator reconciliation after owners stop.

## Next source focus: REMIND-04

Recurring follow-up checkpoint 830f711 pushed; mobile 999c90b local only. Started [[Sessions/2026-11-30-02]] for approved overdue task escalation. `docs/OVERDUE-ESCALATION-PLAN.md` specifies configuration, responsible management recipients, deduplication and current-scope web/native requirements; no escalation delivery implemented. Release gates remain deferred.

## Next source focus: REMIND-05

Manager escalation source ab286a6 pushed; native 0bba8fb local only. Started [[Sessions/2026-11-30-03]] and `docs/FOLLOW-UP-TASK-DETAILS-PLAN.md` for approved task type, priority and completion metadata across shared/web/native lifecycle. Metadata implementation remains planned. No infrastructure or phone release.

## Next source focus: REMIND-06

Task metadata/completion checkpoint 2cf4112 pushed; native 99f1e6b local only. Started [[Sessions/2026-11-30-04]] and `docs/TASK-DELEGATION-PLAN.md` for approved explicit delegation. Existing owner-equality assumptions require a coherent task-level authorization policy before implementation. No delegation behavior or external release yet.


## REMIND-06 observed source drift — 30 November 2026

REMIND-06 is implemented in the uncommitted shared/web/native working trees; the earlier planning-only entry is historical. Local CRM and rendered logs show successful checks, but this documentation review does not change the three pending acceptance criteria. Resume final evidence reconciliation and source checkpointing in an implementation session. No release or infrastructure action performed.

[[Session Wall]] · [[Feature Ledger]] · [[05 Maintenance]]


## Task delegation source acceptance

REMIND-06 source acceptance is now complete, superseding the maintenance-only pending observation above. Final CRM verifier `/tmp/proconsulting-delegation-checkpoint.log` passed typecheck/tests/build. Native typecheck/lint, 28 tests and Android/iOS exports passed; rendered web/native workflows and phone-width screenshot reviewed. Native checkpoint 05c0659 is local only (no remote). Tests cover scoped grants, audit/retry failures, current identity, recurrence/handoff, reminders and guarded contact/cache behavior. All three structured source criteria passed. Schema, deployment, worker activation, Android/device acceptance and APK/OTA remain deferred; flag default-off. Next approved source focus is task reminder offsets (section 8).


## REMIND-07 policy prerequisite

Started REMIND-07 configurable task reminder times from approved section 8 after pushed delegation 7696a76 (native 05c0659 local only). Contract `docs/TASK-REMINDER-OFFSETS-PLAN.md`; pure parser accepts bounded canonical 0/60/1440-minute offsets with mandatory due reminder, shared trigger windows suppress missed advance reminders at/after due, and optional notice validation preserves legacy due behavior. Targeted 43 tests passed in `/tmp/proconsulting-offset-policy.log`. This prerequisite is not wired into persistence, worker, inbox capability or clients; feature acceptance stays pending. No schema, deployment or publication.


## REMIND-07 connected source workflow

REMIND-07 now connects canonical reminder times to creation retry binding, reasoned/versioned settings edits, recurring successors, bounded worker queries and current inbox validation. Web/native controls are capability-gated; due-only IDs and escalation use the actual deadline. Advance notices are in-app only and delegated provider exclusions remain intact. Connected 95 tests, rendered web/native checks and native typecheck/lint, 28 tests/both exports passed. Screenshots inspected. Optional task/notice fields remain unapplied, flag default-off; no release, worker activation, device or OTA acceptance.


## Task reminder timing source acceptance

REMIND-07 local source acceptance complete: all three criteria passed. Final CRM typecheck, 247 tests and build passed (`/tmp/proconsulting-offset-checkpoint.log`). Native 22b6cbe local only; typecheck/lint, 28 tests and both exports passed. Rendered web/native reason/version, uncertain reload, legacy hiding and creation retry checks passed; styled screenshots inspected. Optional schema unapplied, flag default-off; no VPS, worker, provider, physical-device or publication action. Next approved source focus: appointment reminder timing from plan section 8.


## Appointment reminder timing source focus

Started REMIND-08 from approved plan section 8: appointment reminder times (24 hours and one hour). Contract inventories shared policy, worker, inbox, booking/calendar and email compatibility. Existing behavior remains one-hour-only; no new timing implementation or provisioning yet. Resume [[Sessions/2026-11-30-06]] and [[Session Wall]]. Prior task timing source de74fe0 pushed; native 22b6cbe local only.


## REMIND-08 connected source

REMIND-08 appointment reminder timing is connected across shared policy, booking/settings edits, worker/inbox and web/native controls. Manager-only canonical 60/1440-minute settings preserve retry/version/scope rules and existing one-hour IDs. One-day delivery is in-app only. Connected 72 tests passed, with earlier handoff regression; rendered web/native reason/version, uncertain reload, legacy hiding and booking retry checks passed. Optional appointments.reminderOffsets field and flag remain unapplied/default-off. Final general/native verification still required; no release, provider, device or OTA action.


## Appointment timing source acceptance — 1 December 2026

REMIND-08 source locally accepted after explicit handoff regression: final typecheck, 256 CRM tests and build pass in `/tmp/proconsulting-appointment-offset-final.log`. Native eb98bc0 local only; typecheck/lint, 28 tests and both exports passed. Rendered web/native reason/version, legacy hiding, uncertain reload and stable booking retry checks passed; styled screenshots inspected. All three source criteria passed. Schema unapplied, flag default-off; no deployment, worker activation, actual provider sends, device or OTA acceptance. Next approved source focus is application deadline timing/current management review.


## REMIND-09 maintenance observation — 1 December 2026

REMIND-09 is in progress: case reminder settings, selected reviewer and worker/inbox/web/native paths exist in uncommitted source. Targeted evidence is partial; the latest HTTP settings GET assertion returns 409 versus expected 200. All acceptance stays pending. Resume [[Sessions/2026-12-01-01]]; deployment/device/OTA gates remain deferred.

[[Session Wall]] · [[Feature Ledger]]


## REMIND-09 connected acceptance progress

REMIND-09 source is connected across shared settings/policy, worker/inbox, web and native controls. Explicit active global reviewer nomination creates no access grant and never broadcasts to the directory. Optional case offset/reviewer fields are source-only; flag remains default-off. Targeted 78 tests passed (`/tmp/proconsulting-case-reminder-guarded.log`), including lost/unknown writes, role guards, handoff and review delivery isolation. Rendered web/native cross-draft/cache/uncertain/reload/legacy checks passed; styled screenshots inspected. The earlier HTTP409 was correct for an empty deadline; the fixture now verifies rejection and sets a deadline through the API. Native typecheck/lint and 29 tests passed; final exports/general checks remain required. No deployment/provider/device/publication changes.


## Discovered reminder navigation follow-up

The web notifications view still routes delegated task notices through a lead link; task-only assignees may therefore meet a lead-access denial. Record this for a named follow-up after REMIND-09 rather than changing unrelated routing during its acceptance. Verify current task/detail link permissions and add rendered routing tests before marking it fixed.


## Application deadline reminder source acceptance

REMIND-09 source acceptance is complete (all three criteria passed). Final CRM typecheck/tests/build passed in `/tmp/proconsulting-case-reminder-final.log`; native 11a3160 local only, typecheck/lint, 29 tests and both exports pass. Rendered web/native reviewer/reason/version, cross-draft/cache/uncertain/reload/legacy checks and styled screenshots reviewed. The earlier HTTP409 was correct for a removed deadline; fixture setup now uses the normal API. Partial-handoff application view remains available with settings hidden; auth denials are not suppressed. Optional schema remains unapplied, flag off. No deployment/provider/device/publication. Next focus: REMIND-10 scoped web reminder links from the ledger.


## Scoped web reminder navigation

REMIND-10 fixes the ledger-recorded web task reminder navigation gap. `notification-links.ts` routes task/escalation notices to `/admin/tasks/:id` only when the existing task-workspace capability is enabled; legacy disabled mode keeps lead links, and appointment/case/review targets remain their scoped record routes. `requireStaff` continues denying restricted managers at the inbox boundary (the initial test assumption that they could load legacy links was corrected; no permissions widened). IDs are URL-encoded. Targeted 48 tests passed in `/tmp/proconsulting-reminder-links-scope-accepted.log`; rendered actual Notifications view verifies all five targets, task click and disabled fallback (`/tmp/proconsulting-reminder-links-rendered.log`). No native source, schema, worker, provider or release change. General verification pending.


## Scoped reminder navigation source acceptance

REMIND-10 source locally accepted. Enabled task/escalation notices now open the scoped task workspace; disabled legacy mode keeps lead links. Appointment/case/review destinations are unchanged. Restricted managers retain their existing web-inbox403; no access widened. Pure/API/workflow 48 tests and rendered Notifications targets/click/fallback checks pass. Final typecheck, 264 CRM tests and build passed (`/tmp/proconsulting-reminder-links-checkpoint.log`). No native, infrastructure or publication changes. Next approved source focus is durable queued native internal notes, with a contract required before implementation.


## MOB-39 durable note prerequisites

MOB-39 is in progress. Storage/identity prerequisites are tested and native 3710370 is local only; sync helper has six combined primitive tests with storage. Connected queue UI, pending view, root lifecycle and rendered acceptance remain open. Resume [[Sessions/2026-12-01-03]].


## MOB-39 connected native workflow

MOB-39 connected queue/review/sync/discard source is implemented; actual Router lifecycle/failure checks pass. Final check evidence and native checkpoint remain to be recorded. New discovered/remaining MOB-40 scope: cold-offline note creation from saved enquiries; current forms require an online-issued nonce. No release claim.


## MOB-39 source acceptance

MOB-39 connected source is locally accepted; all three criteria passed. Native 99c8c01 is committed locally (no remote); typecheck/lint, 35 tests and Android/iOS exports passed. CRM typecheck, 264 tests/build passed in `/tmp/proconsulting-offline-notes-connected.log`. Actual Router synthetic checks verify same-ID delivery recovery, cache/account/expiry/background/navigation/update isolation, background write completion/fresh form, review/privacy/discard and old sessions; phone-width screenshot inspected. No schema, VPS, real phone or OTA publication. Queue creation still requires an online-loaded form; MOB-40 saved-enquiry cold-offline creation is the exact next focus.


## MOB-40 maintenance observation

Saved-enquiry cold-offline notes are partially implemented, not accepted. API/cache/token prerequisites exist; the native form, root publication ordering and feature-specific failure/migration/lifecycle tests remain. All acceptance stays pending; resume [[Sessions/2026-12-01-04]].


## MOB-40 connected source checkpoint

MOB-40 connected source checkpoint: CACHE and TOKENS accepted locally; UI remains pending final dedicated expiry/account/update tests. Native e493050 local only. Continue [[Sessions/2026-12-01-04]], without release actions.


## MOB-40 local source acceptance

All three criteria pass. Dedicated actual Router lifecycle checks verify form expiry clearing, delayed-write navigation/update guard, background completion and account isolation in `/tmp/proconsulting-native-cold-lifecycle.log`. Prior cache/token/API checks and native 40 tests/typecheck/lint/exports plus CRM checks remain valid; no source changes since their checkpoint. Native e493050 local only, matching CRM 87bb893 pushed; no deployment/device/publication claim. Next source workflow: MOB-41 native private-document list and versioned review.


## MOB-41 native document review

Online enquiry document listing and shared versioned review are implemented in native 0b6dfa1 (local only) and matching uncommitted CRM API. API tests cover minimal scope, reassignment during list, saved review, stale version and invalid date/owner rejection. Rendered native list/edit/save/reload, draft, uncertain response and background checks pass. Native upload/download transport remains required parity work; no additional native dependencies or publication in this workflow. Resume [[Sessions/2026-12-01-05]].


## MOB-41 local source acceptance

MOB-41 source accepted with all three criteria passed. Lifecycle acceptance found and fixed a real background-unmount draft loss: the private review panel now remains mounted while its content is hidden and fresh access reload is required. Actual Router review/lifecycle tests pass legacy scan-required disable, delayed review navigation/update guard, background completion, saved reload, uncertain response and old-server fail-closed behavior. Phone-width screenshot inspected. Native cb1a0b5 local only: typecheck/lint, 41 tests and both exports pass. CRM general checks pass in /tmp/proconsulting-document-review-final-crm.log. No new dependency/runtime or infrastructure/publication action. Native upload/download parity is unfinished; next focus MOB-42 upload.


## MOB-42 server source progress

MOB-42 server prerequisites are implemented: optional stable immutable upload submissions, completed retry confirmation without duplicate file, changed-payload409, unresolved intent503 without file deletion/reupload, bounded authenticated multipart through shared scanner and current scope. Targeted 13 tests pass in /tmp/proconsulting-retry-upload-api.log; general verification is running. Native picker/transport/UI and runtime/file-lifetime acceptance remain unimplemented. No new dependency, schema, infrastructure or publication action.


## MOB-42 connected native acceptance progress

Native f0c10b4 adds source upload selection, temporary-copy management, immutable same-ID recovery and pre-dispatch current-access verification. /tmp/proconsulting-native-document-upload.log passes picker inactive/active lifecycle, draft/update/navigation blocking, lost reply same-ID retry, validation correction, discard cleanup failure, background delayed completion, permission change, late picker after session expiry, another account and absent older-server capability. Phone-width screenshot inspected. Helper tests verify bytes, body/headers, no original deletion and bounded temporary files. Native typecheck/lint, 44 tests and both exports pass. Runtime is deliberately isolated at1.0.5 with new native modules; no binary/OTA or VPS release. Main required checks pass in /tmp/proconsulting-native-upload-crm.log; final canonical deployment note is being reconciled before checkpoint.


## Discovered native dependency remediation

SEC-DEP-01: npm install audit reports 9 moderate and 1 critical transitive advisories. Verified critical cross-spawn7.0.6 is unchanged from the pre-MOB-42 lockfile; the reported advisory concerns Windows batch spawning. Review the primary advisory and apply a compatible targeted update after current feature acceptance; do not use a force upgrade or confuse exports with security clearance. This is an actual remaining source maintenance item.


## MOB-42 local source acceptance

MOB-42 local source acceptance complete (3/3). Native f0c10b4 local only, 44 tests/typecheck/lint/both exports and connected mocked Router checks pass. Final CRM checks pass in /tmp/proconsulting-native-upload-checkpoint.log. Runtime1.0.5 is source-only and intentionally incompatible with recorded1.0.4 binary; physical provider/temp file/installer/update acceptance is deferred. No publication or deployment. Next named source focus SEC-DEP-01, then native download/export parity.


## SEC-DEP-01 source verification

Native3457bdf locally checkpoints SEC-DEP-01: cross-spawn7.1.2, compatible ESLint/CLI/fingerprint updates, fingerprint-only minimatch11.0.10 override and SDK58 recommended package alignment. Clean install/audit0, SDK check, typecheck/lint, 46 tests, both exports and actual Router upload regression pass. Legacy broad storage permissions are blocked and configuration-introspection removal directives verified; no APK manifest claim. Primary advisories and override lifecycle are documented in native docs/DEPENDENCY-REMEDIATION.md. User explicitly authorized Android tooling and native live preview; same Wi-Fi confirmed. Metro LAN8081 is live and its QR shared; Android Studio/command-line tools are still downloading. No production deployment or OTA publication.


## SEC-DEP-01 local source acceptance

SEC-DEP-01 source acceptance complete (3/3). Native3457bdf local only: clean install/audit0, SDK58 compatibility, 46 tests/typecheck/lint/both exports and actual Router regression pass. CRM required checks pass in /tmp/proconsulting-security-checkpoint-crm.log. Branded manifest, Windows execution and release acceptance are not claimed. User-requested DEV-PREVIEW-01 now resumes Android tooling/native preview; live installer and Metro must be resumed, not duplicated.


## Android tooling installed; preview acceptance pending

DEV-PREVIEW-01 host setup verified: Studio welcome screen, bundled JBR25, SDK command tools22/platform tools37.0.3/emulator37.3.10, API36/build tools36/Google APIs ARM64r7. Isolated ProConsulting_API_36 Pixel7 AVD booted with HVF; adb ready and boot_completed1 verified; official SDK58 Expo Go installed. Metro71973 serves LAN8081/Android bundle and QR shared; user confirmed same Wi-Fi. Emulator39114 remains live. Specific ADB screen/input approval is pending because Cua cannot attach to standalone Qt process. No native app-screen, real phone, branded APK, production or OTA acceptance claimed.


## Independent source continuation while preview permission is pending

DEV-PREVIEW-01 retains 2/3 acceptance; native inspection waits for explicit ADB control permission. Keep Metro71973 and emulator39114 running. Under the persistent instruction to progress independent approved source work, MOB-43 native private-document download/preview is now the one active source focus. Resume DEV inspection when the reply arrives; it is not silently accepted or abandoned.


## Authorized native preview acceptance

User authorized ADB only for emulator-5554. Actual native sign-in has two Android text fields and zero WebViews; synthetic input was entered then cleared. Standard keyboard and safe layout inspected; Back dismisses the keyboard without leaving sign-in. Emulator handwriting mode disabled for this check. DEV-PREVIEW-01 local setup acceptance is complete; no authenticated workflow, physical-phone, private viewer, branded APK or OTA acceptance claimed. Existing Metro/emulator remain running. Resume MOB-43 source verification.


## MOB-43 local source acceptance

Actual SDK58/API36 native helper and document panel were exercised with a synthetic local binary API adapter (no credentials or live data). Valid480x320 PNG downloaded1220bytes and rendered in Android Photos. Returning removed temporary controls/copy and required scope reload. Fixed stale post-cleanup status and reverified natively. Native49 tests/typecheck/lint/both exports and Router failure regression pass; prior CRM full checks pass with unchanged server source. All local source criteria accepted; production authenticated integration, PDF viewer/iOS/phone acceptance remain unclaimed release gates. Main preview remains running; isolated harness is stopped after verification. Next approved source focus: CRM-02 contact master editing.


## CRM-04 shared contact correction implementation

Resumes approved CRM-02 contact master editing. Versioned private profiles, management/current group guards, audit/uncertain-write locks, web form and capability-gated native editor are connected. Original enquiries, consent and outbound recipients stay unchanged. Local feature checks pass; final evidence reconciliation is in [[Sessions/2026-12-01-10]]. Schema/flag rollout and production/device/OTA gates remain deferred.


## CRM-04 local source acceptance

Versioned shared contact corrections are locally accepted across service/web/native (3/3). Seven service/API/web-action tests; rendered web/native workflow checks and inspected screenshots pass. Native typecheck/lint,50 tests/both exports pass. CRM final verifier passes typecheck/tests/build in /tmp/proconsulting-contact-master-checkpoint.log. Initial test assertions were corrected to use React Router data.init.status and wait for committed React visibility; no failures remain. Schema/feature flag remain unapplied/default-off; no production, physical-device or OTA claim. Shared corrections preserve historical enquiries and existing consent/recipient behavior.

Discovered approved parity gap: FIN-01 native Finance still opens expense receipts in a secure browser. Next named feature MOB-44 is native owner receipt upload/preview, reusing shared private scanner/owner controls and bounded temporary files. No native receipt behavior implemented yet.


## Native expense receipt source acceptance

MOB-44 local source criteria pass: owner-scoped metadata/binary and scanned immutable retry; separate bounded receipt picker/preview storage; rendered draft, lost reply, background, denied access, late picker and viewer cleanup/failure checks. Native typecheck/lint, 52 tests and Android/iOS exports pass; CRM verifier passed. Deployment/actual scanner, authenticated target, phone and OTA remain separate gates. No production action.


## Duplicate follow-up paging acceptance

CRM-05 local source acceptance passes: 30 synthetic tasks verify 25/5 pages and management scope; rendered duplicate-review component verifies next/previous navigation preserves pair, merge context and current task form (/tmp/proconsulting-duplicate-pages.log). No schema or deployment action.


## Duplicate follow-up audit recovery

CRM-06 source verified: ambiguous audit intent retains both lead locks and staff access lock before task change; definitive rejection releases them. Production-mode synthetic fixture and CRM typecheck/tests/build pass. Reconcile uncertain audit and stop lock owners before targeted lock removal. No deployment.


## Contact and duplicate audit recovery

CRM-07 local acceptance: uncertain audit retains contact-link or duplicate-decision locks before enquiry mutation; definite rejection releases them. Production-mode synthetic test and full CRM verifier pass. Stop owners and reconcile audit before targeted lock recovery. No deployment.


## Note correction source acceptance

CRM-08 local source criteria pass: immutable revisions, scoped access, stale/concurrent guards, gap and incomplete-query detection, web/native correction and mocked lifecycle checks. Ten-query history caps at 100 corrections; deletion of an entire trailing segment is not detectable. Configured Appwrite synthetic multi-ID query passed with cleanup. CRM verifier and native typecheck/lint/tests/exports pass. Target performance, physical device and production/OTA remain separate.


## Scoped pipeline board

CRM-09 read-only stage board uses the existing lead scope, with independently paginated 25-row columns. Synthetic counselor/global/team access and rendered narrow/wide paging tests pass; CRM verifier passes. Twelve stage queries per load; target performance and deployment remain unverified.

CRM-10 counselor self-claim: local gated shared service, web route and native queue implemented; minimal projection, competing claims, routing lock order, team changes, uncertain audit and API authorization covered synthetically. Actual Router success navigation and native inactive-state checks pass; screen-unmount uncertainty guard added. Rendered web, target index/legacy team checks and final acceptance remain pending. No deployment or publication.

CRM-10 follow-up: existing public intake omits teamId, so the queue now matches null as well as blank and the current team. Synthetic fixtures cover missing, null, blank and different-team records. Read-only target probes accepted both basic and nested null/team query shapes with random identifiers and returned no rows. Rendered web pagination/form/uncertainty and native background/unmount/remount checks passed. Target synthetic-data role/race checks remain a release gate.

CRM-11 duplicate consultation reconciliation is in progress: gated manager-only bounded review and individual auditable move preserve counselor, destination, date and original activity. Both enquiry and staff locks are shared with consultation creation. Synthetic scope/race and uncertain-audit checks pass. Web/action and failure acceptance remain pending; full merge and other linked record types remain open. No release.

CRM-11 follow-up: synthetic transfer failure checks cover ambiguous and definite writes and final-audit failure; web rejects cross-origin/unauthenticated requests. Rendered consultation submission and uncertain-response freeze pass, including disabling other duplicate mutations. Full CRM verifier pending; target synthetic checks and deployment remain separate, default-off.

CRM-11 local source acceptance: 45 targeted service/API tests passed; synthetic rendered pagination and submission/uncertainty guards passed; full verifier passed typecheck, tests and build. Flag remains default-off; synthetic target and release checks not performed. Duplicate merge and remaining linked record types remain open.

CRM-12 in progress: individual application transfer between confirmed duplicates uses lead/staff locks, version checks, audit-first writes and bounded web review. Synthetic stale/team/concurrency/uncertain-write tests pass; rendered checks and full verifier remain pending. Full merge and target release remain open.

CRM-12 continuation: the actual authenticated web action successfully moved a synthetic application; its previous notice disappeared, and the isolated reminder worker generated a fresh notice for the retained enquiry and new version. Audit-before-write failure retains locks and leaves the application unchanged. Full CRM verifier and target release remain separate.

CRM-12 local acceptance: 78 targeted service, actual web-action and worker tests pass; rendered pagination/uncertainty and full CRM verifier pass. Target synthetic release checks remain pending and the flag is off. Full merge remains open.

CRM-13 source: manager-only appointment transfer between confirmed duplicates preserves reservation and attribution with both enquiry, staff and global calendar locks. Synthetic role/team/version/concurrency, audit/write uncertainty, actual web action, rendered and reminder regeneration checks pass. General verifier and target release gates remain pending. Full merge and remaining linked types remain open.

CRM-13 continuation: deterministic synthetic interleavings exercise appointment transfer versus an overlapping booking in both lock orders; the transfer completes, the competing booking is rejected and the original time remains reserved. Full verifier pending. Target release remains separate.

CRM-13 local acceptance: actual booking/move race passed both lock orders; web action, synthetic rendered controls, old/new reminders and audit/write uncertainty passed. Full CRM verifier passed. Target synthetic checks and release remain pending, flag off; full merge remains open.

CRM-14 source in progress: manager-only private document metadata transfer preserves file and scan metadata, increments review version and uses two enquiry plus staff locks. Synthetic role/team/version, uncertainty and review/move interleaving checks pass. Rendered action and target acceptance remain pending. No deployment.

CRM-14 continuation: actual authenticated web action moves synthetic scanned and legacy unscanned documents. Scanned file bytes and metadata remain intact, stale review is denied, ownership change changes download access, and unscanned download stays blocked. Feature-specific service/document tests pass; full verifier and target release remain pending.

CRM-14 access hardening: download now holds the initial enquiry lock, rereads the document and rejects a moved link. A deterministic synthetic transfer/download interleaving verifies no stale-link file response. Full verifier pending.

CRM-14 local acceptance: actual authenticated action, scoped file downloads and later owner change, legacy unscanned denial, deterministic review/move and download/move interleavings, and full verifier pass. Flag stays off; target schema/storage/recovery and release remain pending. Full merge remains open.

CRM-15 source: default-off manager review and archived-reference repoint with three enquiry/staff locks, strict match and version checks, audit and uncertainty handling. Synthetic service/API tests cover cyclic choices, mismatched team, concurrency, final archive and failure recovery; rendered paging passes. General verifier and target release remain pending.

CRM-15 local acceptance: 56 targeted tests, actual web action, rendered paging/freeze and full verifier pass. Full merge and target synthetic release gates remain pending; flag off.

CRM-16 source in progress: explicit manager choice of duplicate next-follow-up date, target-first writes under two enquiry/staff locks and audit; partial outcomes retain locks. Synthetic source/retained choice, stale and partial-write tests, actual web action and rendered choice/freeze checks pass. General verifier and target acceptance pending. Separate follow-up tasks and full merge remain unchanged.

CRM-16 continuation: synthetic audit, target, source-only and final-audit failures retain required locks; definite second-write rejection after target update retains both lead/staff locks. Ordinary edits and reconciliation serialize in both orders, stale work is rejected, and no-op target writes are avoided. Full verifier pending; target recovery and release remain separate.

CRM-16 local acceptance: 61 targeted service/API tests, actual authenticated action, rendered form/freeze and full verifier pass. Default-off; target partial-write recovery and deployment remain pending. Full merge remains unfinished.

CRM-17 source in progress: gated manager comparison of original identity, stage, priority and attribution; explicit retained-priority selection uses two enquiry/staff locks and audit. Original submissions remain unchanged. Synthetic service and authenticated action checks pass; rendered and concurrency acceptance plus full verifier remain pending. Full merge and target release remain open.

CRM-17 continuation: synthetic stale-version, team mismatch, invalid priority, no-op choice and definite-rejection checks pass. Priority reconciliation and normal lead edits serialize in both orders and reject stale work. Full verifier pending; full merge and target release remain separate.

CRM-17 local acceptance: 66 targeted service/API tests, actual authenticated action, rendered comparison/freeze and full verifier pass. Target release checks remain pending and flag off; full merge remains open.

MOB-45 in progress: default-off native duplicate preview and archive reuse shared scoped review/dependency/version/audit rules. Synthetic API authorization, no-private-contact projection, blocking and archive pass; rendered native lifecycle and Router workflow pass. Mobile transfer actions and full merge remain open; no production or OTA.

MOB-45 local acceptance: API flag, current manager, minimal projection, blocked dependencies, stale and valid archive tests pass. Native transport, typecheck/lint, 53 tests and both exports pass; synthetic actual Router navigation/reload, old-server capability fallback and component blocked/background/remount uncertainty pass. Native commit 354c75e local only. No target/device/deployment/OTA; linked-work transfers and full merge remain open.

MOB-46 in progress: gated native duplicate follow-up paging and movement using shared version/scope/audit checks. Synthetic API covers roles, flags, 25/1 pagination, blockers, invalid/stale versions and successful move; Router and lifecycle checks pass. General checks and release gates remain pending.

MOB-46 local acceptance: API role/flag/blocker, 25/1 paging, stale and valid task move pass. Native typecheck/lint, 54 tests, both exports, synthetic Router paging/move, legacy fallback and background freeze pass. Native 154e1d5 local only; target/device/deployment/OTA pending. Other linked-work transfers and full merge remain open.

MOB-47 in progress: gated native duplicate priority/date choices and minimal projection invoke shared web services. Synthetic API tests cover flag combinations, roles, privacy, stale and successful choices; native Router and background checks pass. General checks and release gates remain pending.

MOB-47 local acceptance: API flags, scope, privacy, stale and successful priority/date decisions pass. Native typecheck/lint, 55 tests, both exports, synthetic Router choices, old-server fallback and background freeze pass. Native 8ee20ae local only; target/device/deployment/OTA pending. Full merge remains open.

MOB-48 in progress: five gated native duplicate linked-record types page and move through existing shared services. Synthetic API tests cover role, flag combinations, privacy, 25/1 paging, stale versions and all five moves; synthetic Router and background tests pass. General checks and release gates remain pending.

MOB-48 local acceptance: five-kind API flags/scope/privacy, 25/1 paging, stale and successful moves pass. Native typecheck/lint, 56 tests, both exports, synthetic Router five-kind moves, legacy fallback and background freeze pass. Native d1f61c5 local only; target/device/deployment/OTA pending. Full automatic merge remains open.

CRM-18 in progress: web/native capability-aware readiness and a synthetic full duplicate sequence covering priority, date, aliases, consultations, cases, appointments, documents, open/closed tasks and final archive. Source submissions and history remain intact. General checks and target release pending; automatic merge remains unimplemented.

CRM-18 local acceptance: synthetic ordered end-to-end duplicate reconciliation and archive preserve original records/history; web/native readiness and feature flags pass; CRM verifier, native 56 tests and both exports pass. Native 81243f2 local only. Automatic bulk merge and target/device/release verification remain unimplemented or pending.

CORE-02 in progress: public intake reference collisions compare the complete normalized submitted payload rather than only name/email/phone. Synthetic tests cover exact retries after staff changes, changed fields, lost acknowledgements, concurrent collisions and both public callers. General verifier and rollout remain pending.

CORE-02 local acceptance: synthetic complete-content collision, exact retry after staff changes, lost acknowledgement, simultaneous conflict and both public callers pass; CRM verifier passes. Submission IDs remain opaque/case-sensitive; out-of-band original-field changes may conservatively reject retries. No target/production action.

REMIND-11 in progress: default-off new public/manual enquiry marker, deterministic assigned first-contact task/audit, bounded worker and shared lock recovery. Synthetic scope, retries, lost task acknowledgement, partial writes, skipped/deferred states and reassignment races pass. Optional schema, general verifier and release remain pending; elapsed delay is not working-hours SLA.

REMIND-11 verification: focused tests and full typecheck, test and build pass. The built worker passed two synthetic HTTP cycles with assigned, unassigned and advanced enquiries, and did not create a second task on retry. The optional marker/index are declared in setup but not applied. Marker-write and skipped-audit failure recovery remain to be verified before source acceptance; no deployment or worker activation.

REMIND-11 local acceptance: 75 focused tests pass, including marker write failure and reconciliation without duplication, definite and uncertain skipped-audit failure, retained locks and skipped-marker failure. Typecheck, full tests and build pass; built worker synthetic two-cycle acceptance passed previously. Optional marker/index remain unapplied; no target, worker activation or production deployment. First-response working hours and unassigned escalation are a separate approved feature.

REMIND-12 in progress: first-response working-hours policy and unassigned-lead escalation. Reuse existing private reminder/role infrastructure; policy, worker, inbox and settings remain to implement. Provider delivery and release remain separate. [[Sessions/2026-12-02-18]]

REMIND-12 source in progress: an unconnected timezone-aware working-time evaluator handles weekday windows, partial minutes and DST; targeted synthetic cases pass. Its minute-by-minute scan is bounded to 400 days and may be too slow under worker load. Optimize and verify it before integrating manager configuration, escalation worker and scoped web/native inbox; no deployment or activation.

REMIND-12 continuation: bounded cache shares timezone-minute lookups across enquiries; cross-zone and cross-schedule isolation tests pass along with existing DST checks. A local synthetic batch of 50 identical five-working-day targets took 106ms cold and 78ms warm. This is not a sparse/older-range or production load test. Worker, manager configuration, inbox, rollout and source acceptance remain pending.

REMIND-12 continuation: bounded per-day prefix cache reduces repeated calculations; synthetic oracle checks cover Karachi, New York and Lord Howe time changes and partial-minute boundaries. A sparse 25-enquiry one-year batch measured 9.458s cold and 3ms warm locally. Cold latency and the 400-day indeterminate limit remain blockers to worker integration. Settings, notification integration, release and acceptance remain pending.

REMIND-12 continuation: replacing repeated FIFO cache deletion with bounded reset reduced the prior 25-enquiry sparse annual synthetic batch from 9458ms to 758ms cold and 3ms warm. A shared unassigned escalation eligibility check now rejects changed/assigned/contacted/duplicate leads and inactive, restricted or revoking managers; focused tests and full verifier pass. The 400-day limit, configured policy, worker, web/native inbox, target workload and release remain pending.

REMIND-12 continuation: a default-off manager-only policy save service validates timezone and working schedule, canonicalizes days, checks current role and stale values, records an audit, and handles uncertain writes under the staff lock. Synthetic tests and the full verifier pass. Optional staff policy schema is source-only; no settings UI, worker, scoped inbox, target provisioning or release.

REMIND-12 continuation: gated web settings expose manager timezone, working days, start/end and response minutes using the protected policy service. Form conversion and service tests plus full verifier pass; browser rendering is unverified. Worker, scoped inbox, mobile controls, 400-day handling, target schema and release remain pending.

REMIND-12 continuation: gated worker now scans 25 New enquiries per page, takes enquiry/staff locks, validates current manager policy and generates deterministic private notices. Web inbox checks current policy hash, lead version, assignment and recipient. One synthetic retry/assignment test and full verifier pass. Source acceptance requires paging/race/failure, scoped inbox and mobile tests; 400-day bound, additive policyHash schema, provisioning and activation remain open.

REMIND-12 continuation: synthetic tests cover 26-lead pagination, retry after failed/lost notice acknowledgement, busy staff lock, assignment before processing and web inbox invalidation on lead/policy/manager changes. Worker cursor resets on cycle errors, permitting recovery from deleted cursor records. Full verifier passes; true interleaving, target Appwrite paging, 400-day handling, browser and mobile acceptance remain open.

REMIND-12 continuation: mobile API maps validated first-response notices to lead targets; synthetic API test checks that assignment hides the notice. Native reminder source opens the enquiry and labels it correctly; local mobile commit 8f09c7e has no remote. Native typecheck/lint/tests and CRM verifier pass. Rendered/device checks, native policy settings, concurrency, 400-day limit, target and release remain pending.

REMIND-12 continuation: gated mobile API and native management controls now load/save recipient working schedules through the shared server service. Synthetic API checks cover disabled flag, manager access and stale writes; native API client check, typecheck, lint, existing tests and CRM verifier pass. Native commit d01c282 is local only. Rendered/device checks, real interleavings, 400-day limit, target schema and release remain pending.

REMIND-12 continuation: concurrent manager policy saves serialize and reject the stale edit. An indeterminate working-hours calculation now records degraded worker health with a generic status instead of silently skipping; focused and full verifier checks pass. Exact long-schedule evaluation, worker-versus-mutation races, rendered/device and release acceptance remain open.

REMIND-12 continuation: a synthetic interleaving test runs the real worker against the CRM serialized lock primitive in production mode. Both lead and staff locks reject concurrent edits while a notice is written; worker contention while an edit holds the lead lock is degraded and later retry sees the assignment. Full verifier passes. Actual updateLead/policy-write integration, long-schedule limit, rendered/device and release checks remain pending.

REMIND-12 continuation: synthetic worker notice-write interleaving now calls actual CRM updateLead and saveFirstResponsePolicy services; both reject with lock conflict while the worker holds their respective locks. Full verifier passes. Reverse order with complete actions, exact long-schedule handling, rendered/device and target release checks remain pending.

REMIND-12 continuation: synthetic empty-linked-record storage tests now hold the actual updateLead and saveFirstResponsePolicy actions mid-write while the worker runs. It reports lock contention and, after commit, rereads the changed owner or policy before deciding not to notify. Combined with worker-first tests, both interleaving orders pass; full verifier passes. Long-schedule limit, rendered/device and target release checks remain pending.

REMIND-12 continuation: a bounded resumable working-time slice calculation passes synthetic tests over 400 days and DST. It is not connected to the worker; durable progress must be bound to lead/version/recipient/policy and verified for retry, restart, scope and schema before integration. Existing worker retains its 400-day limit; full verifier passes. No release or activation.

REMIND-12 continuation: worker now persists 30-day first-response progress slices in a proposed private collection keyed to lead/version/manager/policy; web inbox checks the completed binding before showing long-schedule notices. Synthetic beyond-400-day progress and inbox binding tests plus full verifier pass. Delayed/lost progress writes, restart, target access/load and rendered/device checks remain pending. New collection is unapplied; flag stays off.

REMIND-12 continuation: uncertain progress POST/PATCH outcomes now retain the lead and staff locks; definite rejections release them. Synthetic failure-before/lost-ack tests and controlled lock-clear retry pass, as does the full verifier. Real delayed writes, process restart, target recovery and rendered/device checks remain open; feature stays off.

REMIND-12 continuation: two separate worker processes resumed the same synthetic private progress record over local HTTP. A delayed progress commit could not race another worker while locks remained, and controlled reconciliation resumed progress. Policy/version changes use distinct progress records and assignment stops notice creation. Full verifier passes. Target Appwrite, old progress cleanup, rendered/device and release checks remain open.

REMIND-12 continuation: worker starts directly with bounded 30-day slices, avoiding an initial 400-day scan; synthetic 25-slice/five-zone cold benchmark took 2087ms without database latency. Signed-in isolated web settings HTML and save/reload passed; the first check used an incorrect expected label and passed after correcting it. Local browser use is disabled in Work settings, so this is not visual acceptance. Target load, native visual/device, business retention decision and release remain open; no automatic progress deletion.

REMIND-12 continuation: unassigned Attempting contact enquiries remain eligible for first-response escalation; Contacted enquiries do not. Synthetic worker tests verify stage/version notice refresh and full verifier passes. Separate follow-up: first-contact task generation still skips all non-New stages. Visual browser disabled in Work settings; target schema/load, retention decision and release remain pending.

REMIND-12 continuation: first-contact task generation and escalation now share New/Attempting contact stage criteria. Synthetic tests verify unassigned deferral, creation after assignment and recovery of a pending audit after stage change. Full verifier passes. Visual/device, target schema/load, retention and release remain pending.

REMIND-12 continuation: worker isolates definite per-manager progress failures so other recipients can proceed, checks shutdown between recipients, and retains locks for uncertain writes. Synthetic isolation/shutdown tests and full verifier pass. Visual/device, target schema/load, retention decision and release remain pending.

REMIND-12 continuation: worker filters cycle-start roster to eligible configured managers and rereads each under the staff lock; assigned or duplicate enquiries do not acquire that staff lock. Synthetic tests verify reduced reads and no false contention; full verifier passes. Newly enabled policies enter on the next roster scan. Target load/schema, visual/device, retention decision and release remain pending.

REMIND-12 continuation: manager policy directory now pages active management accounts and rereads actor authorization; synthetic coverage includes more than 100 managers and restricted/revoked exclusions. Full verifier passes. Visual/device, target schema/load, retention decision and release remain pending; feature stays disabled.

REMIND-12 remains staged and disabled: visual/device, target schema/load, retention decision and release checks are deferred; see [[Sessions/2026-12-02-18]]. CRM-19 is the active new session for the approved no-first-contact enquiry discovery view; implementation has not started. [[Sessions/2026-12-02-19]]

CRM-19 in progress: web and native no-first-contact discovery filters select New and Attempting contact stages and can be saved with priority. Synthetic tests cover counselor/team scope, pagination, stage exclusion, mobile API and capability fallback. Native ea801ff local only; typecheck/lint/57 tests and CRM verifier pass. Stage is a proxy for contact, not notes analysis. Rendered/device and target multi-stage query/release acceptance remain pending.

CRM-19 continuation: signed-in isolated web HTML filter and save/reload passed. Native client now requires explicit server capability even if a legacy response echoes the filter; focused compatibility tests, typecheck and lint pass. Native commit 2d2fcc4 is local only. Browser visual, device and target Appwrite query/release remain pending.

CRM-19 remains staged: browser/native visual, device and target query/release checks are pending. CRM-20 begins exact scoped enquiry-reference search. [[Sessions/2026-12-02-20]]

CRM-20 in progress: explicit ref: search matches exact enquiry ID through the existing scoped query. Invalid references fail closed; counselor/team scope, combined filters and mobile API pass synthetic tests. Signed-in isolated web HTTP search passed. Native capability guard source c82bca4 is local only; native checks and full CRM verifier pass. Target query, visual/device and release checks remain pending.

CRM-20 remains staged: visual/device and target query/release checks are pending. CRM-21 begins structured contact-attempt logging and outcomes on web/native. [[Sessions/2026-12-02-21]]

CRM-21 in progress: gated web/native contact-attempt logging records explicit channel, outcome and optional note as an idempotent scoped activity; no stage update or message is sent. Synthetic service, mobile API/client and signed-in web submission/timeline checks pass; native 289c9a1 local only, native typecheck/lint/58 tests and CRM verifier pass. An initial test edit had duplicate local variable names and a legacy projection mismatch; both were corrected before passing. Native rendered/device, target, first-response reporting and release remain open.

CRM-21 continuation: native contact form guards channel/outcome draft changes and provides guarded reload on conflicting retry. Stubbed static React Native render checks initial labels; initial test configuration lacked automatic JSX runtime and was corrected before passing. Native mobile 5246ace local only, typecheck/lint/tests and CRM verifier pass. First-connected projection/integration, interactive/device, target and release remain pending.

CRM-21 continuation: a separate default-off projection records the first explicitly Connected event timestamp and ID under lead/staff locks, preserving unanswered outcomes and retry safety. First-contact task and unassigned escalation suppress valid connection evidence; invalid projection fails closed/degrades health. Synthetic recovery tests and full verifier pass. An initial shared-module import required correction for direct Node/TypeScript resolution before checks passed. Values mean first recorded after enablement, not confirmed absence of older contact; discovery/report integration, target schema/recovery, visual/device and release remain pending.

CRM-21 continuation: with the default-off connection projection enabled, pre-contact discovery excludes nonempty connection evidence and scoped operational reports classify recorded, unknown and invalid markers. Missing legacy markers remain unknown, not confirmed no-contact. Synthetic counselor/team/report tests, native checks and full verifier pass; native 45c5976 local only. New query indexes, target behavior, rendered/device checks, first-response time reporting and release remain pending.

CRM-21 continuation: the gated management report now shows average elapsed hours from enquiry creation to recorded connection, the valid sample and excluded invalid timing count. This is logging time, not actual first-response time or working hours; historical unknowns are excluded. Target and visual/device acceptance remain pending.

CRM-21 continuation: native global management has an online-only connection summary and elapsed-time screen backed by the private scoped report API. Restricted managers remain blocked by existing mobile policy and use web. Native typecheck/lint and 59 tests pass, mobile commit 0f6d554 local only; target/device/release pending.

CRM-21 source is staged; target, rendered/device and release acceptance remain open. CRM-22 starts the approved new-enquiries-by-period/source report. [[Sessions/2026-12-03-22]]

CRM-22 in progress: web/native monthly enquiry cohorts group current source values within the existing bounded, scoped lead scan, excluding invalid and future dates. Synthetic role/date and 59 native tests plus native typecheck/lint pass; native a7bd281 is local only. Target, visual/device and release are pending.

CRM-22 continuation: managers can choose 3, 6, 12 or 24 UTC creation months on web/native; the native client detects an older server returning a mismatched period. Synthetic service/API and legacy-client tests pass; native 8b9310a local only, target/device/release pending.

CRM-22 continuation: managers can export selected intake cohort aggregates as an audited, scoped and formula-safe CSV on web; incomplete scans are refused. Synthetic role/scope, audit failure, revocation and >10,000 checks pass. Native export, target, visual/device and release remain pending.

CRM-22 continuation: native management can request the audited scoped aggregate CSV and open the system share sheet with CSV text. It is not a file attachment. Synthetic API role and native transport tests pass, typecheck/lint and 59 tests pass. Native c1f46f8 local only; actual share/device, target and release remain pending.

CRM-22 remains staged with target, visual/device and release acceptance pending. CRM-23 starts the approved current counselor workload report. [[Sessions/2026-12-03-23]]

CRM-23 in progress: web/native current enquiry workload shows recognized open-stage counts by current assignee, unassigned and unknown-stage totals; top 20 names and an other-assignee remainder. Synthetic scoped/role and stage tests and native typecheck/lint/59 tests pass; mobile 45a665c local only. Target, visual/device and release pending.

CRM-23 continuation: web/native paginated assignee drill-down opens current assigned enquiries using shared active-stage and scoped query checks. Synthetic pagination, role/team/access and native transport tests plus mobile typecheck/lint/59 tests pass; mobile 31469bd local only. Target query/index, unassigned drill-down, visual/device and release remain pending.

CRM-23 continuation: web/native unassigned drill-down includes empty/null owners, excludes malformed whitespace owner values, and applies the same stage/team checks. Synthetic tests and mobile typecheck/lint/59 tests pass; mobile b3de601 local only, target OR query/device/release pending.

CRM-23 remains staged pending target/visual/device and coordinated release. CRM-24 starts the approved global follow-up deadline workload report. [[Sessions/2026-12-03-24]]

CRM-24 in progress: global managers can inspect open task records grouped by current task owner and classified overdue, next 24 hours, later or invalid on web/native. Synthetic role/date/10,000 cap and mobile API tests plus native typecheck/lint/59 tests pass; mobile 1400ea8 local only. Team scope, target/load, device and release remain pending.

CRM-24 continuation: web/native task-owner lists show paginated current open follow-ups and open their enquiry/task where available. Synthetic role/access/paging and native checks pass; mobile 2a11ca9 local only. Lists are live and unfiltered by individual deadline bucket; target/device/release pending.

CRM-24 continuation: web/native task-owner lists filter overdue, next 24 hours, later and invalid dates using the shared report semantics. Synthetic date/access/cap and old-server checks pass; native dad5ce2 local only, target/load/device/release pending.

CRM-24 remains staged pending target/load, visual/device and coordinated release. CRM-25 starts an explicitly labelled enquiry record-update age view, not a last-contact report. [[Sessions/2026-12-03-25]]

CRM-25 in progress: web/native lists open lead records not updated for 30/60/90 elapsed days; this is not last-contact or activity data. Synthetic team/role/paging tests and mobile typecheck/lint/59 tests pass; mobile 548a200 local only. Target query, device and release pending.

CRM-25 remains staged pending target, visual/device and release acceptance. CMS-04 starts offline validation of explicitly reviewed Ghost route and visibility decisions; public Ghost remains active. [[Sessions/2026-12-03-cms04]]

CMS-04 continuation: offline manifest validator checks full imported post/page decision coverage, explicit evidence, HTTPS URL safety, duplicate/conflicting sources, destinations and redirect chains. Five synthetic tests pass; actual route evidence, untagged/page decisions, media, staging and cutover remain pending. Ghost stays active.

CMS-04 continuation: fixed Ghost dry-run media inventory to include feature images as well as sanitized inline images. Synthetic isolated test passes; a separate private dry run recorded 30 feature images, zero inline and zero unresolved references without replacing the prior apply report. Availability, rights, routes, staging and cutover remain open.

CMS-04 continuation: private dry-run import now inventories sanitized candidate same-origin anchor links and offline manifest validation summarizes matching/unreviewed targets without outputting URLs. Synthetic tests pass; actual dry run recorded 65 references to 12 distinct targets, none evaluated against a supplied route manifest. Real route/link, media and cutover gates remain open.

CMS-04 continuation: added allowlisted, public-IP-pinned read-only media HEAD review with generic private results. Four synthetic security/CLI tests pass; actual supplied-export check returned image content-type headers for 30/30 references on 2026-12-03. Bytes, rights, size, future availability and cutover remain pending.

CMS-04 continuation: added allowlisted bounded image byte-signature and hash review with no saved media bytes. Six synthetic security/stream tests pass; actual supplied-export check found 30/30 signature matches within limit. Full decoding, malware scanning, rights, future availability and cutover remain open.

CMS-04 continuation: added allowlisted current candidate-link HEAD/GET checks with no URL output or redirect following. Synthetic security/CLI tests pass. A private actual review found 11/12 HEAD 200 and one HEAD/GET 404 on 2026-12-03. Historical routing, rendered destinations, rights and cutover remain open.

CMS-04 continuation: added inventory-bound, index-only failed-link correlation. Synthetic mismatch/tampering/CLI tests pass; private review found one 404 target referenced by two exported posts and no exact planned destination path match. No replacement or redirect was inferred; historical route and cutover gates remain open.

CMS-04 remains staged pending route evidence, rights, editorial decisions, staging and cutover; Ghost remains active. CMS-MOB-01 starts the approved native mobile blog studio. [[Sessions/2026-12-03-cms-mobile]]

CMS-MOB-01 in progress: editor/publisher mobile workspace no longer requests CRM data; authorized native users can browse a paginated metadata-only article library/overview. Synthetic role/access and native typecheck/lint/60 tests pass; mobile 353909f local only. Full body, native authoring, publication, device and release remain pending.

CMS-MOB-01 continuation: native article reading uses sanitized, bounded server-parsed text/image blocks, HTTPS links and opt-in image loads. Synthetic parser/access/transport/static-render checks and native typecheck/lint/61 tests pass; mobile 5a60877 local only. Simplified layout, unsupported embeds, offline reading, authoring, target/device and release remain pending.

CMS-MOB-01 maintenance observation: uncommitted metadata-update service and mobile API branch are present. The native editor, failure recovery and tests remain unfinished; this is not accepted or deployed.

CMS-MOB-01 metadata-only native editor and scoped server write are staged with a default-off capability. Source checks cover authorization, version conflicts, preservation and uncertain writes; editor lifecycle and complete authoring/publication remain pending.

CMS-MOB-01 staged native publication supports publisher-only draft/review/schedule/publish/archive transitions with version checks and uncertain-write recovery; lifecycle, target and device acceptance remain pending. Rich-body authoring, creation, media and revision workflows remain open.

CMS-MOB-01 staged native authoring can append plain-text headings and paragraphs without replacing existing rich content. This is not complete rich editing or article creation; editor lifecycle, target and device acceptance remain pending.

CMS-MOB-01 native draft creation is staged with fixed section/slug, optional plain text and guarded uncertain-write recovery. Full rich editing, media, revision controls and lifecycle/target/device acceptance remain open.

CMS-MOB-01 native revision list, sanitized preview and guarded restore are staged. Full rich editing, media and lifecycle/target/device acceptance remain open.

CMS-MOB-01 can select already-public media as an article cover in staged source. Native upload, media visibility, full rich editing and lifecycle/target/device acceptance remain open.

CMS-MOB-01 private native media upload is staged with scoped temporary files and fail-closed uncertain-write recovery. Native visibility, full rich editing and target/device lifecycle acceptance remain open.

CMS-MOB-01 staged native media library includes private preview and publisher visibility changes. Full rich editing, target verification and device lifecycle acceptance remain open.

CMS-MOB-01 now stages native HTML source editing with sanitized preview and safe versioned saves. A visual block editor and lifecycle/target/device acceptance remain open.

CMS-MOB-01 stages direct visual editing of simple text blocks while retaining complex imported markup unchanged. Rich block manipulation and target/device/lifecycle acceptance remain open.

CMS-MOB-01 visual text editing now stages edits inside supported bold/italic/link runs while preserving markup. Rich formatting controls and complex blocks remain open.

CMS-MOB-01 staged visual editing adds selected bold/italic/HTTPS link markup. Existing formatting removal, link-target edits, complex blocks and target/device acceptance remain open.

CMS-MOB-01 staged visual editor can remove simple formatting and update simple HTTPS link targets. More complex wrappers, block operations and target/device acceptance remain open.

CMS-MOB-01 visual editing stages insert/delete/swap operations for editable text blocks, preserving protected slots. Complex block authoring and target/device acceptance remain open.

CMS-MOB-01 staged visual editor can insert published media as an image block. Image block editing/removal, other complex blocks and target/device acceptance remain open.

CMS-MOB-01 staged visual editing now manages exact simple first-party image figures; imported or noncanonical figures remain protected. Other complex blocks and target/device acceptance remain open.

CMS-MOB-01 staged visual editor can create and edit canonical plain lists. Nested/formatted lists, other complex blocks and target/device acceptance remain open.

CMS-MOB-01 stages plain table creation and editing; merged/formatted/noncanonical tables and target/device acceptance remain open.

CMS-MOB-01 stages supported formatted-list text editing; nested lists and target/device acceptance remain open.

CMS-MOB-01 stages supported nested-list text editing. Nested structure creation and target/device acceptance remain open.

CMS-MOB-01 stages nested list sibling/child insertion; nested item deletion/reordering and target/device acceptance remain open.

CMS-MOB-01 stages nested list insertion, item deletion and sibling swapping. Unsupported list markup and target/device acceptance remain open.

CMS-MOB-01 stages text edits inside supported formatted table cells; merged or unsupported tables and target/device acceptance remain open.

CMS-MOB-01 stages web/native article tag add/remove with existing metadata preservation, version/access checks and fail-closed uncertain-write recovery. Target/browser/device and release acceptance remain open.

CMS-MOB-01 stages explicit featured article settings on web/native with version/access/audit checks. Public placement and historical featured reconciliation remain unfinished; target/browser/device and release acceptance are pending.

CMS-MOB-01 stages default-off featured labels in Appwrite-backed public education and immigration listings. Chronological ordering and Ghost behavior remain unchanged; placement across pages and target/browser acceptance remain open.

CMS-MOB-01 stages web/native image description editing and Appwrite-only public caption display, including caption-aware cover selection and revision restore. Target/browser/device and release remain open.

CMS-MOB-01 stages opt-in revision restoration of tags and featured state with preview and acknowledgement. Target/browser/device and release acceptance remain open.

CMS-MOB-01 stages web/native social metadata editing and Appwrite-only social tag delivery; revision restoration of social fields and target/browser/device acceptance remain open.

CMS-MOB-01 stages separately gated social metadata revision restore with previews and explicit acknowledgement. Combined target modes, browser/device and release acceptance remain open.

CMS-MOB-01 stages social-field duplication and synthetic combined editorial/social revision checks. Target/browser/device and release acceptance remain open.

CMS-MOB-01 stages web/native canonical editing and separately gated Appwrite canonical output. Canonical revision restore and target/browser/device acceptance remain open.

CMS-MOB-01 stages separately gated canonical revision restore with preview and acknowledgement. Target/browser/device and release acceptance remain open.

CMS-MOB-01 continuation: web unsaved main-form edits prompt before navigation or browser unload; synthetic router/unload checks pass. Browser and save-in-flight acceptance remain open.

CMS-MOB-01 continuation: web main editor freezes while saving and resumes after errors; synthetic guard coverage includes save state. Separate metadata drafts and browser acceptance remain open.

CMS-MOB-01 continuation: web metadata drafts gain navigation guard, explicit discard and cross-form exclusion; uncertain writes retain entered values. Five synthetic guard tests pass; browser acceptance remains open.

CMS-MOB-01 continuation: web editor blocks saves while preview sanitization is in flight, including failure recovery; seven synthetic checks and full verifier pass. Browser acceptance and autosave remain open.

CMS-MOB-01 continuation: web editor locks uncertain main saves while retaining readable text. Eight synthetic guard/lifecycle checks and full verifier pass. Private autosave and browser acceptance remain open.

CMS-MOB-01 continuation: staged private per-actor/article recovery storage with version and authorization checks; three synthetic tests and full verifier pass. API, autosave/recovery interface, retention and release remain open.

CMS-MOB-01 continuation: staged authenticated, no-store recovery endpoint with bounded same-origin writes; four focused synthetic checks and full verifier pass. Editor, autosave and retention remain open.

CMS-MOB-01 continuation: staged explicit web recovery review and sanitized loading with stale/current-work guards. Nine focused UI/guard checks and full verifier pass; autosave remains open.

CMS-MOB-01 continuation: staged default-off debounced private web autosave for existing articles, with draft review, revision tracking and fail-closed errors. Eleven focused synthetic checks and full verifier pass. Stale-draft discard, retention, native and browser/target acceptance remain open.

CMS-MOB-01 continuation: staged version-checked web recovery discard with monotonic marker and halted autosave after uncertainty. Twelve focused synthetic checks and full verifier pass. Retention and native recovery remain open.

CMS-MOB-01 continuation: native recovery review and versioned discard staged; API role checks, native typecheck/lint/88 tests and full CRM verifier pass. Native `57d9a61` local only; restore/autosave, retention and device/target acceptance remain open.

CMS-MOB-01 continuation: native reviewed recovery HTML loads into body editor only after fresh article/recovery version checks. Native typecheck/lint/89 tests plus 13 focused interactions and CRM verifier pass. Native `38c730b` local only; metadata recovery and autosave remain open.

CMS-MOB-01 continuation: staged online native body recovery autosave preserving web recovery metadata, with version and unconfirmed-write guards. Focused service/API tests, mobile typecheck/lint/92 tests and CRM verifier pass. Native `7b5a201` local only; retention and target/device acceptance remain open.

CMS-MOB-01 continuation: synthetic cross-client recovery races and last-saved timestamps added. Eight focused service tests, mobile typecheck/lint/92 tests and CRM verifier pass. Native `6c67d3c` local only; automatic retention and target/device acceptance remain open.

CMS-MOB-01 continuation: staged default-off web bulk archive with versioned selection, publisher authorization, partial results and uncertain-write halt. Focused CMS/web checks and full verifier pass; mobile/browser/target acceptance remain open.

CMS-MOB-01 continuation: native bulk archive stages current-page selection, versioned confirmation and partial/uncertain outcomes. Focused API/CMS checks, mobile typecheck/lint/95 tests and full CRM verifier pass. Native `9bd9381` local only; target/browser/device acceptance remain open.

CMS-MOB-01 continuation: web source sanitization requires explicit acknowledgement and retains the original stored source in revisions. Focused CMS/editor tests and full verifier pass. Browser and release acceptance remain pending.

CMS-MOB-01 remains staged with target/browser/device and release acceptance pending. CRM-CUSTOM-01 begins the approved configurable lead-fields workflow across web and native.

CRM-CUSTOM-01 in progress: default-off management-defined text/number/single-choice fields and scoped web/native enquiry values are staged. Four service tests, web render, mobile API and native interaction checks plus CRM verifier and mobile typecheck/lint/96 tests pass. Native `d417589` local only. Definition editing, required-stage enforcement and target/browser/device acceptance remain open.

CRM-CUSTOM-01 continuation: staged definition editing and required custom values for ordinary web/native/bulk stage transitions. Six focused service checks, web render, CRM verifier and mobile typecheck/lint/96 tests pass; native `d698966` local only. Initial intake, duplicate archive/restore and target/device acceptance remain open.

CRM-CUSTOM-01 continuation: staged New-stage missing indicators and completion before exit, plus duplicate archive enforcement; duplicate restoration remains a recovery exception. Focused service/intake/API checks, CRM verifier and mobile typecheck/lint/96 tests pass; native `4ebea66` local only. Target/browser/device acceptance remains open.

CRM-CUSTOM-01 remains staged pending target/browser/device acceptance. CRM-COMM-02 begins the approved enquiry communication-preferences and contact-restrictions workflow.

CRM-COMM-02 in progress: default-off scoped web/native communication preferences, permission records and restriction warnings are staged. Synthetic role/validation/API/UI checks, CRM verifier and mobile typecheck/lint/97 tests pass. Native `1552f4d` local only. Marketing consent and outbound enforcement are not implied; target/browser/device acceptance remains open.

CRM-COMM-02 remains staged pending target/browser/device acceptance. CRM-EDU-01 begins the approved structured education applicant profile across web and native.

CRM-EDU-01 in progress: staged scoped web/native education profiles for qualifications, tests and study plans, preserving original intake and read-only duplicate history. Focused service/API/UI checks, CRM verifier and mobile typecheck/lint/99 tests pass. Native `1e3f0e6` local only; target/browser/device and duplicate reconciliation remain open.

CRM-EDU-01 remains staged pending target/browser/device acceptance. CRM-TAGS-01 begins the approved scoped enquiry tagging and bulk-tag workflow.

CRM-TAGS-01 in progress: individual web/native tagging and management web bulk source added. Focused synthetic service tests pass; native bulk, connected API/UI acceptance and release gates remain open.

CRM-TAGS-01 checkpoint: CRM general verifier passed; native typecheck, lint and 99 existing tests passed. Native `814f2ad` is local only. Dedicated native interaction and API tests remain pending.

CRM-TAGS-01 continuation: native manager bulk selection, named preview and per-record results are staged, and the misplaced mobile individual write handler from the prior checkpoint was corrected. Synthetic service, mobile API, web render and native interaction checks pass; target/browser/device acceptance remains open. Tag filtering and duplicate reconciliation remain future work.

CRM-TAGS-01 locally accepted with target/browser/device acceptance deferred. CRM-QUAL-01 begins the approved structured qualification result and lost-reason workflow.

CRM-QUAL-01 in progress: default-off scoped structured qualification results, lost-reason categories and contextual notes are connected across web and native. Synthetic service, API, web-render and native interaction tests pass. Stage transitions remain independent; target/browser/device acceptance remains open.

CRM-QUAL-01 source locally accepted: CRM verifier and native typecheck/lint/107 tests passed; native `47c776a` local only. Target/browser/device and deployment acceptance remain deferred.

CRM-QUAL-01 locally accepted with target/browser/device acceptance deferred. CRM-IMM-01 begins the approved structured immigration enquiry profile.

CRM-IMM-01 in progress: default-off scoped immigration enquiry profile is connected on web/native. Synthetic service, API, web-render and native interaction checks pass; case-officer and dates are reference text only. Target/browser/device acceptance is pending.

CRM-IMM-01 source locally accepted: CRM verifier and native typecheck/lint/109 tests passed; native `3440d4d` local only. Target/browser/device and deployment acceptance remain deferred.

CRM-IMM-01 locally accepted with target/browser/device acceptance deferred. CRM-FILTER-01 begins approved enquiry service and destination list filtering.

CRM-FILTER-01 in progress: exact service and destination list filters are connected on web/native, including saved-page filtering and server capability checks. Synthetic scope, API, pagination, web-render and native tests pass. Target query/index and browser/device acceptance are pending.

CRM-FILTER-01 source locally accepted: CRM verifier and native typecheck/lint/110 tests passed; native `2cd665c` local only. Target query/index, browser and device acceptance remain deferred.

CRM-FILTER-01 locally accepted with target/browser/device acceptance deferred. CRM-FILTER-02 begins approved source and received-date list filtering.

CRM-FILTER-02 in progress: source and received-date filters are connected on web/native, preserving existing filters, bulk state and pagination. Synthetic tests cover UTC boundaries, invalid ranges, scope and capability checks. Target index/query and browser/device acceptance remain open.

CRM-FILTER-02 source locally accepted: CRM verifier and native typecheck/lint/110 tests passed; native `a831b54` local only. Target query/index, browser and device acceptance remain deferred.

CRM-FILTER-02 locally accepted with target/browser/device acceptance deferred. CRM-COLLAB-01 begins approved handoff notes and staff mentions.

CRM-COLLAB-01 in progress: a default-off web/native handoff note and single in-app mention are staged, with current recipient scope checked at write and notice read. Synthetic service, API, web and native interaction tests pass. Assignment integration, multi-recipient mentions and target/browser/device acceptance remain open.

CRM-COLLAB-01 staged checkpoint: CRM verifier and native typecheck/lint/111 tests passed; native `d5b44bf` local only. Multiple recipients and transfer integration remain in scope.

CRM-COLLAB-01 continuation: up to 10 eligible recipients, deterministic per-recipient notices, partial-delivery failure checks and a separate post-assignment handoff path are staged on web/native. The staff picker is limited to the first 100 active staff; target/browser/device acceptance remains pending.

CRM-COLLAB-01 staged: multi-recipient and post-assignment path pass CRM verifier and native typecheck/lint/111 tests; native `7426077` local only. Staff-directory pagination and release acceptance remain open.

CRM-COLLAB-01 continuation: paged staff discovery removes the first-100 limit in source, preserves multi-page selections and drafts, and keeps current-scope checks. Synthetic >100-staff and native paging/stale-enquiry tests pass. Target query and browser/device acceptance remain pending.

CRM-COLLAB-01 paged-directory source staged: CRM verifier and native typecheck/lint/113 tests passed; native `16b92ef` local only. Web cross-page interaction and target/browser/device acceptance remain open.

CRM-COLLAB-01 continuation: web interaction checks now cover multi-page selection, draft retention, network retry, stale lead and access loss. Synthetic service and native coverage already pass; target/browser/device acceptance remains open.

CRM-COLLAB-01 source locally accepted with synthetic web/native paging, scope, retry and assignment-path checks; target cursor, actual browser/device and release remain deferred.

CRM-COLLAB-01 locally accepted with target/browser/device acceptance deferred. CRM-BULK-TASK-01 begins approved previewed bulk follow-up creation.

CRM-BULK-TASK-01 in progress: previewed web/native manager bulk follow-up creation is staged with version checks, deterministic per-item IDs and partial outcomes. Synthetic service, API and web/native interaction tests pass. Target/browser/device acceptance remains pending.

CRM-BULK-TASK-01 source locally accepted: CRM verifier and native typecheck/lint/115 tests passed; native `4490f47` local only. Target/browser/device and deployment acceptance remain deferred.

CRM-BULK-TASK-01 locally accepted with target/browser/device acceptance deferred. CRM-FILTER-03 begins approved team filtering for enquiry lists.

CRM-FILTER-03 in progress: global-management team filtering is connected on web/native, preserving existing filters and paging. Synthetic scope, API, web render and native interaction tests pass. Target query and browser/device acceptance remain pending.

CRM-FILTER-03 source locally accepted: CRM verifier and native typecheck/lint/116 tests passed; native `2998248` local only. Target query, browser and device acceptance remain deferred.

CRM-FILTER-03 locally accepted with target/browser/device acceptance deferred. MOB-OFFLINE-01 begins durable offline follow-up status updates requested by the user.

MOB-OFFLINE-01 in progress: source implements encrypted account-bound queued completion/cancellation for eligible saved personal tasks, explicit review/sync, server version and ownership rechecks, deterministic markers and uncertain-write locks. Synthetic service/storage/component tests pass; connected lifecycle, target and physical-device acceptance remain open. Also fixed missing native workspace capability flags for team filtering and bulk follow-ups.

MOB-OFFLINE-01: fixed unsaved saved-follow-up draft loss on Android back; native `dbd141c` local only. Synthetic guard and form checks pass. Actual Router/device and target acceptance remain pending. Investigate the analogous saved-enquiry note back path separately.

MOB-40 related fix: saved enquiry notes now guard Android Back against unsaved draft loss. Native `cfc3492` local only; synthetic guard/component test and native suite pass. Router and device acceptance remain pending.

MOB-OFFLINE-01: connected saved form, navigation guard and WorkspaceRoute synthetic interaction passes, with Expo removal hook simulated. Native `aa287ac` local only; actual Router/device and target acceptance remain pending.

MOB-OFFLINE-01 remains staged with real Router, target and device acceptance open. Continued independent source work under CRM-TAGS-FILTER-01: full scoped web/native tag filtering, requiring a queryable membership model and safe backfill; not implemented. [[Sessions/2026-12-05-tag-filter]]

CRM-TAGS-FILTER-01: staged deterministic case-insensitive membership IDs and validated diffs, with synthetic test and CRM verifier pass. Storage synchronization, backfill, scoped query and web/native controls remain.

CRM-TAGS-FILTER-01: source-only membership schema and idempotent active/inactive writes staged and synthetic-tested, including lost acknowledgment. No tag write integration, backfill, readiness gate, scoped query or clients yet.

CRM-TAGS-FILTER-01: default-off tag-edit membership synchronization and management-only one-enquiry reconciliation staged. Synthetic tests cover repair and uncertain writes; complete backfill, read gate, filter and clients remain.

CRM-TAGS-FILTER-01: 25-row cursor backfill pages staged and synthetic-tested across 27 enquiries, with management access and malformed-source checks. No persistent progress/readiness, operator route, scoped query or clients.

CRM-TAGS-FILTER-01 stages management-only persistent progress with serialized page advancement and fail-closed uncertain writes. Tests cover resume and authorization; readiness, concurrency-safe activation, query and clients remain.

CRM-TAGS-FILTER-01: management-only backfill status and batch page staged, with synthetic status authorization and error checks. Browser, readiness, filter and native remain open.

CRM-TAGS-FILTER-01: per-enquiry and paged-source missing/stale membership verification staged and synthetic-tested; orphan checks, persistent verification, readiness, queries and clients remain.

CRM-TAGS-FILTER-01: reverse orphan-membership scan and resumable two-pass verification counts staged with synthetic tests. Verification UI/restart, cross-process readiness, query and clients remain.

CRM-TAGS-FILTER-01: management verification status, advancement and audited restart staged; synthetic authorization tests and CRM verifier pass. Actionable repair, readiness, query and clients remain.

CRM-TAGS-FILTER-01: staged management check and repair for known enquiry references. Synthetic service coverage and CRM verifier pass; browser, orphan repair, readiness, filtering and clients remain.

CRM-TAGS-FILTER-01: staged paged management discrepancy discovery and explicit orphan retirement with current-source/role rechecks. Synthetic service tests and CRM verifier pass; readiness, filters, browser and target remain.

CRM-TAGS-FILTER-01: staged explicit audited clean-scan activation and default-off read guard with synthetic tests. Coordinated deployment, lock behavior, activation UI, scoped query and clients remain.

CRM-TAGS-FILTER-01: staged default-off scoped indexed web/native filtering, management activation and 120-membership synthetic scope/pagination checks. Native 17760c8 local only. Dedicated web/API, target query, concurrency/load, browser/device and release remain open.

CRM-TAGS-FILTER-01: connected synthetic web loader/form and mobile API checks pass; empty-index filter validation and revoked-staff denial added. Target Appwrite, concurrency/load and real browser/device remain open.

CRM-TAGS-FILTER-01: staged per-batch staff locking, tag-index epoch and final returned-lead rechecks. Synthetic index-change, reassignment and uncertain-epoch tests pass; production lock, target load/query, browser/device and release remain.

CRM-TAGS-FILTER-01: production-mode synthetic epoch uncertainty retains locks; scope/revocation/reassignment races and 1,000 additional matches pass. Result memory is page-bounded, but full scan, real target load, browser/device and rollout remain.

CRM-TAGS-FILTER-01 remains staged, default-off and awaiting target/load/browser/device acceptance. MOB-MANUAL-DRAFT-01 starts durable account-bound manual enquiry draft and process-death retry recovery; not yet implemented. [[Sessions/2026-12-05-manual-draft]]

MOB-MANUAL-DRAFT-01: native 9e99a08 stages account-bound encrypted draft recovery, offline editing of a previously opened form and immutable uncertain retry. Native typecheck/lint/136 tests and CRM verifier pass. Real Router/device/process-death, target and release remain open.

MOB-MANUAL-DRAFT-01: native aa85fdd locally stages session-keyed form and background/unmount submission protections; synthetic real-guard and marker-race checks plus native 139 tests and CRM verifier pass. Actual Router/device and target remain pending.

MOB-MANUAL-DRAFT-01 remains staged with real Router/device/process-death and target acceptance deferred. CAL-INVITE-01 begins approved downloadable appointment calendar files; not yet implemented. [[Sessions/2026-12-06-calendar-invites]]

CAL-INVITE-01 stages scoped web ICS download and native system-viewer opening with private temporary-file cleanup. Synthetic authorization, formatting and client lifecycle tests pass; actual browser, target, Android/iOS import and coordinated release remain pending. Native commit `8004cb0` is local only. [[Sessions/2026-12-06-calendar-invites]]

CAL-ATTENDEES-01 begins the approved appointment attendees workflow. Standalone bounded validation passes; schema, authorized persistence and web/native forms remain unimplemented. [[Sessions/2026-12-06-appointment-attendees]]

CAL-ATTENDEES-01 defines the optional attendee attribute in source only and tests legacy/corrupt parsing. No provisioning, persistence or client integration yet.

CAL-ATTENDEES-01 stages default-off existing-booking attendee edits on web/native; synthetic service and native interaction tests plus general checks pass. Native `12d4881` local only. Booking-time entry, dedicated web/API and target/browser/device acceptance remain open. [[Sessions/2026-12-06-appointment-attendees]]

CAL-ATTENDEES-01 stages web/native attendee entry during booking and existing-booking editing. Synthetic access, retry, lost-ack, mobile API and native interaction checks pass; CRM verifier and native typecheck/lint/143 tests pass. Native `59a5e93` local only. Target schema/concurrency, actual browser/device and coordinated release remain pending. [[Sessions/2026-12-06-appointment-attendees]]

CAL-WEEK-01 begins the approved weekly appointment calendar. Scoped query and web/native clients are not implemented. [[Sessions/2026-12-06-weekly-calendar]]

CAL-WEEK-01 stages a default-off web/native personal weekly schedule. Synthetic scope, timezone, paging, web loader, mobile API and native navigation checks pass; CRM verifier and native typecheck/lint/144 tests pass. Native `e04efba` local only. Target index/performance, cross-boundary/team views, browser/device and release remain open. [[Sessions/2026-12-06-weekly-calendar]]

CAL-WEEK-01 now stages cross-boundary appointments and global-manager all-counselor view; synthetic overlap, scope, API and native tests plus CRM verifier and native typecheck/lint/144 tests pass. Native `baffa29` local only. Team-restricted view, target multi-range/index compatibility, browser/device and release remain open. [[Sessions/2026-12-06-weekly-calendar]]

CAL-WEEK-01 stages a restricted-manager web team schedule, with synthetic isolation, mid-query team/role changes, privacy-safe cursor and web loader tests; CRM verifier passes. Native restricted-manager workspace is not implemented because existing mobile authorization rejects this role. Target index/load, browser/device and release remain pending. [[Sessions/2026-12-06-weekly-calendar]]

CAL-WEEK-01 stages an isolated online-only native team calendar session alongside the web team view; shared CRM mobile endpoints still reject restricted managers. Synthetic auth/team isolation/API and native component tests pass; CRM verifier and native typecheck/lint/145 tests pass. Native `60a32cb` local only. Full native integration, target/browser/device and release remain open. [[Sessions/2026-12-06-weekly-calendar]]

CASE-DETAILS-01 begins the approved application reference, conditions, decision and next-action workflow. Not implemented. [[Sessions/2026-12-06-case-tracking-details]]

CASE-DETAILS-01 stages scoped application reference, conditions, decision and next-action notes on web/native. Synthetic service, web, mobile API and native draft tests plus CRM verifier and native typecheck/lint/147 tests pass. Native `3574415` local only. Team-manager access, web draft guard, schema and target/browser/device/release remain open. [[Sessions/2026-12-06-case-tracking-details]]

CASE-DETAILS-01 stages team-restricted web/native tracking, a web unsaved-navigation/stale-save guard and native in-memory background draft rechecks. Focused 106 tests, CRM verifier and native typecheck/lint/149 tests pass. Native `522f7e1` local only. Target schema, native router, real browser/device and release remain open. [[Sessions/2026-12-06-case-tracking-details]]

CASE-TASK-01 begins approved case-linked follow-up creation and discovery. Not implemented. [[Sessions/2026-12-06-case-followups]]

CASE-TASK-01 stages case-linked follow-up creation/list on web and normal/team native, preserving recurrence and blocking unsafe separate duplicate moves. Synthetic service/API/client, CRM verifier and native typecheck/lint/151 tests pass. Native `11cbc4e` local only. Coordinated case/task movement, team-native task lifecycle, schema/worker, browser/device and release remain open. [[Sessions/2026-12-06-case-followups]]

CASE-TASK-01 team-native lifecycle actions are staged with synthetic server and native tests; native `1dfc9fa` is local only. Coordinated case/task movement and external acceptance remain open. [[Sessions/2026-12-06-case-followups]]

CASE-TASK-01 coordinated application and linked-task movement is staged behind a separate default-off gate, with recurrence journal updates, bounded scans and partial-write reconciliation instructions. Synthetic focused tests pass; target, worker, client/device and release acceptance remain open. [[Sessions/2026-12-06-case-followups]]

CASE-TASK-01 synthetic forward-reconciliation modeling now covers task, journal, case and audit failure boundaries and recurring recovery. Actual operator, target, browser/device, worker and release acceptance remain deferred. [[Sessions/2026-12-06-case-followups]]

COMMS-TEMPLATE-01 is the next approved source focus: reusable manual communication templates from the implementation plan, with scoped web/native access and explicit user-initiated handoff. Not yet implemented; sending/delivery and provider integration are separate. [[Sessions/2026-12-06-communication-templates]]

COMMS-TEMPLATE-01 stages a default-off versioned manager/staff service and source-only private collection; focused synthetic role, revocation and stale-version tests pass. Web/native, lead restrictions and delivery handoff remain unimplemented. [[Sessions/2026-12-06-communication-templates]]

COMMS-TEMPLATE-01 stages web management and lead-scoped web/native text discovery with communication restriction checks. Synthetic role/restriction tests, CRM verifier and native checks pass; native `541136a` local only. Direct app handoff and dedicated client/API, recovery, device and target acceptance remain open. [[Sessions/2026-12-06-communication-templates]]

COMMS-TEMPLATE-01 stages explicit web/native app handoff with scoped version and contact restriction checks, international phone validation and no delivery claim. Synthetic service and component checks pass; API/browser/device, target and release acceptance remain open. [[Sessions/2026-12-06-communication-templates]]

COMMS-TEMPLATE-01 authenticated synthetic web/mobile handoff checks now cover private no-store responses, restrictions, stale selection and origin rejection. Synthetic reassignment and unconfirmed-write lock retention pass. Target, browser/device and external app acceptance remain open. [[Sessions/2026-12-06-communication-templates]]

COMMS-TEMPLATE-01 source is staged across web/native with synthetic service, route and retained-lock checks and required CRM verification. No target, real browser/device or external-app acceptance; flags stay off. [[Sessions/2026-12-06-communication-templates]]

CASE-PARTNER-01 begins the approved university/partner directory and entry requirements workflow; not implemented. [[Sessions/2026-12-06-partner-directory]]

CASE-PARTNER-01 stages default-off private manager directory maintenance, paged staff discovery and application snapshot selection on web/native. Synthetic service, web, API and native selection checks pass. Target index/cursor, access-race, real browser/device and release acceptance remain open. [[Sessions/2026-12-06-partner-directory]]

CASE-PARTNER-01 now stages web/native name search with source-only full-text index. Synthetic search/paging, role revocation, mobile reassignment, web create/edit, snapshot persistence and native background response checks pass. Actual Appwrite query/index, browser/device and release remain unverified. [[Sessions/2026-12-06-partner-directory]]

CASE-PARTNER-01 source is staged across web/native with synthetic search, pagination, role/reassignment races, management and snapshot checks. Target index, browser/device and release remain deferred. Native `11dfb15` is local only. [[Sessions/2026-12-06-partner-directory]]

CASE-CHECKLIST-01 begins approved reusable application document checklists by destination/service; not implemented. [[Sessions/2026-12-06-reusable-checklists]]

CASE-CHECKLIST-01 stages default-off reusable service/destination templates, web/native application snapshots and current scanned-document status. Synthetic access, version, mismatch, scan/expiry, uncertainty and client checks pass; target, browser/device, scanner and deployment acceptance remain pending. [[Sessions/2026-12-06-reusable-checklists]]

CASE-CHECKLIST-01 synthetic role, reassignment, snapshot-race, web management, audit recovery and native background checks pass. Target, scanner, browser/device and deployment remain deferred. [[Sessions/2026-12-06-reusable-checklists]]

CASE-CHECKLIST-01 source is staged with synthetic manager, staff, version, access-race, recovery and native background checks; target, scanner, browser/device and release remain deferred. Native `fa29fd0` is local only. [[Sessions/2026-12-06-reusable-checklists]]

CASE-DOC-FOLLOWUP-01 begins the approved internal follow-up workflow for incomplete application documents; not implemented. External customer outreach remains a separate consent-controlled action. [[Sessions/2026-12-06-document-followups]]

CASE-DOC-FOLLOWUP-01 stages explicit internal document follow-ups across web/native, with case/checklist status validation, deterministic retry and uncertain-write lock retention. Synthetic service/API/client tests pass; target, worker and real browser/device acceptance remain open. [[Sessions/2026-12-06-document-followups]]

CASE-DOC-FOLLOWUP-01 synthetic readiness/reassignment races and mobile lost-ack/interrupted-audit retries now pass. Target lock recovery, worker, browser/device and release acceptance remain deferred. [[Sessions/2026-12-06-document-followups]]

CRM-INACTIVITY-01 begins the approved internal review/nurture task for genuinely inactive enquiries; not implemented. Existing record-age reporting remains distinct from last contact. [[Sessions/2026-12-06-inactivity-review]]

CASE-DOC-FOLLOWUP-01 source is staged with synthetic ready/reassignment races, exact retry, lost acknowledgement and interrupted-audit checks. Target lock recovery, worker, browser/device and release remain deferred. [[Sessions/2026-12-06-document-followups]]

CRM-INACTIVITY-01 stages default-off management policy, explicit activity-coverage date, bounded internal review worker, private health and web/native settings. Synthetic policy, evidence, race, deduplication, pagination and client checks pass. Target writer coordination/index, history completeness, worker, browser/device and rollout remain open. [[Sessions/2026-12-06-inactivity-review]]

CRM-INACTIVITY-01 built worker entry point now passes isolated synthetic production-lock and restart checks; actor/owner/closure races and simulated recovery/health are also covered. Target query and writer coordination, historical coverage, actual worker, browser/device and deployment remain open. [[Sessions/2026-12-06-inactivity-review]]

CRM-NEXT-ACTION-01 begins the approved active-enquiry next-action and reasoned-exception workflow; not implemented. [[Sessions/2026-12-06-next-action]]

CRM-NEXT-ACTION-01 stages global-manager web/native stale follow-up assignment repair with version and scope checks, audit and uncertain-write lock retention. Synthetic checks and CRM/native general checks pass; target, browser/device, recovery and release remain open. [[Sessions/2026-12-06-next-action]]

CRM-NEXT-ACTION-01 remains staged and disabled with writer, target recovery and browser/device acceptance open. The next independent approved source focus is an overdue follow-up digest; Resend delivery stays gated and unactivated. [[Sessions/2026-12-06-next-action]]

REMIND-DIGEST-01 begins the approved overdue follow-up digest across web/native and consent-controlled Resend delivery. Not yet implemented. [[Sessions/2026-12-07-overdue-digest]]

REMIND-DIGEST-01 stages a default-off scoped web/native overdue preview. Synthetic privacy/API/account-switch and general checks pass. Native `764cb6e` is local only; actual scheduled digest and consent-controlled Resend delivery remain unimplemented. [[Sessions/2026-12-07-overdue-digest]]

REMIND-DIGEST-01 now stages daily generic-link digest source, web/native consent and synthetic outbox/eligibility checks. Native `57b6aeb` is local; provider, schema, target, device and rollout remain pending. [[Sessions/2026-12-07-overdue-digest]]

REMIND-DIGEST-01 actual worker entry passes isolated synthetic interrupted-write, restart and consent-revocation checks. Keep provider, target, device and release gates pending and disabled while independent approved work continues. [[Sessions/2026-12-07-overdue-digest]]

STAFF-TIMEZONE-01 begins the approved per-user timezone preference across web/native. Not yet implemented; UTC storage and scheduling semantics must remain unchanged. [[Sessions/2026-12-07-staff-timezone]]

STAFF-TIMEZONE-01 stages validated web/native account settings and selected-zone display in the overdue digest preview. CRM verifier and native typecheck/lint/180 tests pass; native `9da974c` is local. Remaining date screens, offline behavior, schema and browser/device/release acceptance remain open. [[Sessions/2026-12-07-staff-timezone]]

STAFF-TIMEZONE-01 now supplies account-scoped timezone context to shared web date screens and native workspace, follow-up, appointment, case, team and pending-work screens. Native save clears the prior offline workspace before the write and updates the current session; old snapshots use Karachi. Synthetic SSR account isolation, native account/fallback/rerender and save checks pass. CRM session verifier passed typecheck/tests/build; native typecheck, lint and 181 tests passed. Native commit `274c598` is local only. Separate standalone date formatters and target/browser/device/release acceptance remain pending; no deployment or OTA. [[Sessions/2026-12-07-staff-timezone]]

STAFF-TIMEZONE-01 now applies account timezone to saved offline agenda and applications, contact and booking confirmations, date reports, and web/native article recovery. Web settings show the actual account zone. Calendar input/week and finance month boundaries remain unchanged. Synthetic saved-view account/fallback and encrypted snapshot preservation pass; CRM session verifier passed typecheck/tests/build; native typecheck, lint and 182 tests passed. Native commit `b10fca4` is local only. Cross-device live preference refresh, actual target/browser/device acceptance and coordinated release remain pending; no deployment or OTA. [[Sessions/2026-12-07-staff-timezone]]

STAFF-TIMEZONE-01 standard mobile workspace refresh now receives a default-off account-bound timezone profile, validates matching staff identity, and updates the active session only after the encrypted snapshot saves. Missing, invalid and mismatched profiles preserve the existing preference. Synthetic API gate/profile and native identity/fallback checks pass; CRM verifier passed typecheck/tests/build and native typecheck/lint/183 tests passed. Native `766f848` is local only. Restricted team-only refresh and stronger live account-switch/storage failure acceptance remain pending; no production or OTA change. [[Sessions/2026-12-07-staff-timezone]]

STAFF-TIMEZONE-01 restricted team-only sessions now refresh their own zone on foreground using the scoped settings endpoint; stale/background/account-switched responses are ignored, unavailable service preserves the zone, and current 401/403 signs out. Synthetic lifecycle/identity/revocation checks pass. CRM verifier passed typecheck/tests/build; native typecheck/lint/184 tests pass. Native `337f953` is local only. Real target/browser/device and end-to-end account-switch/storage failure acceptance remain pending; no deployment or OTA. Continue independent approved source features. [[Sessions/2026-12-07-staff-timezone]]

REPORT-LOST-REASONS-01 stages default-off scoped web/native current-state lost reason counts. It excludes free text, distinguishes missing/invalid data, rechecks actor and selected enquiry scope/stage, and discloses 500 selected/10,000 scanned limits. Synthetic team, counselor denial, reassignment, cap, mobile API and native render tests pass. CRM verifier passed typecheck/tests/build; native typecheck/lint/185 tests pass; native `cb3ce15` is local only. Target access/load, dedicated web render, real browser/device and rollout remain pending; team-only native reporting remains unsupported. [[Sessions/2026-12-07-lost-reasons]]

REPORT-LOST-REASONS-01 adds default-off restricted team-only native report access, explicit server team mode and current-scope rechecks. Synthetic team gating/role changes, unavailable provider, web loader/render and native team-mode checks pass; CRM verifier passed typecheck/tests/build and native typecheck/lint/186 tests pass. Native `590ff9e` is local only. Target load/scope, real browser/device and rollout remain pending; counts are bounded and not a transactional snapshot. [[Sessions/2026-12-07-lost-reasons]]

CRM-INTAKE-FILTER-01 stages default-off exact education-intake filtering on web/native using the authoritative profile and a source-only Appwrite index. Scope is applied before paging under the shared staff-access lock; selected lead versions are rechecked. Synthetic counselor/team, reassignment, pagination, malformed/over-limit profiles, web form and mobile compatibility checks pass. CRM verifier passed typecheck/tests/build; native typecheck/lint/186 tests pass; native `f276aba` is local only. User requested ADB testing: Android Expo Go loaded the native sign-in with two EditTexts and no WebView; synthetic input was cleared. No authenticated intake, target index/collation/load, physical device or release acceptance. Intake+tag and filtered web bulk edits remain unavailable. [[Sessions/2026-12-07-intake-filter]]

CRM-INTAKE-FILTER-01 now combines exact intake and tag filtering through the ready tag index and rechecks current intake/tag inside existing enquiry and staff locks for filtered bulk edits, including routing. Synthetic scoped intersection, corrupt/unready index, changed intake/tag, routing guard and web/mobile API checks pass. CRM verifier passed typecheck/tests/build; native typecheck/lint/186 tests pass. Native `95f92df` is local only. Shared lock duration, target index/collation/load, authenticated Android and deployment remain unverified; no infrastructure or production change. [[Sessions/2026-12-07-intake-filter]]

CRM-SAVED-VIEWS-02 stages expanded private saved views for owner/team/service/destination/source/date/tag/intake plus existing stage/priority on web/native. Free-text search and ordering are excluded. Legacy view IDs remain unchanged and old mobile clients see only fully compatible views; newer mobile clients refuse to silently save partial filters on old servers. Synthetic privacy, validation, deterministic retry, gate and client tests pass. CRM verifier passed typecheck/tests/build; native typecheck/lint/188 tests pass. Native `4e82405` is local only. Source-only optional schema, target, authenticated browser/Android and release remain pending. [[Sessions/2026-12-07-expanded-saved-views]]

CRM-SAVED-VIEWS-02 now rejects stale manager-only owner filters for counselors instead of silently widening results; stored stage/priority and expanded filters fail closed if malformed, and extended reads recheck current staff. Synthetic revocation, stale scope, 45-view cap and corrupt records pass. Isolated Android Expo Go preview rendered synthetic saved views and its Open control reached a synthetic callback; visible actions were shortened with descriptive accessibility labels. CRM verifier passed typecheck/tests/build; native typecheck/lint/188 tests pass; native `002fdb2` is local only. Actual authenticated Android, Appwrite schema and release remain pending. User subsequently requested urgent EspoCRM lead migration; no export or verified importer is present. [[Sessions/2026-12-07-expanded-saved-views]]


CMS-MOB-01: native metadata recovery now transfers reviewed title, excerpt, author and SEO fields into the existing editor after fresh revision checks; synthetic interaction tests cover saving, reconnect and session change. Device and release acceptance remain pending. [[Sessions/2026-12-08-native-metadata-recovery]]


Native metadata recovery checkpoint a543e10 passed 192 native tests, typecheck/lint and CRM verifier; live API/device/OTA checks remain deferred. [[Sessions/2026-12-08-native-metadata-recovery]]


CMS-MOB-01: native metadata autosave and gated API staged; shared recovery body/media preservation, stale revisions, cross-client races and native editor behavior pass synthetic checks. Target/device/OTA remain pending. [[Sessions/2026-12-08-native-metadata-recovery]]


CMS-MOB-01 native metadata recovery autosave checkpoint d125c93 is local only. Shared API capability defaults off; native typecheck/lint, 194 tests plus focused editor integration and CRM verifier pass. Target/device/OTA remain pending. [[Sessions/2026-12-08-native-metadata-recovery]]

CMS-VISUAL-RECOVERY-01 stages private native recovery for pending text and formatting edits in the visual block editor, with protected markup retained and revision/body conflict checks. Recovery is reviewed through the existing draft screen and loaded into the HTML editor. Structural-operation form drafts are not recovered. Default-off; target, real device, deployment and OTA acceptance remain pending. [[Sessions/2026-12-08-visual-recovery]]

CMS-VISUAL-RECOVERY-01 continuation adds reviewed restoration of text/formatting edits into native blocks, including version and HTML consistency checks. Legacy HTML-only drafts stay source-only. Structural-operation form drafts remain unimplemented; target/device/release acceptance stays pending. [[Sessions/2026-12-08-visual-recovery]]

CMS-VISUAL-RECOVERY-01 locally stages private recovery and reviewed restoration for unfinished insert, image, list, nested-item and table forms, alongside text/formatting edits. Older clients and HTML replacement cannot silently discard a form. Synthetic service and native interaction checks pass; real target/device/release remain pending. An unselected formatting-link input remains memory-only. [[Sessions/2026-12-08-visual-recovery]]

CRM-EXPORT-DETAIL-01 stages a separate default-off global-management lead record export including saved source-details JSON, with preview text, bounded scans, audited authorization checks and web/mobile delivery. Linked records/files are excluded. Real Appwrite, browser/device and release acceptance remain pending. [[Sessions/2026-12-08-detailed-lead-export]]

CRM-EXPORT-DETAIL-01 now expands valid preserved Espo fields into separate CSV columns as well as retaining full details JSON; malformed source rows are labelled and their JSON remains present. Source headers use a bounded union and output size remains capped. Target and release acceptance remain pending. [[Sessions/2026-12-08-detailed-lead-export]]

MOB-OFFLINE-CREATE-01 stages saved-enquiry follow-up creation with account-bound, versioned forms, an encrypted pending queue and explicit foreground sync. Server access/version and idempotent creation are reused; conflicts require review. Target, actual Router/device and release acceptance remain pending. [[Sessions/2026-12-08-offline-followup-create]]

CRM-COMM-REVIEW-01 stages web/native scoped review by recorded communication permission or do-not-contact state. Missing preferences stay unknown and are not marketing consent. Cursor scanning, authorization, malformed records and UI are synthetically tested; target/query, device and release acceptance remain pending. [[Sessions/2026-12-08-communication-review]]

DOC-REQUEST-HISTORY-01 stages manual document request logging and paged history on web/native using scoped, idempotent private activity records. It does not send messages or prove delivery. Target, real browser/device and release acceptance remain pending. [[Sessions/2026-12-08-document-request-history]]

DOC-VERSION-01: source implemented and synthetic web/API/native interaction checks passed; target provisioning, coordinated rollout and physical-device acceptance remain pending. See [[Sessions/2026-12-08-document-versions]].

CAL-WEEK-01 team queue disclosure is staged for follow-ups, appointments, applications and consultations; the shared queue access-change test passed. Target and browser acceptance remain pending. [[Sessions/2026-12-08-team-queue-disclosure]]

CMS-GHOST-FEATURED-01 stages Ghost featured flag retention for new imports and dry-run inventory with idempotent existing-post preservation. Historical reconciliation, featured ordering across pages and target migration acceptance remain open. [[Sessions/2026-12-08-ghost-featured]]

CMS-GHOST-FEATURED-01 now stages a read-only source/target featured comparison with malformed and duplicate identity detection; synthetic tests pass. Target comparison and reviewed reconciliation remain pending. [[Sessions/2026-12-08-ghost-featured]]

CMS-GHOST-FEATURED-01 stages default-off Appwrite featured-first ordering across pages and immigration pagination; synthetic ordering, visibility and scan failure tests pass. Target Appwrite/load/browser and historical reconciliation remain open. [[Sessions/2026-12-08-ghost-featured]]

CAL-AVAILABILITY-01 stages gated weekly counselor availability settings on web/native with timezone and conflict safeguards. Booking review, leave/overnight support, target and device acceptance remain open. [[Sessions/2026-12-08-counselor-availability]]

CAL-AVAILABILITY-01 adds scoped weekly-hours display in web/native appointment booking, with synthetic access and stale-state checks. Proposed-slot evaluation, leave/overnight and external acceptance remain open. [[Sessions/2026-12-08-counselor-availability]]

CAL-AVAILABILITY-01 stages optional server-side weekly-hours validation for new bookings and reschedules under current staff/calendar locks. Synthetic DST, missing schedule, outside-hours and retry checks pass; overrides, leave, overnight and target/device acceptance remain open. [[Sessions/2026-12-08-counselor-availability]]

CAL-AVAILABILITY-01 adds gated overnight and midnight-end schedules with old-client overwrite protection and synthetic cross-midnight tests. Leave, outside-hours overrides and external acceptance remain open. [[Sessions/2026-12-08-counselor-availability]]

CAL-AVAILABILITY-01 stages web/native days-off controls and booking checks for inclusive local dates, with synthetic scope, stale-write and overnight tests. One-off overrides and external acceptance remain open. [[Sessions/2026-12-08-counselor-availability]]

CAL-AVAILABILITY-01 stages reasoned global-manager one-off overrides on web/native booking and rescheduling. Synthetic role, audit, conflict, retry and client checks pass; target/browser/device acceptance remains pending. [[Sessions/2026-12-08-counselor-availability]]

MIG-ESPO-RECONCILE-02 stages private record-level reconciliation and bounded target source-claim inventory. Synthetic privacy and failure tests pass; target and post-import acceptance remain pending. [[Sessions/2026-12-08-espo-reconciliation]]

MOB-OFFLINE-LEAD-EDIT-01 starts account-bound offline lead stage/priority editing using shared CRM validation and idempotent synchronization. Not yet implemented. [[Sessions/2026-12-08-offline-lead-edits]]

MOB-OFFLINE-LEAD-EDIT-01 stages saved-enquiry stage/priority edits in an encrypted account-bound queue, with explicit review/sync and shared policy/idempotency checks. Synthetic tests pass; actual Router/device, schema and release acceptance remain open. [[Sessions/2026-12-08-offline-lead-edits]]

STAFF-TIMEZONE-01 continuation formats native next-action, assignment-repair and duplicate follow-up review timestamps using the account zone. Focused interactions and native typecheck/lint/239-test suite passed; an additional duplicate-review test passed separately. Native `58b928f` is local only; target/device and release remain pending. [[Sessions/2026-12-08-staff-timezone-continuation]]

CRM-PERMISSION-FILTER-01 begins the approved combined enquiry/recorded-communication filter. Scoped bounded service source and synthetic tests are staged; tag/intake intersection, web/native integration, bulk safeguards and target/load acceptance remain unfinished. No production activation. [[Sessions/2026-12-08-permission-filter]]

CRM-PERMISSION-FILTER-01 now connects scoped web/native filters with intake/tag intersection and locked bulk preference checks. Synthetic service, role, authenticated route, rendered web and bulk checks pass; native typecheck/lint/241 tests passed, `66d4c37` local only. Intake-filtered bulk remains blocked by the existing web action; permission filters are not saved as views. Target performance, cursor/index, browser/device and release remain open. [[Sessions/2026-12-08-permission-filter]]

CRM-PERMISSION-FILTER-01 now releases the staff-access lock between scan batches and rechecks selected preference, lead access, intake and tags before returning. Synthetic concurrent lock and preference-change checks pass; counts remain live, and target load and release acceptance are pending. [[Sessions/2026-12-08-permission-filter]]

MOB-BULK-LEADS-01 stages default-off manager mobile bulk stage, priority and counselor updates using the shared lead policy, named confirmation, per-item outcomes and stop-on-uncertainty. Synthetic API/service/native checks pass; target/device and coordinated release remain pending. [[Sessions/2026-12-08-mobile-bulk-leads]]

MOB-BULK-LEADS-01 source checkpoint: searchable manager selection, stage/priority/counselor changes, reason checks, per-item results and stop on uncertain or revoked access. CRM verifier and native checks passed; native `f2a12ba` is local only. Target and device acceptance remain pending. [[Sessions/2026-12-08-mobile-bulk-leads]]

CRM-ROUTING-SPECIALTIES-01 stages shared round-robin eligibility by service, destination, team reference and recorded language, plus manager web/native settings and safe unassigned fallback. Synthetic policy/service/API/client checks pass. Separate branch matching, target schema/worker/load and real-client/release acceptance remain open. [[Sessions/2026-12-08-routing-specialties]]

CRM-ROUTING-SPECIALTIES-01 now stages branch matching via active enquiry-team directory records and capability-aware web/native settings. Legacy saves cannot erase branch restrictions; disabled branch logic fails closed for existing restrictions. Synthetic service and client checks pass; target/worker/device acceptance remains pending. [[Sessions/2026-12-08-routing-specialties]]

CRM-INTAKE-LANGUAGE-01 stages optional language capture across four public enquiry forms. Initial counselor routing and unsaved communication settings use the intake value only when no preference record exists; existing preferences take precedence. Synthetic validation, retry and routing checks pass; browser/target/release acceptance remains pending. [[Sessions/2026-12-08-intake-language]]

MIG-ESPO-SOURCE-GUARD-01 stages a required separate current-export comparison before any importer target connection or journal creation. Synthetic unchanged/changed/same-file and HTTP recovery checks pass; freshness is an operator requirement and actual migration remains pending. [[Sessions/2026-12-08-espo-source-guard]]

CRM-PERMISSION-FILTER-01 web intake-filtered bulk and tag-only membership revalidation are staged; 206 focused synthetic tests pass. Target/browser/device and release acceptance remain pending. [[Sessions/2026-12-08-permission-filter]]

CRM-PERMISSION-FILTER-01 stages private communication-filter saved views across web/native, isolated from older clients; target query and release acceptance remain pending. [[Sessions/2026-12-08-permission-filter]]

MOB-MANUAL-DRAFT-01 stages one prepared offline manual-enquiry draft and explicit online submission; broader checks and target/device acceptance remain pending. [[Sessions/2026-12-09-offline-manual-enquiry]]

CRM-ROUTING-AVAILABILITY-01 stages optional working-hours and leave checks for manual/automatic round robin, with deferred intake and web/native disclosure. Target/device and release acceptance remain pending. [[Sessions/2026-12-09-routing-availability]]

CONSULT-SUMMARY-01 stages a filtered counselor/destination consultation grouping on web/native. Scoped synthetic tests pass; target, performance and release acceptance remain pending. [[Sessions/2026-12-09-consultation-summary]]

CONSULT-SUMMARY-01 adds audited, formula-safe CSV export on web/native; truncated scans are rejected. Target/device acceptance remains pending. [[Sessions/2026-12-09-consultation-summary]]

CONSULT-PERSONAL-01 stages counselor-only scoped consultation history on web/native, with access rechecks and bounded pagination. Target/device and release acceptance remain pending. [[Sessions/2026-12-09-personal-consultations]]

MOB-MANUAL-QUEUE-01 stages five encrypted offline enquiry submissions with explicit foreground review/sync, same-ID retries and locked assignment-role checks. Target/device acceptance remains pending. [[Sessions/2026-12-09-offline-manual-queue]]

MIG-CSV-SELF-SERVICE-01 stages read-only administrator CSV mapping review on web/native. Durable preflight/apply/progress/recovery are not implemented; no production activation. [[Sessions/2026-12-09-csv-review]]

MIG-CSV-SELF-SERVICE-01 now includes gated read-only target preflight in web/native source. Durable execution, recovery and reconciliation are still unimplemented. [[Sessions/2026-12-09-csv-review]]

MIG-CSV-SELF-SERVICE-01 stages private hash-checked jobs after a fresh target preflight; execution, progress, recovery, retention and target acceptance are not implemented. [[Sessions/2026-12-09-csv-review]]

MIG-CSV-SELF-SERVICE-01 now includes source for a gated operator worker and last-recorded web/native job progress. User-initiated execution, recovery, retention and external acceptance remain open. [[Sessions/2026-12-09-csv-review]]

MIG-CSV-SELF-SERVICE-01 adds gated web/native execution requests and a single-job worker cycle. Recovery, retention, production/target/device acceptance remain open. [[Sessions/2026-12-09-csv-review]]

MIG-CSV-SELF-SERVICE-01 stages read-only aggregate reconciliation and safe deletion of never-requested jobs. Failed-job lock recovery and completed-job retention remain open. [[Sessions/2026-12-09-csv-review]]

MIG-CSV-SELF-SERVICE-01 adds gated web/native read-only journal and lock inspection. Safe lock recovery, completed-job retention and target/device acceptance remain open. [[Sessions/2026-12-09-csv-review]]

MIG-CSV-SELF-SERVICE-01 adds a read-only private recovery evidence report; automated lock recovery and completed-job retention remain open. [[Sessions/2026-12-09-csv-review]]

MIG-CSV-SELF-SERVICE-01 adds gated completed-job source retirement with retained journal and progress; interrupted-removal recovery, real target and deployment acceptance remain open. [[Sessions/2026-12-09-csv-review]]

MIG-CSV-SELF-SERVICE-01 stages supervised recovery for tokenized interrupted retention; legacy locks, interrupted imports and external acceptance remain open. [[Sessions/2026-12-09-csv-review]]

MIG-CSV-SELF-SERVICE-01 adds a narrowly gated operator command for confirmed-write lock recovery. Target acceptance, quiescence evidence and general interrupted-import recovery remain open. [[Sessions/2026-12-09-csv-review]]

MIG-CSV-SELF-SERVICE-01 adds supervised acknowledged recovery for eligible unconfirmed journal phases and web/native assessment labels. Live quiescence and disposable-target acceptance remain outstanding. [[Sessions/2026-12-09-csv-review]]

REPORT-STAGE-AGE-01 begins the approved current-stage age report on web/native, with unknown history shown explicitly. [[Sessions/2026-12-09-stage-age]]

REPORT-STAGE-AGE-01 stages scoped web/native current-stage age reporting based on completed recorded transitions; incomplete, imported, offline-recovered and ambiguous histories remain unknown. Target/index, browser/device and release acceptance are pending. [[Sessions/2026-12-09-stage-age]]

REPORT-COHORT-CONVERSION-01 begins scoped current Converted-stage creation cohorts on web/native, with explicit denominator and safe aggregate export. [[Sessions/2026-12-09-cohort-conversion]]

REPORT-COHORT-CONVERSION-01 stages scoped web/native current Converted-stage creation cohorts and audited aggregate CSV. Partial scans suppress rates and export; target/load, browser/device and release acceptance remain pending. [[Sessions/2026-12-09-cohort-conversion]]

REPORT-APPLICATION-COHORT-01 begins scoped current application and enrolled-case creation cohorts on web/native. [[Sessions/2026-12-09-application-cohorts]]

REPORT-APPLICATION-COHORT-01 stages scoped web/native current linked-case and enrolled-case creation cohorts with audited aggregate CSV, unknown handling and incomplete-scan safeguards. Target/index/load, browser/device and release acceptance remain pending. [[Sessions/2026-12-09-application-cohorts]]

REPORT-DOCUMENT-READINESS-01 begins scoped current application checklist readiness on web/native. [[Sessions/2026-12-09-document-readiness]]

REPORT-DOCUMENT-READINESS-01 stages scoped web/native applied-checklist readiness and audited current-page CSV. Missing checklists and document inventories above 100 stay unknown; target/schema/load, browser/device and release acceptance remain pending. [[Sessions/2026-12-09-document-readiness]]

CRM-INTAKE-ATTRIBUTION-01 stages optional current-page campaign labels on four public enquiry forms, with validation and scoped web/native detail display. No cross-page persistence or historical campaign reporting; external browser and target acceptance remain pending. [[Sessions/2026-12-09-intake-attribution]]

CRM-INTAKE-ATTRIBUTION-01 extends the current-stage cohort report with opt-in campaign names, unknown attribution, bounded aggregation and audited export on web/native. Target/load and browser/device acceptance remain pending. [[Sessions/2026-12-09-intake-attribution]]

REPORT-CASE-STAGE-COHORTS-01 stages current linked case counts by type and stage within application creation cohorts on web/native and audited CSV. Seven focused tests pass; target/load, browser/device and release acceptance remain pending. [[Sessions/2026-12-09-case-stage-cohorts]]

CRM-LEAD-TIMELINE-CHANGES-01 stages scoped completed assignment, stage and priority before/after history on web/native from existing audit records. Synthetic projection and authenticated API checks pass; target/browser/device and release acceptance remain pending. [[Sessions/2026-12-09-lead-timeline-changes]]

MOB-PIPELINE-01 stages native scoped stage browsing, independently paged results and enquiry navigation using the existing lead-list API. Focused interaction/route tests pass; target load, device and release acceptance remain pending. [[Sessions/2026-12-09-mobile-pipeline]]

MOB-PIPELINE-01 now stages an explicitly partial offline pipeline over the encrypted workspace, with eligible saved edit, note and follow-up forms. Focused synthetic interactions pass; process-death, device and target acceptance remain pending. [[Sessions/2026-12-09-mobile-pipeline]]

CRM-ACTIVITY-HISTORY-01 stages default-off scoped cursor-paged enquiry history on web/native beyond the recent 100 entries. Synthetic API access/pagination and native interaction checks pass; target cursor/index/load, browser/device and release acceptance remain pending. [[Sessions/2026-12-09-activity-history]]

REPORT-LOST-EXPORT-01 stages default-off audited aggregate lost-reason CSV export on web/native, with partial/changed-scan refusal and current global/team access checks. Synthetic service, team API and native interaction tests pass; target/browser/device acceptance remains pending. [[Sessions/2026-12-09-lost-reason-export]]

MIG-CSV-JOB-SAFETY-01 stages clearing of stale job evidence and confirmation on web/native job switches, status checks and uncertain actions; focused retry-safety interactions pass. Worker, target, browser/device and release acceptance remain pending. [[Sessions/2026-12-09-csv-job-safety]]

MIG-CSV-STAGE-RECOVERY-01 stages creator-scoped job status and default-off stable staging IDs across web/native, including same-input retry and incomplete-directory refusal. Synthetic tests pass; actual filesystem crash, target worker, browser/device and rollout acceptance remain pending. [[Sessions/2026-12-09-csv-stage-recovery]]

MIG-CSV-STAGE-RECOVERY-01 now stages persistent account-scoped opaque job references on web and encrypted device storage on native, saved before sending and explicitly removable without deleting jobs. Synthetic account/storage/failure checks pass; actual process-death and target acceptance remain pending. [[Sessions/2026-12-09-csv-stage-recovery]]

MIG-CSV-STAGE-RECOVERY-01 stages default-off creator-scoped server reference discovery and pre-directory private intents on web/native. Unsettled intents block progress/request/deletion; deleted IDs are not yet durably reserved against delayed staging or reuse. Synthetic coverage passes; actual crash, target/load and device acceptance remain pending. [[Sessions/2026-12-09-csv-stage-recovery]]

MIG-CSV-STAGE-RECOVERY-01 stages durable deleted-ID reservations and completion markers, blocking delayed staging reuse and displaying interrupted/contradictory deletion as uncertain. Synthetic tests pass; reservation retention, real filesystem crash, target/device and rollout acceptance remain pending. [[Sessions/2026-12-09-csv-stage-recovery]]

MIG-CSV-DELETION-RECOVERY-01 stages default-off supervised creator-scoped interrupted staging deletion inspection and recovery on web/native. Synthetic checks cover confirmation, ownership, changed evidence, locks and job switching. Actual crash, target and device acceptance remain pending; original Espo import locks are untouched. [[Sessions/2026-12-09-csv-deletion-recovery]]

CMS-GHOST-FEATURED-REVIEW-01 adds validated target article IDs and versions to the private read-only comparison. Four synthetic tests pass. Supervised reconciliation and target acceptance remain unfinished; no content changed. [[Sessions/2026-12-08-ghost-featured]]

CMS-GHOST-FEATURED-REVIEW-01 now stages supervised individual comparison-to-editor reconciliation on web/native, including direct unset-to-false and visible article version. Synthetic comparison, CMS service and rendered/native interaction checks pass. Disposable-target/browser/device acceptance remains pending; no automatic writes or cutover. [[Sessions/2026-12-08-ghost-featured]]

CMS-VISUAL-LINK-RECOVERY-01 stages bounded unfinished mobile link-address recovery within the private visual draft, with validated field references and save/structure safeguards. Synthetic component and validation checks pass; target/device and compatibility acceptance remain pending. [[Sessions/2026-12-08-visual-recovery]]

MIG-CSV-INTENT-RECOVERY-01 stages supervised recovery of intact jobs left with staging intents on web/native. Synthetic evidence, ownership, confirmation, failure and job-switch tests pass; partial jobs require operator review and crash/target/device acceptance remains pending. [[Sessions/2026-12-09-csv-stage-recovery]]

MOB-CUSTOM-FIELD-SETTINGS-01 stages manager custom-field definition management on native using the existing web service. Synthetic mobile API role/gate and native edit tests pass; target/device and release acceptance remain pending. [[Sessions/2026-12-09-mobile-custom-field-settings]]

MOB-FINANCE-READINESS-01 stages owner-only audited native monthly/annual CSV text sharing and blocks retry after uncertain budget writes. Synthetic access, sharing, background and budget tests pass; target/device and deployment remain pending. [[Sessions/2026-12-09-mobile-finance-readiness]]

MOB-FINANCE-ACCESS-01 stages current-owner/session rechecks on Finance reads and native background revalidation with preserved drafts. Synthetic role-change and native lifecycle checks pass; actual target/device and release acceptance remain pending. [[Sessions/2026-12-09-finance-access-continuity]]

MOB-FINANCE-MONTH-01 stages guarded mobile month navigation, device-local date shortcut and cross-month post-save selection. Synthetic date and interaction tests pass; device and release acceptance remain pending. [[Sessions/2026-12-09-finance-month-workflow]]

MOB-FINANCE-DRAFT-01 stages a default-off encrypted single owner expense draft, offline review/edit and explicit online same-ID submission. Synthetic storage, flow and uncertainty tests pass; actual device/process-death, target and release acceptance remain pending. [[Sessions/2026-12-10-finance-device-draft]]

MOB-FINANCE-FILTERED-EXPORT-01 stages separately gated owner-only filtered monthly expense export on native using server revalidation and audit. Synthetic filter, authorization and confirmation tests pass; target/device acceptance remains pending. [[Sessions/2026-12-10-finance-filtered-export]]

MOB-FINANCE-INITIAL-LOAD-01 stages automatic current-month Finance loading after device-draft review. Synthetic tests and an isolated Android preview pass; authenticated target and physical-phone acceptance remain pending. [[Sessions/2026-12-10-finance-initial-load]]

- MOB-FINANCE-DRAFT-STATUS-01: source staged, synthetic service and native interaction checks pass; authenticated target, physical-device and release acceptance pending.

MOB-FINANCE-DRAFT-STATUS-01 direct mobile HTTP acceptance discovered and corrected an unreachable POST handler. Synthetic gate, authorization, validation, match/conflict/void/absence and no-store checks pass; target and phone acceptance remain pending.

MOB-FINANCE-REFRESH-01 stages correct-month refresh after confirmed mobile expense entry and ignores monthly/yearly reads from before backgrounding. Synthetic interaction checks pass; authenticated target, physical-device and release acceptance remain pending.

MOB-FINANCE-RECEIPT-SHORTCUT-01 stages an immediate receipt action after confirmed direct or device-draft mobile expense entry; existing native/browser receipt capability and access checks apply. Scanner, target, phone and release acceptance remain pending.

MOB-FINANCE-RECEIPT-SHORTCUT-01 combined Finance flow now verifies the receipt action after saved-draft submission. Incomplete confirmation retains the locked draft; target and phone checks remain pending.

MOB-FINANCE-BUDGET-REVIEW-01 stages a read-only mobile comparison of the current and attempted budget after an uncertain save; another save stays blocked and matching values do not establish the write outcome. Synthetic checks pass; target and phone acceptance remain pending.

MOB-FINANCE-OFFLINE-SUMMARY-01 stages an explicit owner-only, one-hour maximum secure local monthly spending/budget summary. Fresh owner access is checked before saving; offline display is read-only and warns access cannot be rechecked. Sign-out and saved-data removal request deletion. Physical-device and release acceptance remain pending.

MOB-FINANCE-YEAR-DRILLDOWN-01 stages month selection from the native annual Finance overview, with a guard for unfinished expense and budget edits. Synthetic navigation tests pass; target/phone/release acceptance pending.

MOB-FINANCE-OFFLINE-YEAR-01 extends opt-in owner-bound secure offline Finance to twelve monthly spending and budget aggregates. Fresh owner access is checked to save; snapshots expire within one hour and are read-only. Device, target and release acceptance remain pending.

MOB-FINANCE-OFFLINE-CATEGORIES-01 extends the opt-in monthly and annual offline owner summaries with validated aggregate expense category totals; no transaction details are stored. Legacy snapshots remain readable. Phone and release acceptance pending.

CONSULT-PERSONAL-SUMMARY-01 stages default-off web/native counselor destination counts using current enquiry ownership, bounded scoped pages and a final ownership recheck. Results are a live scan and explicitly partial when limited. Target/load/device acceptance pending.

CONSULT-PERSONAL-SUMMARY-01 now scans up to 5,000 candidate consultations in batches rather than 500 visible records, with current-owner checks and a partial warning when the cap is exceeded. Synthetic 5,001-record and reassignment checks and full CRM verifier pass; target query and lock performance pending.

CMS-VIDEO-EMBED-01 stages strict YouTube/Vimeo canonicalization, sandboxed web visual insertion and Appwrite rendering, with native reader link and protected-block preservation. Ghost public sanitization remains unchanged. Native insertion, browser/provider playback, CSP, device and release remain pending.

CMS-VIDEO-EMBED-01 now stages separately gated native video insertion, edit and deletion, retaining protected-block and unfinished-form recovery safeguards. Synthetic server, API and native interaction checks pass; browser playback, target CSP, phone and coordinated release remain pending.

CONSULT-PERSONAL-EXPORT-01 stages separately gated audited counselor-only destination CSV export on web/native. Partial scans and detected changes are refused; counts remain a live non-atomic view. Target load and device acceptance pending.

MOB-FINANCE-CONFIRMED-REFRESH-01 updates native finance after confirmed budget and void operations and invalidates stale annual reports after expense changes. Mobile source commit `f861395` is local only; synthetic interaction checks and native typecheck, lint and 336 tests pass. Target, physical phone, deployment and OTA acceptance remain pending. [[Sessions/2026-12-10-mobile-finance-confirmed-refresh]]

MOB-OFFLINE-ENQUIRY-VIEW-01 stages one explicit read-only, secure account-bound enquiry snapshot with fresh scope check and at-most-one-hour display. Native `904eb0c` local only; synthetic checks pass, physical-device and target acceptance pending. Expired encrypted bytes can persist until cleanup. [[Sessions/2026-12-10-offline-enquiry-snapshot]]

MOB-OFFLINE-ENQUIRY-VIEW-01 now stages up to five opt-in native snapshots with individual deletion and explicit capacity rather than the previous single snapshot. Native `64fa46e` local only. Full native 341-test suite and focused six tests pass; target, device and release acceptance pending. [[Sessions/2026-12-10-offline-enquiry-multiple]]

FIN-SPENDING-BREAKDOWN-01 stages owner web/native filtered monthly spending counts and totals by category and payment method, excluding voids. Native `1a28bd8` local only; synthetic tests and general checks pass. Browser, target, device and release acceptance pending. [[Sessions/2026-12-10-finance-spending-breakdown]]

FIN-WEB-EXPENSE-RECOVERY-01 stages guarded in-memory expense drafts and owner-only status inspection after uncertain web submissions. Synthetic action/component and CRM general checks pass; browser, target and deployment acceptance remain pending. Lost form state or retained locks require administrator investigation. [[Sessions/2026-12-10-web-finance-recovery]]

MOB-FINANCE-OFFLINE-PREP-01 stages explicitly prepared one-use blank mobile expense forms for cold offline draft creation, plus background preservation of unsaved draft edits. Native `adb143a` and `f63f986` local only; synthetic storage/component/guard checks and general checks pass. Device, target and release acceptance remain pending. [[Sessions/2026-12-10-mobile-finance-offline-preparation]]

MOB-FINANCE-DRAFT-QUEUE-01 stages up to five owner-bound mobile expense drafts with legacy migration, separate stable IDs and independent uncertain outcomes. Native `0847713` local only; synthetic storage/component and general checks pass. Multi-draft storage is unreadable by older clients; actual phone, rollback and target acceptance remain pending. [[Sessions/2026-12-10-mobile-finance-draft-queue]]

UI-FINANCE-ALIGNMENT-01 stages shared web component and mobile workspace/Finance/offline-enquiry alignment. Synthetic Android and responsive web previews were inspected; CRM verifier and native typecheck/lint/356 tests passed. Native `7913780` local only; narrow Android, authenticated browser, device and release acceptance remain pending. [[Sessions/2026-12-10-finance-ui-alignment]]

## Team application review reminders — 10 December 2026

TEAM-CASE-REVIEW-01 is staged, default off. A manager can nominate an active restricted manager in the enquiry's active team; the worker and inbox revalidate current team and reviewer access. Native has a scoped inbox and case-tracking entry. Focused server/worker tests (102), CRM typecheck/tests/build, and native typecheck/lint/358 tests pass; native commit `10de21b` is local only. Dedicated mobile HTTP capability/authorization and rendered workflow acceptance remain outstanding. Target, browser/device, deployment and OTA checks are pending. See [[Sessions/2026-12-10-team-case-review]].

MOB-OFFLINE-ENQUIRY-CLEANUP-01 stages owned, same-origin expired snapshot cleanup during a valid account read, preserving unknown and foreign records and reporting deletion errors. Six synthetic storage checks and native typecheck/lint/362 tests pass; `24ae3c2` remains local. Cleanup is opportunistic, and device/release acceptance remains pending. [[Sessions/2026-12-10-offline-snapshot-cleanup]]

REMIND-ASSIGNED-FIRST-CONTACT-01 is in progress: the original plan's assigned enquiry escalation is not covered by the existing unassigned worker. Shared eligibility rules and synthetic tests are staged only; worker, scoped inbox, web/native paths and release checks remain to be implemented. Missing connection evidence must be described as unknown history. [[Sessions/2026-12-10-assigned-first-contact]]

REMIND-DASHBOARD-SUMMARY-01 stages default-off scoped unread reminders on the web dashboard and native Today screen, separate from overdue work. A bounded live scan reports partial results and unavailable errors; synthetic service/API/native interaction checks pass. Native `0801742` is local only; target read cost, browser/device and release remain pending. [[Sessions/2026-12-10-reminder-summary]]

STAFF-TIMEZONE-LIVE-01 stages personal native cross-device timezone refresh on safe foreground screens, with account, draft and delayed-response guards. Synthetic lifecycle checks and native typecheck/lint/368 tests pass; native `111a6f1` is local only. Device, target and release acceptance remain pending. [[Sessions/2026-12-10-personal-timezone-refresh]]

DASHBOARD-FOLLOWUP-BOUNDS-01 stages explicit lower-bound labels when web/native dashboard follow-up counts have more pages; legacy native responses without a completeness flag are labelled potentially incomplete. Synthetic web and native checks pass; `b060f5b` local only. Target/browser/device and release remain pending. [[Sessions/2026-12-10-dashboard-followup-counts]]

DOC-EXPIRY-REVIEW-01 stages default-off scoped web/native expired and upcoming document review, excluding replaced versions. Six synthetic service tests, mobile HTTP and native interaction checks pass; native `04b6e45` local only. Restricted team-manager scope, rendered web, real races, target load and release remain pending. [[Sessions/2026-12-10-document-expiry-review]]

DOC-EXPIRY-REVIEW-01 team continuation stages separately gated active-team web access and native read-only review queue. Synthetic role/team and authenticated client checks pass; native `3c1140f` is local only. Native team document review actions, target/load and release remain pending. [[Sessions/2026-12-10-document-expiry-review]]

DOC-EXPIRY-REVIEW-01 team metadata continuation stages native team status/expiry edits behind a separate default-off gate, with active-team, prior-expiry, version, replacement and uncertain-write checks. Synthetic service/API/native tests pass; native `8e5594c` local only. Target, multiprocess, device and release acceptance remain pending. [[Sessions/2026-12-10-document-expiry-review]]

CRM-DUPLICATE-COMPARISON-01 stages separately gated, manager-only mobile comparison of source and retained enquiry fields, matching existing web comparison. Synthetic HTTP and native rendering checks pass; mobile 4d32a8c is local. Actual lifecycle/target/device and full merge remain pending. [[Sessions/2026-12-11-duplicate-field-comparison]]

CRM-ASSIGNMENT-TIME-01 stages optional assignment timestamps for supported manual, claim and update/routing writers, with web/native display and unknown historical dates. Synthetic checks pass; complete writer audit and target/device acceptance pending. Mobile ff4b1c8 local. [[Sessions/2026-12-11-assignment-timestamp]]

CRM-FINANCE-UI-01 is in progress: first web/native Finance alignment and information-order edits are staged; rendered web and emulator review remains pending. Assigned first-contact assignment timing is separately gated and source-tested, with target rollout pending. [[Sessions/2026-12-11-assigned-timing-and-finance-ui]]

CRM-FINANCE-UI-01 continuation: synthetic Android showed tabs displaced by secondary actions; tabs now lead, form fields have visible labels and accessible selected choices. Synthetic web review led to non-stretching Finance panels. Physical-device and authenticated browser acceptance remain pending. [[Sessions/2026-12-11-assigned-timing-and-finance-ui]]

CRM-HANDOFF-RECONCILIATION-01 is the next source focus. Inspection identified retained lead/staff/calendar locks after uncertain writes and legitimate delegated tasks whose owners can differ; a safe workflow must use specific pending audit evidence and supervised writer-drain procedures. No recovery or lock bypass is implemented yet. [[Sessions/2026-12-11-handoff-reconciliation]]

CRM-HANDOFF-RECONCILIATION-01 stages a default-off global-manager web inspection by pending audit ID with bounded linked counts, delegated-follow-up separation and rechecks. This is read-only live evidence; audit discovery, native workflow, real target acceptance and supervised recovery remain pending. [[Sessions/2026-12-11-handoff-reconciliation]]

CRM-HANDOFF-RECONCILIATION-01 now stages paged pending-audit discovery and separately gated native read-only inspection. Synthetic service/native interaction and general checks pass; dedicated mobile HTTP, target pagination/concurrency, device and supervised recovery remain pending. [[Sessions/2026-12-11-handoff-reconciliation]]

CRM-HANDOFF-RECONCILIATION-01 now exposes bounded record-level inspection evidence on web/native; synthetic direct mobile HTTP gate, scope and audit-binding checks pass. Target and rendered acceptance and supervised recovery remain pending. [[Sessions/2026-12-11-handoff-reconciliation]]

CRM-HANDOFF-RECONCILIATION-01 stages a default-off operator-selected repair CLI for version-pinned non-delegated follow-ups and applications, with durable private intent/confirmation journal and explicit maintenance attestations. No automatic lock release, appointment repair or full-handoff completion. Target/operational/crash acceptance remains pending. [[Sessions/2026-12-11-handoff-reconciliation]]

CRM-HANDOFF-RECONCILIATION-01 repair now stages pending/confirmed CRM activities in addition to a private journal. Synthetic audit uncertainty and manager-only timeline projection checks pass; authenticated human operator attribution, target and crash recovery remain pending. [[Sessions/2026-12-11-handoff-reconciliation]]

CRM-HANDOFF-RECONCILIATION-01 stages explicit operator-reviewed resolution of one pending repair audit. The declared manager account is checked but human identity is not authenticated; audit-only changes, target/crash/calendar/lock acceptance still pending. [[Sessions/2026-12-11-handoff-reconciliation]]

CRM-HANDOFF-RECONCILIATION-01 stages separately gated, version/time-pinned appointment repair and audit resolution with bounded destination-calendar conflict checks; web/native inspection exposes appointment times. Actual target paging, writer drain, calendar, device and release acceptance remain pending. [[Sessions/2026-12-11-handoff-reconciliation]]

CRM-HANDOFF-RECONCILIATION-01 stages separately gated, audit-only recovery of an interrupted resolution using exact plan/evidence and independent maintenance attestations. No linked record or lock is changed; target/crash and authenticated-operator acceptance remain pending. [[Sessions/2026-12-11-handoff-reconciliation]]

CRM-HANDOFF-RECONCILIATION-01 stages separately gated, audit-only original-handoff review closure with two bounded linked scans and explicit incomplete-before-image acknowledgment. It does not release locks; target/schema, future-writer, crash and operator acceptance remain pending. [[Sessions/2026-12-11-handoff-reconciliation]]

MOB-TODAY-DESIGN-01 improves Today hierarchy and groups actions beside their sections using the installed mobile design skill. Native `7d25c2d` is local; typecheck, lint and 404 tests pass. Physical-phone, narrow-screen and large-text visual acceptance remain pending. [[Sessions/2026-12-11-mobile-today-design]]

CRM-DUPLICATE-STAGE-01 stages separately gated audited duplicate stage decisions on web/native. Synthetic service, mobile HTTP and native interaction checks pass; policy-gate integration, concurrent edits, target and device acceptance remain pending. [[Sessions/2026-12-11-duplicate-stage-review]]

CRM-DUPLICATE-STAGE-01 continuation adds server-provided blockers to web/native and synthetic required-field, next-action and concurrent-edit checks. Actual target, rendered web, phone and coordinated release acceptance remain pending. [[Sessions/2026-12-11-duplicate-stage-review]]

CRM-DUPLICATE-TAGS-01 stages gated web/native comparison and reasoned copying of missing source tags while retaining originals and updating the optional tag index. Synthetic service, mobile HTTP and native checks pass; rendered, concurrency, recovery, target and device acceptance remain pending. [[Sessions/2026-12-11-duplicate-tags]]

CRM-DUPLICATE-TAGS-01 continuation stages per-tag selection on web/native with explicit subset validation and storage-limit checks. Synthetic service, HTTP and native checks pass; older staged clients require a coordinated update. Target, rendered and recovery acceptance remain pending. [[Sessions/2026-12-11-duplicate-tags]]

CRM-DUPLICATE-EDUCATION-01 stages gated manager education-profile comparison and selected-field reconciliation across web/native. Synthetic service, mobile HTTP and native interaction checks pass; browser, concurrency, recovery, target and phone acceptance remain pending. [[Sessions/2026-12-11-duplicate-education]]

CRM-DUPLICATE-IMMIGRATION-01 stages gated manager immigration-profile comparison and selected-field reconciliation across web/native. Synthetic service, mobile HTTP and native interaction checks pass; browser, concurrency, recovery, target and phone acceptance remain pending. [[Sessions/2026-12-11-duplicate-immigration]]

CRM-FOLLOWUP-DUE-FILTER-01 stages gated scoped overdue/next-24-hour filtering before pagination on web/native, with a fixed cutoff and separate mobile list state. Synthetic queue, HTTP, web render and transport checks pass; real target indexes/legacy dates, full native navigation and phone acceptance remain pending. [[Sessions/2026-12-11-followup-due-filter]]

CRM-FOLLOWUP-DUE-FILTER-01 continuation stages a read-only, bounded aggregate UTC-format scan and query-shape probe for operators. Synthetic tests pass; the live scan is not transactional and has not been run against the target. [[Sessions/2026-12-11-followup-due-filter]]

CRM-FOLLOWUP-CLASSIFICATION-01 stages gated type/priority filtering before paging on web/native, including legacy General/Normal defaults and combined due windows. Synthetic queue, mobile HTTP/client and web render checks pass; target null/index behavior, full navigation and phone acceptance remain pending. [[Sessions/2026-12-11-followup-classification-filter]]

CRM-FOLLOWUP-OWNER-01 stages gated manager follow-up owner/unassigned filtering before paging on web/native, combined with existing filters. Synthetic role, paging, HTTP, web and native checks pass; first-100 active staff directory, target queries and device acceptance remain limitations. [[Sessions/2026-12-11-followup-owner-filter]]

CRM-FOLLOWUP-OWNER-01 continuation stages paged global-management staff selection, including inactive staff, on web/native. Synthetic multi-page, role, HTTP and component checks pass; removed staff, real target cursor behavior and device acceptance remain limitations. [[Sessions/2026-12-12-followup-owner-directory]]

MOB-FINANCE-DESIGN-02 applies the installed mobile design skill to the native monthly Finance overview: labelled month, aligned budget, and accessible category disclosure. Native typecheck, lint and focused interaction checks pass; narrow-screen, large-text and authenticated phone visual acceptance, OTA and deployment remain pending. [[Sessions/2026-12-12-mobile-finance-design]]

MOB-OFFLINE-APPOINTMENT-DRAFT-01 is **in progress**: gated server-side enquiry version checks and private native draft storage are staged, with focused synthetic tests. No user-facing draft workflow exists yet; preserve full appointment fields and implement explicit online review and safe recovery next. Target/device and release remain pending. [[Sessions/2026-12-12-offline-appointment-drafts]]

MOB-OFFLINE-APPOINTMENT-DRAFT-01 continuation connects device draft creation and account review to explicitly version-checked online booking, with immutable retry on uncertainty. Synthetic save, field-preservation, stale-enquiry and retry tests pass; real lifecycle, storage cleanup, target and device acceptance remain pending. Flags remain disabled. [[Sessions/2026-12-12-offline-appointment-drafts]]

MOB-OFFLINE-APPOINTMENT-DRAFT-01 now stages cold-offline draft preparation from a previously saved, account-bound enquiry form. One-use form consumption and draft creation share one secure commit. Synthetic scope, expiration, failure, offline UI and API checks pass; real lifecycle, target, device and release acceptance remain pending. [[Sessions/2026-12-12-offline-appointment-drafts]]

MOB-OFFLINE-APPOINTMENT-DRAFT-01 lifecycle continuation fixes stale and stuck review state after a background transition during a draft operation. Synthetic delayed-response and preflight interruption tests pass; real Router, device, cleanup and target acceptance remain pending. [[Sessions/2026-12-12-offline-appointment-drafts]]

MOB-OFFLINE-APPOINTMENT-DRAFT-01 adds confirmed removal of unsubmitted device drafts while retaining unconfirmed attempts and consumed IDs. Synthetic cleanup and background tests pass; actual SecureStore/device, Router, target and release acceptance remain pending. [[Sessions/2026-12-12-offline-appointment-drafts]]

COMMS-TEMPLATE-MOBILE-SETTINGS-01 stages separately gated native manager template administration using the existing versioned, audited service. Synthetic API authorization/gate/stale-edit and native creation/uncertain-write checks pass; target, actual Router/device and release acceptance remain pending. [[Sessions/2026-12-12-mobile-template-settings]]

MIG-ESPO-RECONCILE-RETRY-01 stages bounded retries for transient read-only reconciliation requests and privacy-safe failure categories after a live scan failed generically. Synthetic tests pass; the original cause and a complete current target scan remain unverified. [[Sessions/2026-12-12-espo-reconcile-reliability]]

CASE-PARTNER-MOBILE-SETTINGS-01 stages separately gated global-manager native directory administration using the existing versioned and audited service. Synthetic HTTP and native search/paging/create/uncertain-write tests pass; target, actual Router/device and release acceptance remain pending. [[Sessions/2026-12-12-mobile-partner-settings]]

CASE-CHECKLIST-MOBILE-SETTINGS-01 stages separately gated global-manager native checklist template administration using the existing versioned and audited service. Synthetic HTTP and native category/create/uncertain-write tests pass; target, actual Router/device and release acceptance remain pending. [[Sessions/2026-12-12-mobile-checklist-settings]]

CASE-CHECKLIST-MOBILE-SETTINGS-01 continuation stages a fresh access and version check on return while retaining unfinished edits; synthetic unchanged, changed and revoked-access checks pass. Real Router/device and target acceptance remain pending. [[Sessions/2026-12-12-mobile-checklist-settings]]

MOB-MANAGER-SETTINGS-RETURN-01 stages fresh access and version checks for native partner and communication-template settings after return, preserving unchanged drafts and locking changed records. Synthetic client tests pass; actual Router/device and target acceptance remain pending. [[Sessions/2026-12-12-mobile-manager-settings-return]]

CAL-MOBILE-NOTES-01 stages separately gated native internal appointment note review/edit using current scope, versions and audited locking. Synthetic service, mobile API and native interaction checks pass; target, actual Router/device and release acceptance remain pending. [[Sessions/2026-12-12-native-appointment-notes]]

CAL-MOBILE-NOTES-01 continuation stages fresh access and appointment-version checks after return while preserving unsaved notes. Synthetic unchanged, changed and revoked-access checks pass; actual Router/device and target acceptance remain pending. [[Sessions/2026-12-12-native-appointment-notes]]

CAL-APPOINTMENT-SERVICE-01 stages optional service classification for existing appointments on web/native behind default-off gates. Legacy records remain unclassified. Synthetic service and mobile API checks and native suite pass; booking-time selection, rendered web, target schema, device and release acceptance remain pending. [[Sessions/2026-12-12-appointment-service]]

CAL-APPOINTMENT-SERVICE-01 now stages service selection for online web and mobile booking, with retry identity bound to the selection. Offline drafts cannot retain a selected service and block saving until cleared. Synthetic booking tests pass; target, device and release remain pending. [[Sessions/2026-12-12-appointment-service]]

CAL-APPOINTMENT-SERVICE-01 now preserves service selection in encrypted drafts created from online forms, rechecks availability before booking and locks the selected value after an uncertain submission. Synthetic storage and retry tests plus native typecheck/lint and 451 tests pass. Entirely offline-prepared drafts do not yet offer service selection. Mobile c916d24 remains local; target/device/release acceptance pending. [[Sessions/2026-12-12-appointment-service]]

CAL-APPOINTMENT-SERVICE-01 stages account-scoped, expiring cached service choices for entirely offline-prepared appointment drafts. Synthetic cache validation and draft selection checks pass; online availability is rechecked before submission. Actual workspace endpoint, target, device and release acceptance remain pending. [[Sessions/2026-12-12-appointment-service]]

CAL-APPOINTMENT-SERVICE-01 workspace HTTP coverage now verifies absent choices when either gate is off and service choices when both are enabled. Rendered web, target and device acceptance remain pending. [[Sessions/2026-12-12-appointment-service]]

CAL-APPOINTMENT-SERVICE-01 shows the optional service in scoped web/mobile appointment lists when gates are enabled. Mobile HTTP checks verify gated projection and omission of notes/edit options; target, rendered browser and device checks remain pending. [[Sessions/2026-12-12-appointment-service]]

FIN-PAYMENT-REFERENCES-01 begins approved payment reference/status tracking: owner-only gated service and private source schema staged, with initial synthetic checks. Web/mobile, history, uncertain-write recovery, target and deployment remain unfinished. [[Sessions/2026-12-12-payment-references]]

FIN-PAYMENT-REFERENCES-01 now stages gated owner-only web and native lead list/create/status interfaces and mobile API. Native synthetic uncertain-write and stale-version tests pass; authenticated HTTP, history, recovery, actual device and target remain pending. [[Sessions/2026-12-12-payment-references]]

FIN-PAYMENT-REFERENCES-01 stages private per-version pending/completed status history and web/native history views. Synthetic authenticated mobile HTTP, web loader, owner restriction, failed history completion and native interaction checks pass; target, device and supervised recovery remain pending. [[Sessions/2026-12-12-payment-references]]

FIN-PAYMENT-REFERENCES-01 stages separately gated owner-only read-only interrupted-write inspection on web/native. Bounded activity scan, pending history and current payment are evidence only; no automatic recovery or lock release. Synthetic service, mobile HTTP and native uncertainty checks pass; target, real device and supervised recovery remain pending. [[Sessions/2026-12-12-payment-references]]

FIN-PAYMENT-REFERENCES-01 stages minimal owner-bound native attempt markers before dispatch, allowing read-only inspection after reopening. Synthetic storage/account/concurrency/restart checks and 460 native tests pass; explicit supervised marker disposition, device, target and release remain pending. Mobile af75cde local only. [[Sessions/2026-12-12-payment-references]]

FIN-PAYMENT-REFERENCES-01 stages owner-only pending payment audit/history discovery on web/native, with bounded live pages and no writes. Synthetic service, mobile HTTP and background interaction checks pass; target indexes, supervised recovery, device and deployment remain pending. [[Sessions/2026-12-12-payment-references]]

FIN-PAYMENT-REFERENCES-01 stages operator-attested reconciliation of exact already-visible payment writes with private journal, history/audit verification and no lock/payment mutation. Synthetic create, update, mismatch and interruption tests pass. Absent writes, interrupted reconciliation, operator authentication, target and release remain pending. [[Sessions/2026-12-12-payment-references]]

FIN-PKR-01 is source-staged for opt-in web PKR reporting and writes, with rejection of mixed or unverified currency and a temporary old-mobile guard. Synthetic focused checks and full web checks pass. Native PKR, historical-data decisions, schema/target, W2 design and release remain pending. See `deploy/FINANCE-PKR.md`.


14 December 2026 · UI-W0/W1: approved and source in progress, with focused synthetic component checks passing. Browser baseline, visual and real keyboard/role acceptance remain pending. FIN-PKR-01 also has staged web and native source, with currency-aware mobile requests, cached summaries and drafts; schema, historical data treatment, device checks and rollout remain pending. See [[Web UI Redesign]] and `deploy/FINANCE-PKR.md`.

UI-W1 continuation: compact-navigation stale focus and absent-reminder layout corrected; 17 synthetic checks pass. Visual baseline and actual keyboard/role acceptance remain pending.

UI-W1 W002 source now reports unconfirmed remote sign-out revocation while clearing the local cookie; synthetic route and component checks pass. Browser, authenticated target and deployment verification remain pending.

FIN-PAYMENT-REFERENCES-01: supervised reconciliation now requires independently reviewed intended status and value; a mismatch stops before writes. Existing mobile markers do not supply original intent. Target and device acceptance remain pending. [[Sessions/2026-12-12-payment-references]]

FIN-PAYMENT-REFERENCES-01: native source adds device-local intent comparison for new payment markers, with legacy markers preserved. Matching is advisory and cannot resolve server uncertainty. Physical device and supervised disposition remain pending. [[Sessions/2026-12-12-payment-references]]

Mobile payment release prerequisite: three transitive dependency patches were updated; the follow-up production npm audit reported zero known vulnerabilities. Device and payment disposition acceptance remain pending.

FIN-PAYMENT-REFERENCES-01: owner-only read-only inspection now exposes the recorded reference and status-change reason for web/native comparison. It does not resolve uncertain writes or release locks. [[Sessions/2026-12-12-payment-references]]

FIN-PAYMENT-REFERENCES-01: native read-only inspection compares visible evidence against new device-bound intent fingerprints; stale or incomplete evidence remains unavailable and no marker is cleared. [[Sessions/2026-12-12-payment-references]]

FIN-PAYMENT-REFERENCES-01: separately gated owner-authenticated acknowledgement of completed matching reconciliation is source-staged on web/native; payment timeline events are owner-only. It does not verify device intent, writer drain, clear markers or release locks. Target, browser/device and release remain pending. [[Sessions/2026-12-12-payment-references]]

FIN-PAYMENT-REFERENCES-01: an additional default-off mobile/server comparison binds an owner-supplied fingerprint to current payment evidence, with a separate idempotent private activity. This is not device authentication or permission to clear markers or locks; target/device/release acceptance remains pending. [[Sessions/2026-12-12-payment-references]]

UI-W0/W1 continuation: pre-W1 comparison revision, source action/scope inventory and proposed wide/compact reading order are recorded in [[Sessions/2026-12-13-web-redesign]]. Sixteen synthetic W1 component checks passed. Baseline screenshots, walkthroughs and real browser interaction remain blocked by unavailable local browser access; no phase is marked accepted.

14 December 2026 · W0 synthetic trace found that returning from an enquiry using All enquiries leaves focus on the page rather than the prior record or a list heading. Track under W3 enquiry-list focus restoration; scope/filter return and baseline comparison still need representative synthetic data. [[Sessions/2026-12-13-web-redesign]]

14 December 2026 · W0 matched query-aware synthetic comparison: both baseline and current enquiry lookup returned from detail to an unfiltered list with page focus. Preserve search scope and restore meaningful focus in the later W3 enquiry workflow. [[Sessions/2026-12-13-web-redesign]]

14 December 2026 · W0 26-record page-two browser comparison confirmed both baseline and current enquiry lists return to page one and BODY focus after opening the second-page record and using Back. Preserve page and restore meaningful focus in W3; actual Appwrite pagination remains unverified. [[Sessions/2026-12-13-web-redesign]]

UI-M1 mobile priority: the user directed remaining mobile functionality first and native redesign next. Account saved-workspace removal now has explicit review and cancellation; synthetic confirmation/background tests pass. M1 remains in progress; device, accessibility and broader feature acceptance remain pending. [[Sessions/2026-12-15-mobile-priority]]

UI-M1 continuation: More's saved-data entry routes to Account for confirmation and the long menu is split into management/setup, reports and session. Native `6ea611a` local; typecheck, lint and 481 tests pass. Real Router/device and role acceptance remain pending. [[Sessions/2026-12-15-mobile-priority]]

UI-M1 Today: native `442fb2c` stages visible overdue work and direct native meeting/application entry, disabled on stale snapshots. Typecheck, lint and 481 existing tests pass; dedicated interaction and device acceptance remain pending. [[Sessions/2026-12-15-mobile-priority]]

UI-M1 Today action rows now guard disabled activation and include the subject in accessibility labels. Native `166da3f` local; focused test and full 482-test suite pass. Actual navigation, roles and device remain unverified. [[Sessions/2026-12-15-mobile-priority]]

UI-M1 Today: loaded overdue follow-ups are ordered oldest first and upcoming follow-ups use subject-labelled guarded actions. Native `8a1ba58` local; focused and 483 full tests pass. Scope remains the loaded page; device and Router acceptance are pending. [[Sessions/2026-12-15-mobile-priority]]

UI-M1 sign-in: API 36 emulator baseline exposed placeholder-only field labels; native `a95311a` adds persistent labels. Typecheck, lint and 483 tests pass; post-change emulator reload, keyboard and device accessibility remain pending. [[Sessions/2026-12-15-mobile-priority]]

UI-M1 Android baseline continuation: fresh Expo Go bundle visually confirmed persistent sign-in labels and synthetic username entry with keyboard at default emulator settings. Other widths, password keyboard, screen reader and roles remain pending. [[Sessions/2026-12-15-mobile-priority]]

UI-M1 Today: overdue shortcut clears earlier task classification and owner filters to match its unfiltered loaded-page summary. Native `0177987` local; typecheck, lint and 483 existing tests pass; direct shortcut interaction and device acceptance remain pending. [[Sessions/2026-12-15-mobile-priority]]

UI-M1 Today offline: native `223958f` opens selected saved meeting/deadline snapshots with sync time and return to saved agenda; selection is bound to the current session in memory. Typecheck, lint and 484 tests pass. Router, account-switch, expiry and device acceptance remain pending. [[Sessions/2026-12-15-mobile-priority]]

UI-M1 saved agenda: native `fa6428c` binds selection to session and exact unexpired snapshot and clears it with the snapshot. Focused synthetic and 485 full tests pass; actual Router/background/device acceptance remains pending. [[Sessions/2026-12-15-mobile-priority]]

UI-M1 offline Today: native `bafe40b` connects prepared non-delegated follow-up updates to the existing queue form, rechecking account, role and expiry. Focused synthetic tests and 486 native tests pass; actual Router/device and release remain pending. [[Sessions/2026-12-15-mobile-priority]]

UI-M1 Today: API 36 synthetic Expo Go preview verified native navigation to a follow-up, application and appointment; follow-up returned to Today. All fetch was intercepted. Offline, role, lifecycle and target acceptance remain pending. [[Sessions/2026-12-15-mobile-priority]]

UI-M1 offline: synthetic API 36 test opened a saved deadline and returned to agenda, and opened a prepared follow-up form without submission. Native `4730643` fixes its contextual Back label and overflowing agenda filters; post-fix device and actual sync remain pending. User directs next work toward unfinished connected mobile features rather than repeated polish. [[Sessions/2026-12-15-mobile-priority]]

UI-M1 saved agenda: native `5fc311c` adds offline snapshot search and chronological ordering, and distinguishes unknown deadline dates. Focused tests, typecheck, lint and 489 native tests pass; search covers only the saved snapshot and device acceptance remains pending. [[Sessions/2026-12-15-mobile-priority]]

UI-M1 saved agenda: native `18697b1` lets staff open any listed saved appointment/deadline, preserving local search when returning and binding the selection to the active unexpired session/snapshot. Focused and 490 full native tests pass; actual Router/lifecycle/device acceptance remains pending. [[Sessions/2026-12-15-mobile-priority]]

UI-M1 offline applications: native `389b3c8` adds read-only details from existing saved snapshots, retaining search/filter on return and binding selection to account and expiry. Focused component and 491 full tests pass; Router, lifecycle and device acceptance remain pending. [[Sessions/2026-12-15-mobile-priority]]

MOB-OFFLINE-AGENDA-LOCATION-01: source stages default-off, scoped meeting-location projection for opted-in native clients and encrypted offline display/search. Focused synthetic server, cache and component tests pass; target, actual device and coordinated release remain pending. [[Sessions/2026-12-15-offline-agenda-location]]

UI-M1-TODAY stages the approved combined chronological 24-hour timeline and actionable work rows. Native `bc16498` is local; typecheck, lint and 492 tests pass. Loaded data may be partial; actual device, role and accessibility acceptance remain pending. [[Sessions/2026-12-15-mobile-today-timeline]]

UI-M1-ACCOUNT stages M004 account hierarchy, including distinct saved workspace and pending work. Native `4895779` is local; typecheck, lint and 493 tests pass; device and accessibility acceptance remain pending. [[Sessions/2026-12-15-mobile-account]]

UI-M1-SHELL stages role-aware mobile tabs and restricted team navigation with current-capability fallback. Native `8cf5760` is local; typecheck, lint and 495 tests pass; real Router, target and device acceptance remain pending. [[Sessions/2026-12-15-mobile-shell]]

UI-M1-SHELL synthetic Android continuation: counsellor Today/More/Account and restricted-team chooser/application navigation were inspected with all fetch intercepted; actual capability revocation, lifecycle and device acceptance remain open. Today’s summary uses too much vertical space at the observed default size. [[Sessions/2026-12-15-mobile-shell]]

UI-M1-TODAY-COMPACT: native `a943204` compacts the overdue summary and retains meetings beyond the timeline preview; 497 tests and synthetic Android display/Review navigation pass. Real device, accessibility and target acceptance remain pending. [[Sessions/2026-12-15-mobile-today-compact]]

MOB-FINANCE-OFFLINE-EXPENSES stages an owner-only explicitly saved five-entry expense preview, with currency, expiration and removal. Native `942722a` local; synthetic storage and UI checks pass; physical device, storage failure and role-revocation acceptance remain pending. [[Sessions/2026-12-15-offline-finance-expenses]]

UI-M2-FINANCE-LEDGER stages the approved period, spend, budget and expense overview with per-expense action disclosure. Native `074246a` local; typecheck, lint, 500 tests and synthetic Android owner preview pass. Small-screen, accessibility, target currency rollout and device acceptance remain pending. [[Sessions/2026-12-15-mobile-finance-ledger]]
