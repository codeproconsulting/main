---
tags: [features, delivery, continuation]
---
# Feature ledger

**Resume [[Session Wall]].** Only the top-level `activeFeature` and `nextActions` in `session-state.json` select work. The latest user direction overrides a saved plan. Search by ID in [[History/Feature evidence through 2026-12-15]] for earlier test runs. Use [[History/Checkpoint reference]] for earlier risks and external observations. Read only what bears on the active task.

## Current scope

[[Delivery Review|Full product scope and release gaps]] · [[Changes/2026-12-21#Staff workflow checkpoint|D7 source and emulator verification]]. Keep the signed installer and later source evidence separate.

| ID | Work | Status and remaining evidence |
|---|---|---|
| MIG-ESPO-CATCHUP-01 | [[Sessions/2026-12-30-espo-catchup]] | Current and earlier responses passed web, Android, API and migration checks, including supervised recovery of a simulated interruption. The optional source reader reproduced the export in an offline API rehearsal. The Appwrite gateway, interrupted writer, final snapshot and live acceptance remain unresolved. |
| CRM-STUDIO-REVIEW-01 | [[Sessions/2026-12-30-studio-review]] | Local checks passed for M035 and W076–W080. Editorial queues, reviewed archive, comparison, restore and image review. Live indexes, signed pilot and public cutover are separate. |
| CRM-RESEND-REVIEW-01 | [[Sessions/2026-12-30-delivery-report]] | W075 and Staff delivery review passed locally. Read-only reference matching, filters, role limits and paging. No provider sends. Verify private indexes and signed pilot separately. |
| CRM-CEO-FUNDING-01 | [[Sessions/2026-12-30-ceo-dashboard]] | Verified locally. Team activity on both first tabs, PKR transfers, running balance and optional receipts. Target currency, private schema and signed rollout remain separate. |
| CRM-MARKETING-CPL-01 | [[Sessions/2026-12-29-marketing-cpl]] | Verified locally. Backdated bills, split spend, channel and destination reporting, weighted CPL and CSV. Target attribute and activation remain pending. |
| CRM-SETTINGS-REVIEW-01 | [[Sessions/2026-12-29-settings-review]] | Verified locally. W072–W074 and M031–M034, protected definitions and directory return. Interactive review covers all mobile screen families. W075 is a separate review. |
| CRM-COHORT-READINESS-01 | [[Sessions/2026-12-29-cohort-readiness]] | Local checks passed for W060–W062 and M027–M029. Current conversion, application cohorts, page-level readiness and versioned CSV. Signed pilot and target verification remain separate. |
| CRM-WORKLOAD-RETURN-01 | [[Sessions/2026-12-29-workload-return]] | Passed locally. Workload transfer and return, stable edit age and stage evidence. Server checks and a signed handset pilot remain separate. |
| CRM-OPERATIONAL-REPORTS-01 | [[Sessions/2026-12-29-operational-reports]] | Passed locally. Scoped UTC creation periods, contact evidence, intake, current loss reasons and compared CSV downloads. Live gates and signed pilot pending. |
| CRM-CONSULTATION-RETURN-01 | [[Sessions/2026-12-29-consultation-return]] | Local acceptance passed. Original credit, scoped summaries, CSV and dated session return on web and Staff. Verify target filters, enabled controls and the signed pilot separately. |
| CRM-APPLICATION-DEADLINES-01 | [[Sessions/2026-12-28-application-deadlines]] | Local acceptance passed for W047–W051 and M018. Includes tracking, case tasks and agenda refresh. Target queries, signed-device acceptance and release remain separate. |
| CRM-APPOINTMENT-AGENDA-01 | [[Sessions/2026-12-28-appointment-agenda]] | Local checks passed. Booking from a day, return, independent edits, saved meetings and refresh. Target date filters and signed acceptance pending. |
| CRM-OVERDUE-PREVIEW-01 | [[Sessions/2026-12-28-overdue-preview]] | Passed locally on web and Staff. Personal scope, selection and position, failure recovery and separate email controls. Signed-client and server checks remain external. |
| CRM-REMINDER-INBOX-01 | [[Sessions/2026-12-28-reminder-inbox]] | Passed locally on CRM and Staff. Bounded search, scoped acknowledgement, return, keyboard focus, retry and older-server compatibility verified. |
| CRM-FOLLOW-UP-RETURN-01 | [[Sessions/2026-12-28-follow-up-return]] | Passed locally on web and Staff. Filtered return, protected drafts, moved tasks and read-only recovery after a confirmed edit. See the session for target limits. |
| CRM-FOLLOW-UP-TOTALS-01 | [[Sessions/2026-12-26-follow-up-totals]] | Open, overdue and next 24 hours across pages. Management totals, scoped personal checks, limited scan indicator and aggregate preflight. Target and signed acceptance separate. |
| CRM-ENQUIRY-REMINDERS-01 | [[Sessions/2026-12-26-enquiry-reminders]] | Scoped due queues, reviewed manual date changes, activity and saved-copy protection. Separate server and signed-device pilot pending. |
| OPS-PUSH-DELIVERY-01 | [[Sessions/2026-12-23-push-deploy]] | Source and [[Changes/2026-12-26|hosted checks]] passed. [[Hermes Production Activation]] is ready. VPS setup and live acceptance remain separate. |
| CRM-ENQUIRY-REVIEW-01 | [[Sessions/2026-12-22-enquiry-review]] | Scoped contact checks, separate entry, intake, lost reply and pending review checked locally. [[Changes/2026-12-23|Legacy test restored]]. Target and signed device pilot remain open. |
| CRM-LEAD-VIEWS-02 | [[Sessions/2026-12-22-private-views]] | Scoped save, open, rename, conflict handling and removal checked locally on web and Staff. Optional name field and target pilot remain open. |
| CRM-LEAD-FOLLOW-UP-BATCH-01 | [[Sessions/2026-12-22-selected-follow-ups]] | Current-page scheduling, exclusions, reminders, protected submission and labelled tasks checked on Chrome and Android Expo Go. Target, worker and physical pilot pending. |
| CRM-LEAD-CONTINUITY-01 | [[Sessions/2026-12-22-lead-continuity]] | Web queue return, compact display, selected updates and Staff review checked with fictional data. Signed device and target acceptance remain open. |
| CRM-LEAD-SHEET-01 | [[Sessions/2026-12-21-lead-sheet]] | Web and Staff inspection, temporary picker copy, assignment, staged worker, reconciled replay and education suggestions verified locally. [Operator instructions](../docs/LEAD-SHEET.md). Live gates and signed phone acceptance remain open. |
| MIG-ESPO-SYNC-01 | [One-way Espo lead bridge](../docs/ESPO-ONGOING-SYNC.md) | Locally verified reader, create-only delta, interrupted-write evidence and aggregate web/Staff status. [[Changes/2026-12-21#Espo bridge checkpoint]]. Activation and historical recovery remain separate. |
| UI-MOBILE-DASHBOARD | [[Design/Mobile Dashboard Execution]] | D1–D6 source and signed build 7 have prior evidence. D7 follow-ups, restart, controls, interrupted case edits and upload permission checks passed locally in [[Changes/2026-12-21#Staff workflow checkpoint]]. Physical, scanner, iOS, accessibility and approved rollout still open. |
| UI-M2-FINANCE-DRAFTS | Owner expense entry and recovery | Incorporated in native `3bdbe7f`. The ref lint finding is resolved. Failure, retry and local cleanup are covered in source checks. Real storage and signed device acceptance remain open. |
| FIN-PKR-01 | PKR reporting | Web and mobile contracts staged. Confirm runtime, budgets, historical currency, old clients and recovery before adoption. Never relabel GBP. See `deploy/FINANCE-PKR.md`. |
| UI-W0/W1 | [[Web UI Redesign]] | Shared navigation alignment, compact widths, Escape focus and sample expanded lead forms passed in local Chrome. Remaining zoom, error, signed-in return and target acceptance are open. |
| CASE-DOC-EMAIL-01 | Application checklist request email | Web, CRM, native and Resend worker source verified with synthetic data. Default off. See [[Sessions/2026-12-15-mobile-implementation#Customer document requests]] and [[06 Deployment]]. Target acceptance pending. |
| FIN-PAYMENT-REFERENCES-01 | Supervised disposition | Owner review stays separate from disposition. Preserve unresolved markers and locks. See the payment record in `session-state.json`. |
| Mobile source foundations | [[Sessions/2026-12-15-mobile-baseline]] | Evidence up to `074246a`. For the integrated Finance work, check [[Sessions/2026-12-15-mobile-implementation]]. |
| Production gates | [[06 Deployment]] and [[07 Data and Permissions]] | Ghost remains active. No import, writer or lock recovery, distribution or service change follows from a design checkpoint. |

## How to find a feature

Search by feature ID in the linked evidence. Check the latest dated result against the current source before restoring any blocked work. Keep only live dependencies or recent decisions in this opening section. Record long test histories under the dated session. The original CRM scope lives in `docs/CRM-CMS-APPWRITE-IMPLEMENTATION-PLAN.md`.

## Earlier feature index

This compact index records the earlier baseline. Later entries in the evidence file cover additional features and may supersede these results. No entry below assigns work.

| ID | Feature | Baseline | Boundaries recorded at that checkpoint |
|---|---|---|---|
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
| FIN-01 | Owner office expense register | Implemented on web and native mobile; Appwrite schema and synthetic storage verified | Browser/device acceptance and VPS rollout pending. The earlier release used GBP, with a monthly cap of 1,000. Void corrections and optional payee/payment/reference and monthly search filters and copy-as-new entry implemented; one scanned receipt per expense implemented; production scanner and device checks pending |
| MOB-05 | Native per-lead consultations | Implemented and verified locally | Scoped history, paging and retry-safe completed-session recording share the web service. API tests, component browser check and mobile checks pass; server/OTA/device acceptance pending |
| MOB-06 | Native consultation reports | Implemented and verified locally | Counselor/destination/date filters, 25-row pagination and enquiry drill-down reuse web reports. Synthetic API, component browser and mobile checks passed; VPS/OTA/device acceptance pending |
| MOB-07 | Native follow-up lifecycle | Implemented and verified locally | Current detail, outcome, Complete/Cancel/Reschedule and stale/uncertain reload share web service. API and workspace component checks plus mobile checks passed; VPS/OTA/device acceptance pending |
| MOB-08 | Shared retry-safe follow-up creation | Implemented and verified locally | Stable task/audit IDs, retained web drafts and native lead form. Service/API, built web, native component and full checks passed; VPS/OTA/device acceptance pending |
| FIN-02 | Monthly office budgets | Implemented on web and native mobile; schema and synthetic storage verified | GBP budget versus active spend, versioned owner saves and yearly aggregate review/CSV. Deployment explicitly deferred by user on 21 November. Last probe: base edge passes; monthly/yearly Finance API routes return 404. VPS and device acceptance pending |
| EXT-01 | Calendar sync, payments, client portal | Planned | Separate requirements and provider setup after core acceptance |

## Completion rule

A feature closes only after its explicit acceptance checks pass, failures and permission boundaries are tested, deployment/configuration dependencies are documented, and the session wall records the evidence. Deployment is tracked separately. A blocked feature keeps its remaining work and can be deferred explicitly; it must not be silently marked complete.

See [[Sessions/2026-10-29-02]], [[03 Implementation Status]], and the full plan at `docs/CRM-CMS-APPWRITE-IMPLEMENTATION-PLAN.md`.
