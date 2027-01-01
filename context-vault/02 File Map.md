---
tags: [files, implementation]
updated: 2027-01-01
---
# File map

## 1 January 2027 · [[Changes/2027-01-01|Espo release and batch controls]]

- [Read-only verifier](../docs/HERMES-ESPO-REMEASURE.md), [VPS sequence](../docs/ESPO-VPS-HANDOFF.md) and `tests/espo-candidate.test.mjs` cover the signed inputs and copyable command.
- `scripts/espo-catchup.mjs`, `espo-refresh.mjs`, `espo-catchup-recovery.mjs` and `espo-sync.mjs` cover reviewed batches, receipts and the private aggregate. `tests/espo-catchup.test.mjs` exercises clean pauses, interruptions, corrections and ordered replay.
- `app/admin/espo-status.server.ts`, `espo-status.tsx`, `admin.css`, `csv-review.tsx` and `mobile-api.ts` serve and present aggregate checks. `deploy/delivery/host.mjs` validates the optional location.
- Staff `src/CsvReview.tsx`, `src/mobile-api.ts` and `src/ui/EspoStatus.tsx` implement the optional view. See [Staff review](../../Proconsulting-App/docs/STAFF-WORKFLOW-REVIEW.md#espo-migration-progress), `tests/mobile-api.test.mjs`, `tests/helpers/paired-preview.mjs`, `scripts/check-paired-preview.mjs` and `scripts/check-staff-layout.mjs`.

- `tests/helpers/service-reporter.mjs` and `tests/service-reporter.test.mjs` keep hosted service failures traceable by test file and numeric line. The `package.json` test command preserves the existing test selection and serial execution.

## 30 December · [[Sessions/2026-12-30-espo-catchup]]

- `scripts/prepare-espo-candidate.mjs` checks four inputs. The `286c3663` candidate accepts an exact private export and measures compiled output. `tests/espo-candidate.test.mjs` covers patch scope, unknown input, drift, symlinks and artifact completeness.
- `deploy/patches/espo-reader-286c3663.patch` contains the 26-path change. The adjacent `.sha256` and detached signature bind the patch, delivery boundary and three scripts. The inventory includes only explicitly named release patches and this verification pair.
- `scripts/stage-espo-reader.sh` builds without production settings. `scripts/check-espo-reader.mjs` runs the compiled web and Staff API smoke check. [Release table](../docs/ESPO-VPS-HANDOFF.md) · [Hermes](../docs/HERMES-ESPO-RELEASE-PROMPT.md) · [[Hermes CRM verification 2026-12-31]].
- `app/admin/response-coverage.server.ts`, `lead-page.server.ts`, `lead-batch.tsx`, `lead-continuity.tsx`, `leads.tsx` and `mobile-api.ts` handle scoped counts and return navigation. `scripts/open-paired-preview.mjs --response-pages` creates a fictional queue. Staff uses `src/lead-triage.ts`, `src/NativeWorkspace.tsx`, `src/ui/WorkLists.tsx` and `src/offline-cache.ts`.
- `scripts/espo-source.mjs` shares bounded GET pagination. `scripts/espo-snapshot.mjs` implements `npm run espo:snapshot`. `tests/espo-snapshot.test.mjs` covers changing pages, masked fields and the handoff to offline comparison.
- `scripts/espo-catchup.mjs` handles private inputs, audit checks, command modes and aggregate results. `scripts/espo-refresh.mjs` plans, reviews, applies and verifies. `scripts/espo-catchup-recovery.mjs` inspects interrupted catch-ups, verifies state under supervision and reads completed decisions. It never mutates a lead. Journal validation, locks, lead checks, API comparison and target requests remain in the existing Espo scripts.
- `app/admin/enquiry-profile.ts`, `lead.tsx`, `admin.css` and `mobile-api.ts` share the current and earlier response workflow. Staff uses `src/LeadFollowUps.tsx`, `src/lead-follow-ups.ts`, `src/ContactProfile.tsx` and `src/mobile-api.ts`.
- See `tests/espo-catchup.test.mjs`, `tests/espo-http-integration.test.mjs`, paired synthetic records, lead continuity and Staff workflow tests. Use the [Espo runbook](../docs/ESPO-CATCHUP.md) and [release handoff](../docs/ESPO-VPS-HANDOFF.md). The combined 16-file patch under `deploy/patches` includes the original six-file change. Both sit outside the allowlisted inventory.

[[Sessions/2026-12-30-studio-review]] · `app/admin/editorial-desk.server.ts` and `publishing-desk.tsx` own the editorial overview. `blogs.tsx`, `blog-edit.tsx`, `publication.ts` and `rich-editor.tsx` carry queue context and draft decisions. `article-review.server.ts`, `history.tsx`, `content.server.ts` and `mobile-content.server.ts` handle review and restore. `media.tsx`, `media-download.ts` and `article-media-picker.tsx` handle previews. Check with `scripts/check-studio-review.mjs` and [the Studio pilot](../deploy/STUDIO-REVIEW.md).

## 30 December · W075 and Staff

[[Sessions/2026-12-30-delivery-report]] connects `app/admin/email-delivery.tsx`, `email-delivery.server.ts`, `email-report.ts`, `mobile-api.ts` and the scoped rules in `admin.css`. Staff uses the matching contract, `src/app/email-delivery.tsx`, `src/EmailDelivery.tsx`, `ui/MoreTools.tsx`, `NativeWorkspace.tsx` and `mobile-api.ts`. Browser review lives in `scripts/check-settings-review.mjs`. The paired and role checks live in `scripts/check-paired-preview.mjs`, `check-staff-session.mjs` and `check-crm-edge.mjs`.

## 30 December · Dashboard, campaign spend and settings

| Area | CRM paths | Staff paths under the sibling app’s `src/` |
| --- | --- | --- |
| First tab | `app/admin/overview.tsx`, `executive.tsx`, `executive.server.ts`, `ceo.ts` | `NativeWorkspace.tsx`, `ExecutiveHome.tsx`, `ceo.ts` |
| Transfers and expenses | `app/admin/office-ledger.server.ts`, `office-funds.tsx`, `finance.server.ts`, `finance.tsx`, `finance-year.tsx`, `expense-receipt.tsx` | `OfficeFunds.tsx`, `Finance.tsx`, `SavedFinanceDraft.tsx`, `ExpenseReceipt.tsx` |
| Campaigns | `app/admin/marketing.ts`, `marketing.server.ts`, `marketing-spend.tsx`, `marketing-export.ts` | `MarketingSpend.tsx`, `marketing.ts` |
| Wire contract | `app/routes.ts`, `app/admin/mobile-api.ts`, `scripts/check-paired-preview.mjs` | `mobile-api.ts`, `../scripts/paired-preview.mjs` |
| Definitions | `app/admin/settings-review.tsx`, template and custom-field settings pages | `ui/Settings.tsx`, checklist, message, field and partner settings |

See [[Sessions/2026-12-30-ceo-dashboard]] for the feature checks. `scripts/funding-schema.mjs` and `scripts/marketing-schema.mjs` are scoped operator tools. [PKR rollout](../deploy/FINANCE-PKR.md) records their limits.

29 December · [[Sessions/2026-12-29-cohort-readiness]] maps `app/admin/cohort-display.tsx`, `report-period.server.ts`, the report services, `case-navigation.ts`, `scripts/check-cohort-readiness.mjs` and Staff `CohortReport.tsx`, `cohort-coverage.ts`, `DocumentReadiness.tsx` and `ui/useReportShare.ts`.

29 December · [[Sessions/2026-12-29-workload-return]] covers `app/admin/enquiry-report-navigation.ts`, `enquiry-report-results.tsx`, workload summary and detail, `aged-enquiries.tsx`, the stage-age service and screen, `reports.server.ts`, `lead.tsx` and `mobile-api.ts`. Run `scripts/check-workload-return.mjs` after building. Staff uses `src/ui/EnquiryReview.tsx`, `NativeWorkspace.tsx` and three native reports.

29 December · [[Sessions/2026-12-29-operational-reports|Operational reports]] · `app/admin/report-period.server.ts` owns date parsing, coverage and version comparison. `reports.server.ts` applies them to scoped scans. `report-display.tsx` renders the web counts. `scripts/check-operational-reports.mjs` exercises the real routes. Staff uses `src/report-coverage.ts` and `src/ui/ReportBreakdown.tsx`.

29 December · [[Sessions/2026-12-29-consultation-return]]. `app/admin/consultation-navigation.ts` builds local report and enquiry links. `consultation-results.tsx` renders both reports. `consultation-export.ts` and `my-consultation-export.ts` serve authenticated downloads through `app/routes.ts`. `consultations.server.ts`, `consultations.tsx`, `lead.tsx` and `mobile-api.ts` handle the scoped selection. `scripts/check-consultations.mjs` exercises the real browser routes using the fictional records in `tests/helpers/paired-preview.mjs`. Staff uses `src/ConsultationWorkspace.tsx` and the existing `NativeWorkspace` and `Consultations` screens.

## Application deadlines and case return · 29 December

| Area | Implementation |
|---|---|
| Queue and routing | `app/admin/case-list.server.ts`, `case-list.tsx`, `case-navigation.ts`, `work.tsx`, `operations.server.ts` and `admin.css` |
| Shared private enquiry picker | `work-access.server.ts` and `work-enquiry.tsx` serve application and appointment forms. The earlier appointment-only picker moved here. |
| Related tools | `application-checklist.tsx`, `case-tracking.server.ts`, `case-tracking.tsx`, `case-followups.server.ts`, `case-followups.tsx`, `task-detail.tsx`, `task-draft.tsx`, `lead.tsx` and `partners.tsx` |
| Staff API and client | `app/admin/mobile-api.ts` plus Staff `src/Applications.tsx`, `ApplicationCreate.tsx`, `NativeWorkspace.tsx`, `CaseReminders.tsx`, `CaseTracking.tsx`, `CaseFollowUps.tsx`, `ApplicationChecklistTemplates.tsx`, `DocumentChecklistFollowUp.tsx`, `mobile-api.ts`, agenda, refresh and cache modules |
| Rehearsal | `scripts/check-cases.mjs`, `scripts/open-paired-preview.mjs`, `tests/helpers/paired-preview.mjs`, `tests/mobile-api.test.mjs`, `tests/work-navigation.test.mjs` and the Staff queue, task, tracking and agenda suites |

[[Sessions/2026-12-28-application-deadlines]] · [Preview procedure](../docs/PAIRED-PREVIEW.md#case-queue-and-checklist)

## Appointment agenda · 28 December

- `app/admin/appointment-list.server.ts`, `appointment-list.tsx`, `appointment-week.tsx`, `work.tsx`, `work-navigation.ts` and `lead.tsx` handle date windows and return.
- `appointment-enquiry.tsx`, `appointment-editor.tsx`, `appointment-attendees-form.tsx`, `task-draft.tsx`, `appointment-booking.server.ts`, `operations.server.ts` and `mobile-api.ts` separate private selection and edits.
- `scripts/check-appointments.mjs` exercises the local calendar and scopes. Staff `AppointmentBooking.tsx`, `Appointments.tsx`, `AppointmentWeek.tsx`, `SavedAgenda.tsx` and `schedule-refresh.ts` cover the phone. See [[Sessions/2026-12-28-appointment-agenda]].

## W043 and M015 · 28 December

- [[Sessions/2026-12-28-overdue-preview]] covers `app/admin/overdue-digest.server.ts`, `overdue-digest.tsx`, `case-tracking.tsx`, `notifications.tsx`, `work-navigation.ts` and digest rows in `admin.css`.
- `tests/manual-leads.test.mjs`, `tests/work-navigation.test.mjs`, `scripts/check-reminder-inbox.mjs`, `scripts/open-paired-preview.mjs` and `tests/helpers/paired-preview.mjs` cover scope, source and return behaviour.
- The Staff repository keeps `src/OverdueDigestPreview.tsx`, `src/DigestEmailPreference.tsx`, `src/Reminders.tsx`, `src/NativeWorkspace.tsx` and `src/mobile-api.ts` with three focused tests. See its workflow review and [[06 Deployment]].

## Reminder inbox · 28 December

- `app/admin/notifications.server.ts` owns page validation, scoped scans, access checks and a single read acknowledgement. `app/admin/mobile-api.ts` has separate personal and team review routes.
- `app/admin/notifications.tsx` and `admin.css` render current reminders, search, read confirmation and focus. `lead.tsx` and `case-tracking.tsx` preserve the validated inbox return. The lead form is read-only during a pending update.
- Staff uses `src/Reminders.tsx`, `src/mobile-api.ts`, `src/TeamReviewReminders.tsx` and `src/NativeWorkspace.tsx`. See the [review exercise](../../Proconsulting-App/docs/STAFF-WORKFLOW-REVIEW.md#reminder-inbox--28-december).
- `scripts/check-reminder-inbox.mjs`, `tests/helpers/paired-preview.mjs`, `tests/reminder-workflow.test.mjs`, `tests/work-navigation.test.mjs`, `tests/mobile-api.test.mjs` and the Staff reminder tests cover scoped reads, paging and recovery.

## Follow-up continuity · 28 December

- `app/admin/task-return.server.ts` validates scopes. `task-place.tsx`, `layout.tsx`, `tasks.tsx`, `task-detail.tsx` and `lead.tsx` reconstruct the path, position and fallback. `task-draft.tsx`, `task-action-form.tsx` and `team-lead-followups.tsx` coordinate unsaved work.
- `app/admin/task-delegation.server.ts` and `mobile-api.ts` distinguish an independent enquiry visit from a limited task grant. Staff uses `src/task-queue.ts`, `NativeWorkspace.tsx`, `FollowUpEditor.tsx`, `ui/WorkLists.tsx` and `mobile-api.ts`.
- [Paired exercise](../docs/PAIRED-PREVIEW.md#check-follow-up-navigation-and-recovery) · `tests/task-return.test.mjs` · `scripts/check-task-return.mjs` · [[Sessions/2026-12-28-follow-up-return]].

## Follow-up counts · 26 December

- `app/admin/task-due-filter.ts` validates the cutoff and selection. `scripts/check-lead-continuity.mjs` covers browser navigation and refresh. `scripts/check-paired-preview.mjs` compares totals with the Staff queues and checks denied requests. `tests/overview-redesign.test.mjs` covers a visible page with no matching rows.

- `app/admin/task-totals.server.ts` and `taskQueueFilters` in `crm.server.ts` share queue predicates. `app/admin/{overview,tasks}.tsx`, `admin.css` and `mobile-api.ts` expose the controls and server capability.
- `scripts/follow-up-preflight.mjs` runs aggregate checks. `tests/follow-up-preflight.test.mjs` verifies the isolated CLI. `tests/task-totals.test.mjs` covers scope, delegation, cutoff and paging.
- Staff `src/{DateWindows,FollowUpTotals,TodayAgenda,NativeWorkspace,EnquiryReminders}.tsx` and `src/mobile-api.ts` support navigation and counts. `tests/follow-up-totals.test.mjs` exercises coverage and late results. See [[Sessions/2026-12-26-follow-up-totals]].

## [[Sessions/2026-12-26-enquiry-reminders|Enquiry reminders]] · 26 December

- `app/admin/enquiry-reminder.ts` defines windows, stages, dates, return paths and the projected activity change. `enquiry-reminders.server.ts` checks access, counts and saved versions. `enquiry-reminders.tsx` owns the list, review and recovery.
- `app/routes.ts`, `app/admin/{layout,overview,tasks,lead,activity-history}.tsx` and `admin.css` connect web entry, return and date history. `crm.server.ts` protects the existing lead update. `mobile-api.ts` exposes the matching Staff paths.
- In the Staff repository, `src/EnquiryReminders.tsx` and `src/enquiry-reminders.ts` connect to `NativeWorkspace`, Today, Follow-ups, history and saved detail. Both repositories include `tests/enquiry-reminders.test.mjs`. The web preview scripts check interactions, layout and paired client behaviour.

## CRM browser checks · 26 December

- [Shell](../app/admin/layout.tsx) and [lead results](../app/admin/leads.tsx) expose initial client readiness and the router busy state.
- [Lead continuity](../scripts/check-lead-continuity.mjs) checks page return, selection, saved filters and manual entry. [Staff layout](../scripts/check-staff-layout.mjs) measures the hydrated pages for each role.
- [Shared browser helper](../tests/helpers/browser-check.mjs) waits for the client and formats GitHub failure annotations. [Annotation tests](../tests/browser-check.test.mjs), [shell tests](../tests/workspace-shell-redesign.test.mjs) and [filter tests](../tests/lead-filters-web.test.mjs) cover failure handling and readiness. [[Changes/2026-12-26|Verification and outstanding release checks]].

## Push delivery

[[Sessions/2026-12-23-push-deploy]] · [Workflow](../.github/workflows/delivery.yml) runs service tests, a review-branch identity check and an Ubuntu install rehearsal. [Controller](../deploy/delivery/controller.mjs) exposes the operator commands. `engine.mjs` owns state and recovery. `identity.mjs`, `http.mjs` and `trigger.mjs` handle authenticated receipts. `host.mjs`, `build.mjs`, `runtime.mjs`, `health.mjs` and [server startup](../scripts/start.mjs) control packaging and health checks. `deploy/delivery/test/` contains local and hosted checks. `identity-hosted.mjs` verifies the signed POST and GET on loopback. `ubuntu.sh` checks file permissions and routing on a disposable host. The two branches use their own `app/root.tsx` to exclude marketing scripts from private routes.

[Bootstrap](../deploy/delivery/bootstrap.sh), the fixed switch and operator helpers, Nginx snippets and service units are operator-installed. [Website adoption](../deploy/delivery/adopt-website.sh) requires an exclusive drain and a verified backup. The protected public owner route, storage and its HTTP tests live on the public release branch. The dashboard keeps its distinct authenticated routes. Use the [runbook](../deploy/DELIVERY.md) and [Hermes prompt](../deploy/HERMES-CICD.md).

## Enquiry intake and contact review

[[Sessions/2026-12-22-enquiry-review]] · `app/admin/manual-entry.tsx` and `manual-enquiry.ts` handle browser entry. `manual-enquiry.server.ts`, `manual-review.server.ts` and `manual-leads.server.ts` serve web and `mobile-api.ts`. Staff uses `ManualLeadCreate.tsx`, `ui/EnquiryMatches.tsx`, `PendingManualEnquiries.tsx` and `sync-queued-manual-enquiries.ts`. See [operator steps](../docs/LEAD-WORKSPACE.md).

Use `tests/manual-leads.test.mjs` for access changes and recovery, `scripts/check-lead-continuity.mjs` for a lost reply, `scripts/check-paired-preview.mjs` for cross-client results and `scripts/check-staff-layout.mjs` for control measurements. [[Changes/2026-12-23|Coverage review]] records the restored legacy client test alongside reviewed creation.

## Private views · 22 December

- `app/admin/lead-views.server.ts`, `lead-views.tsx` and `leads.tsx` handle validation, view management and loading. `mobile-api.ts` serves Staff. `scripts/appwrite-schema.mjs` declares the optional label.
- Staff `src/SavedLeadViews.tsx`, `saved-view-filters.ts`, `NativeWorkspace.tsx` and `ui/WorkLists.tsx` handle criteria, management and applying results. `tests/private-lead-views.test.mjs` covers the interaction. See [[Sessions/2026-12-22-private-views]].

## Selected follow-ups

- Web entry and review live in `app/admin/leads.tsx`, `lead-batch.tsx` and `lead-schedule.tsx`. Task navigation uses `lead.tsx`, `tasks.tsx` and `layout.tsx`.
- `app/admin/lead-page.server.ts`, `bulk-follow-ups.server.ts` and `crm.server.ts` guard writes. `lead-task-dates.server.ts` and `task-enquiries.server.ts` project dates and names. `mobile-api.ts` advertises the Staff capability.
- Staff uses `src/BulkLeadUpdates.tsx`, `SelectedFollowUps.tsx`, `lead-batch.ts` and `NativeWorkspace.tsx`. Online labels continue through Today, Tasks, editor and history.
- [Enquiry guide](../docs/LEAD-WORKSPACE.md) · [[Sessions/2026-12-22-selected-follow-ups]] · `scripts/check-lead-continuity.mjs`, `scripts/check-paired-preview.mjs` and `tests/manual-leads.test.mjs`.

## Enquiry workflow · 22 December

- `app/admin/lead-continuity.tsx`, `layout.tsx`, `lead.tsx`, `leads.tsx` and `admin.css` own private search return, focus, compact rows and error handling.
- `app/admin/lead-page.server.ts`, `lead-batch.tsx`, `bulk-leads.server.ts`, `crm.server.ts` and `mobile-api.ts` share selection and write checks.
- Staff `src/NativeWorkspace.tsx`, `src/ui/WorkLists.tsx`, `src/lead-batch.ts`, `src/BulkLeadUpdates.tsx` and `src/mobile-api.ts` retain place and review outcomes.
- `scripts/check-lead-continuity.mjs`, `scripts/check-paired-preview.mjs` and [the pilot guide](../docs/LEAD-WORKSPACE.md) cover synthetic rehearsals.

## Direct lead sheet · 21 December

`scripts/lead-sheet.mjs` owns the preset and checks. `espo-lead-review.mjs`, `espo-lead-plan.mjs`, `espo-lead-import.mjs` and `csv-import-jobs.mjs` preserve the source and handle retries. See `app/admin/csv-review.server.ts`, `csv-review.tsx`, `lead-sheet.tsx`, `enquiry-profile.ts`, `education-profile.server.ts`, `mobile-api.ts` and [operator instructions](../docs/LEAD-SHEET.md). The Staff checkout adds `src/ui/LeadSheet.tsx` and `src/picker-copy.ts`. See [[Sessions/2026-12-21-lead-sheet]].

## Espo arrival bridge · 21 December

`scripts/espo-source.mjs` handles paged API reads and the field contract. `scripts/espo-delta.mjs` reconciles both snapshots. `scripts/espo-sync.mjs` owns private state and apply. `app/admin/espo-status.server.ts`, `espo-status.tsx`, `csv-review.tsx`, `mobile-api.ts` and Staff `src/ui/EspoStatus.tsx` handle access and display. Synthetic coverage is in `tests/espo-source.test.mjs`, `espo-sync.test.mjs`, `espo-http-integration.test.mjs`, `mobile-api.test.mjs` and the paired preview.

## Staff follow-ups and restart · 21 December

- `app/admin/enquiry-profile.ts` extracts numbered Espo entries. `app/admin/mobile-api.ts` exposes them with a separate form for follow-up notes. `app/admin/crm.server.ts` records the note type and returns it in activity.
- `tests/espo-profile.test.mjs`, `tests/mobile-api.test.mjs`, `tests/office-follow-ups.test.mjs` and `scripts/check-paired-preview.mjs` cover field projection, stale duplicates, retry, time boundaries and shared activity. `tests/helpers/paired-preview.mjs` can simulate one lost case reply or a denied checklist read.
- `app/admin/layout.tsx` and `admin.css` own the shell. `domain.ts` normalises stage choices and `office-date.ts` handles wall clocks. `scripts/check-staff-layout.mjs` measures six roles in the isolated Chrome preview. See [paired checks](../docs/PAIRED-PREVIEW.md).
- In `../Proconsulting-App/src/`, `NativeWorkspace.tsx` connects `LeadFollowUps.tsx`, `lead-follow-ups.ts`, `FollowUpCreate.tsx` and `FollowUpEditor.tsx`. `OfficeDateTime.tsx`, `office-time-input.ts` and `ui/ChoiceSheet.tsx` provide calendar and clock selection. `offline-cache.ts` and `workspace-access.ts` separate restart access from workspace storage. The sibling files are outside [[Source Inventory]]. See [[Changes/2026-12-21]].

## Staff installation and sign-in · 17 December

- `app/admin/login.tsx`, `admin.css`, `study-abroad.png`, `auth.server.ts` and `layout.tsx` supply the web entry, fixed installer return and staff link. `app/routes.ts` connects the web routes.
- `app/admin/staff-app.tsx`, `staff-download.ts`, `staff-release.server.ts`, `staff-android-approved.json` and `mobile-api.ts` control the authenticated installer, byte verification and mobile offer.
- `scripts/stage-staff-installer.mjs`, `check-staff-schema.mjs`, `check-staff-session.mjs`, `check-crm-edge.mjs` and `check-paired-preview.mjs` support the [Staff release procedure](../deploy/STAFF-ANDROID.md). See `tests/staff-release.test.mjs`, `login-redesign.test.mjs`, `workspace-shell-redesign.test.mjs` and `crm-edge.test.mjs`.
- The sibling `../Proconsulting-App` checkout ([[09 Git and Background Work#Staff source|Staff repository]]) owns `src/ui/StaffSignIn.tsx`, `assets/dashboard/study-abroad.png`, `src/mobile-api.ts`, `scripts/android-runtime.json`, `scripts/check-android-update.mjs` and `scripts/verify-android.mjs`. [Mobile installation notes](../../Proconsulting-App/docs/MOBILE-1.0.5.md). [[Source Inventory]] covers the CRM checkout only.

| Area | Repository files | Responsibility |
| --- | --- | --- |
| Routing and document | `app/routes.ts`, `app/root.tsx` | Admin routes, process surface guard, tracking boundary |
| Staff access | `app/admin/auth.server.ts` | Appwrite sessions, cookie, origin check, active staff authorization |
| Domain policy | `app/admin/domain.ts` | Roles, CRM/content capabilities, stages, data types |
| Appwrite transport | `app/lib/appwrite.server.ts` | Server-only authenticated REST calls and document helpers |
| Intake | `app/lib/intake.server.ts`, `app/routes/api.leads.ts` | Validate and persist public enquiries |
| Client intake helper | `app/lib/submit-lead.ts` | Same-origin requests and verified success handling |
| Rate limiting | `app/lib/rate-limit.server.ts` | Process-local login and intake limits |
| CRM operations | `app/admin/crm.server.ts` | Lead access, assignment, status, notes, tasks, audit intents |
| CMS operations | `app/admin/content.server.ts` | Sanitized HTML editing and publishing policy |
| Dashboard UI | `app/admin/layout.tsx`, `overview.tsx`, `leads.tsx`, `lead.tsx`, `tasks.tsx` | Staff workspace and daily operations |
| CMS UI | `app/admin/blogs.tsx`, `blog-edit.tsx` | Content library and initial HTML editor |
| Dashboard presentation | `app/admin/admin.css`, `ui.tsx` | Responsive styling and shared UI |
| Setup UI | `app/admin/login.tsx`, `logout.tsx`, `settings.tsx` | Sign-in, sign-out, configuration status |
| Legacy admin | `app/education/routes/admin.tsx` | Redirect and disable the old unprotected mutation handler |
| Website forms | `app/routes/contact.tsx`, education contact/blog detail, immigration contact | Route enquiries into common intake |
| Existing public content | Three `ghost-api.ts` adapters and blog route modules | Remain Ghost-backed until migration acceptance |
| Infrastructure schema | `scripts/appwrite-schema.mjs`, `setup-appwrite.mjs` | Additive private collection setup |
| Provisioning | `scripts/provision-staff.mjs`, `provision-owner.mjs` | Operator-controlled staff profiles and first owner |
| Integration verification | `scripts/verify-appwrite.mjs`, `tests/workspace.test.mjs` | Private schema readiness, disposable live verification, and access/workflow tests |
| CLI transport | `scripts/appwrite-client.mjs` | Environment loading and safe Appwrite error reporting |
| Process runtime | `scripts/start.mjs`, `deploy/ecosystem.config.cjs` | Runtime environment and two loopback Node processes |
| Proxy | `deploy/nginx/crm.proconsulting.uk.conf`, `deploy/nginx/snippets/proconsulting-crm-proxy.conf` | Additive CRM vhost and trusted forwarding |
| Runbook | `deploy/CRM-DEPLOYMENT.md`, `deploy/env.example` | VPS steps, non-secret config template, boundaries |
| Approved specification | `docs/CRM-CMS-APPWRITE-IMPLEMENTATION-PLAN.md` | Full CRM/CMS scope and delivery gates |
| Documentation maintenance | `scripts/sync-context-vault.mjs`, `AGENTS.md` | Inventory drift and completion-time note updates |

[[Source Inventory]] contains generated hashes and paths. [[File Updates]] records inventory changes. This human-authored map explains purpose rather than duplicating source code.

## Continuation and staged modules

- `scripts/session-wall.mjs`, `context-vault/session-state.json`, and `Session Wall.md`: one active feature, acceptance evidence, current-source verification and exact handoff.
- `tests/session-wall.test.mjs`: checkpoint rendering and refusal of unsupported completion.
- `app/lib/public-content.server.ts`, `content-client.ts`, and `app/routes/api.content.ts`: shared public content delivery with explicit provider choice.
- `scripts/import-ghost.mjs`, `validate-ghost-import.mjs`: private allowlisted import and read-only reconciliation; reports stay ignored.
- `scripts/worker.mjs`: staged in-app reminders and scheduled publishing; disabled by default.
- `app/admin/operations.server.ts`, `work.tsx`: staged cases and appointments.
- `documents.tsx`, `document-domain.ts`, `documents.server.ts`, `document-scan.server.ts`, `document-download.ts` and `storage.server.ts`: private document checklist, workflow, scanner, storage and attachment routes. See `docs/PRIVATE-DOCUMENTS.md` and `tests/manual/DOC-01-browser.md`.
- `media.tsx`, `media-download.ts`, `app/routes/media.ts`: staged editorial media and explicit public visibility.
- `rich-editor.tsx`, `preview.ts`, `history.tsx`: staged visual authoring, sanitized preview and revisions.
- `team.tsx`, `reports.tsx`, `reports.server.ts`, `export.ts`: staged staff controls, counts, and CSV.

Use [[Feature Ledger]] for actual acceptance state; this file map describes code location, not completion.

## CMS-03 verification additions

- `scripts/publish-scheduled.mjs`: isolated/testable due-publication engine with post locks, deterministic snapshots, and durable audit intents.
- `scripts/publishing-worker.mjs`: independent opt-in publishing runner; does not send reminders/messages.
- `tests/cms-workflow.test.mjs` and `tests/scheduled-publishing.test.mjs`: focused role/revision/publication failure tests.
- `tests/helpers/cms-preview.mjs`: disposable in-memory CMS browser fixture.
- `tests/manual/CMS-03-browser.md`: actual browser acceptance steps and observed regressions.
- `docs/SCHEDULED-PUBLISHING.md`: activation and fail-closed recovery runbook.

## MEDIA-01 and first-day deployment additions

- `app/admin/media.server.ts`: editorial policy, private uploads, visibility locking/audits, public image responses and bounded multipart parsing.
- `scripts/setup-storage.mjs`: scoped bucket verification; does not silently replace mismatched security settings.
- `scripts/verify-media-storage.mjs`: opt-in synthetic real storage/metadata exercise and cleanup.
- `tests/media.test.mjs`, `tests/fixtures/synthetic-media.png`, `tests/manual/MEDIA-01-browser.md`: boundary/failure checks and actual browser evidence.
- `docs/EDITORIAL-MEDIA.md`: visibility and interrupted-upload recovery limits.
- `deploy/nginx/crm.proconsulting.uk.bootstrap.conf`: ACME-only HTTP; final `.conf` serves HTTPS after certificate issuance.
- `deploy/CRM-DEPLOYMENT.md`: complete first-day CRM-only installation, DNS/TLS, process persistence, acceptance and rollback.

## REMIND-01 additions

- `app/admin/reminder-policy.ts`: shared due-task/current-notice rules without I/O.
- `scripts/remind-tasks.mjs`: injected due-task engine, deterministic IDs, cycle/lead locks, health and failure isolation.
- `scripts/reminder-runner.mjs`, `scripts/worker.mjs`: abort-aware loop and due-task-only CLI; publishing remains separate.
- `app/admin/notifications.server.ts`, `notifications.tsx`: recipient/current-source inbox, cursor paging, Mark read and manager-visible health.
- `app/admin/crm.server.ts`, `tasks.tsx`: versioned Complete/Cancel/Reschedule and locked task creation.
- `scripts/verify-reminders.mjs`: opt-in disposable real schema/query/privacy check without invoking production worker.
- `tests/reminders.test.mjs`, `reminder-workflow.test.mjs`, `manual/REMIND-01-browser.md`: engine, lifecycle, access, recovery and browser evidence.
- `docs/IN-APP-REMINDERS.md`: activation, scope, consistency limits, health, shutdown and operator recovery.

CASE-01 audit changes: `app/admin/operations.server.ts` records application intents before mutation; `tests/reminder-workflow.test.mjs` includes application lifecycle/access/failure regressions.

Application handoff: `app/admin/crm.server.ts` paginates linked cases on owner change; `tests/reminder-workflow.test.mjs` verifies access/version transfer beyond 100 records.

`app/admin/domain.ts` exports `caseStagesFor`; `operations.server.ts` enforces service-stage compatibility and immutable service; `work.tsx` uses the same stage choices and refreshes selected service when navigating records.

CASE-01 accepted workflow/recovery: `docs/APPLICATION-WORKFLOWS.md`; browser evidence: `tests/manual/CASE-01-browser.md`; fixture: `tests/helpers/cms-preview.mjs --cases`.

## CAL-01 appointment acceptance

`app/admin/calendar.server.ts` handles strict timezone input, paged conflict checks and handoff preflight. `operations.server.ts` saves appointment versions and audit intents. `crm.server.ts` transfers linked appointments under the calendar lock. See `docs/APPOINTMENT-WORKFLOWS.md` and `tests/manual/CAL-01-browser.md`.

## TEAM-01 staff access

`app/admin/team.tsx` provides the paged staff list and edit form. `app/admin/team.server.ts` owns role boundaries, profile persistence, session revocation and retries. `app/admin/crm.server.ts` coordinates the staff and assignment locks. `scripts/provision-staff.mjs` links new profiles for bootstrap. See `docs/STAFF-ACCESS.md` and `tests/manual/TEAM-01-browser.md`.

## REPORT-01 operational reports

`app/admin/reports.server.ts` handles permissions, projections, pagination, totals and audited CSV. `app/admin/reports.tsx` renders aggregate counts and `app/admin/export.ts` is the download route. See `docs/CRM-REPORTS.md` and `tests/reports.test.mjs`.

## CRM-02 manual entry and contact search

`app/admin/leads.tsx` adds the manual form and scoped search controls. `app/admin/manual-leads.server.ts` handles role checks, audit and idempotent creation. `app/lib/lead-contact.ts` shares normalization with public intake and `scripts/backfill-lead-contact.mjs`. See `docs/CRM-LEAD-ENTRY.md` and `tests/manual-leads.test.mjs`.

## Consultation tracking

`app/admin/consultations.tsx` records and lists enquiry consultations. `app/admin/consultation-report.tsx` shows management totals and filters. `app/admin/consultations.server.ts` implements scope, attribution and retry handling. See [[Sessions/2026-11-11-03]].

## Mobile staff workspace

The sibling app's `src/StaffWorkspace.tsx` hosts the workspace, `src/workspace.ts` validates navigation, and `app.json` and `eas.json` hold mobile configuration. In this repository, `app/admin/admin.css` controls responsive CRM sign-out visibility. See [[Sessions/2026-11-11-04]].

- `app/admin/mobile-api.ts` provides native sign-in, sign-out and scoped lead/task snapshots. `tests/mobile-api.test.mjs` exercises the synthetic Appwrite boundary.
- `../Proconsulting-App/src/NativeWorkspace.tsx` and `../Proconsulting-App/src/mobile-api.ts` implement the React Native UI and its API client in the sibling repository.

- `app/admin/lead.tsx` presents the browser conflict reload action. `app/admin/leads.tsx` shows priority in the browser list. `app/admin/crm.server.ts` applies shared lead-edit rules for both clients.

- `app/lib/request-body.server.ts` provides the bounded reader shared by public intake and CRM uploads. `scripts/verify-appwrite.mjs` can exercise staged public intake and verify cleanup.

- `deploy/CRM-FIRST-INSTALL.md` lists the first-install steps for the current VPS and the tested feature-branch release.

## Matching enquiry review — 2026-11-15

`app/admin/crm.server.ts`: relatedEnquiries scoped match query. `app/admin/lead.tsx`: matching contact selector, results and pagination. `tests/manual-leads.test.mjs`: permission and query regression coverage.

## Confirmed contact links

Lead detail contains the confirmed contact workflow. CRM server handles versioned group changes and paginated reads. The leads schema declares the group field and index.

Lead detail offers direct confirmation from matching enquiries. Run the synthetic browser preview with the contacts flag in tests/helpers/cms-preview.mjs.

## Duplicate enquiry decisions

Lead detail renders the manager decision and restore forms. CRM server checks membership, versions and dependencies. Cases, appointments, documents and consultations share the duplicate write guard.

## Saved lead views

The saved view UI lives in app/admin/leads.tsx and persistence lives in app/admin/lead-views.server.ts.

## Bulk lead changes

The lead list renders bulk controls and results. app/admin/bulk-leads.server.ts validates and executes up to ten changes.

## Bulk counselor handoff

The lead list offers counselor filters and a bulk assignment control. The bulk action validates the intended counselor and reason before dispatching individual changes.

## Counselor routing

Routing policy and settings writes live in app/admin/lead-routing.server.ts. The leads page renders controls. The scoped schema declares routing metadata.

## Automatic intake routing

app/admin/intake-routing.server.ts processes a five-row queue page. scripts/intake-routing-worker.mjs runs the bundled service every minute.

See [[Sessions/2026-11-16-02]] for the branch and team authorization call-path inventory.

## Team-scoped lead workspace

app/admin/team-scope.server.ts validates active teams. app/admin/auth.server.ts gates web routes and validates current profile scope. app/admin/crm.server.ts applies team scope before pagination and during edits.

## Team classification tooling

scripts/classify-lead-teams.mjs implements inventory, manifest preview and guarded apply. tests/team-migration.test.mjs verifies write behavior and lock recovery.

## Team directory administration

Team directory forms are in app/admin/team.tsx. app/admin/team.server.ts validates, audits and applies directory and staff changes.

## Team linked work queues

app/admin/team-queues.server.ts serves read-only pages. app/admin/tasks.tsx and app/admin/work.tsx opt in only for loaders.

## Team follow-up edits

app/admin/tasks.tsx enables the existing task controls for team-scoped sessions. app/admin/crm.server.ts guards the mutation.

## Team application edits

app/admin/work.tsx renders the restricted form. app/admin/operations.server.ts implements the narrow mutation.

## Team appointment edits

Team appointment form is in app/admin/work.tsx. The shared saveAppointment service applies scope and patches only allowed fields.

## Team aggregate reports

app/admin/reports.server.ts implements team scans. app/admin/reports.tsx shows aggregate totals and restricts export controls.

## Team CSV export

app/admin/export.ts accepts team sessions. app/admin/reports.server.ts scopes and audits the export.

## Team consultation reads

Consultations service builds date and contact filters; report and history routes accept team sessions for reads.

## Team consultation recording

The consultation history route renders the team counselor selector and the service validates team access during writes.

## Team document checklist

documents.server.ts projects metadata and denies protected operations. documents.tsx renders the scoped checklist.

## Team private downloads

app/admin/document-download.ts supplies the auth refresh, and app/admin/documents.server.ts enforces scope and scan eligibility.

## Team document reviews

documents.tsx enables the restricted review form; documents.server.ts checks scan, ownership scope and version.

## Team document uploads

documents.tsx exposes the opted-in upload form. documents.server.ts enforces team scope and scanner checks.

## Appointment reminders

The worker candidate scan is in scripts/remind-tasks.mjs. app/admin/reminder-policy.ts supplies current appointment logic.

## Case deadline reminders

Case candidate lookup and notification revalidation share scripts/remind-tasks.mjs and app/admin/reminder-policy.ts.

## Resend outbox

scripts/email-outbox.mjs stores and delivers durable requests; scripts/email-worker.mjs runs them under PM2.

## Staff reminder email

scripts/staff-reminder-email.mjs implements producer and send authorization; scripts/worker.mjs and scripts/email-worker.mjs wire both sides.

## Resend delivery events

app/routes/api.resend-webhook.ts verifies and records provider events. scripts/staff-reminder-email.mjs checks suppression.

## Email delivery operations

app/admin/email-delivery.tsx renders operations; app/admin/email-delivery.server.ts gates and projects the data.

## Staff email preferences

`app/admin/settings.tsx`: self-service email preference loader and action. `tests/reminder-preferences.test.mjs` and `tests/staff-reminder-email.test.mjs`: synthetic route and worker acceptance.

## Staff email pilot

`tests/reminder-email-pilot.test.mjs` exercises the full workflow using the real reminder and email modules and a simulated provider.

## Staff email release preflight

`scripts/check-email-pilot.mjs` checks six Appwrite collections using metadata reads and reports incompatible attributes or indexes.

## CRM edge smoke check

`scripts/check-crm-edge.mjs` checks the public redirect, HTTPS login and anonymous mobile endpoint without signing in.

## Linked contact profiles

`app/admin/contact-profile.tsx` renders the linked enquiry profile. `app/admin/crm.server.ts` scopes and projects its data.

## VPS operator handoff

`deploy/HAMY-CRM-HANDOFF.md` maps implemented CRM workflows, feature gates and the pinned first-install release to the exact VPS runbook sections.

## Duplicate enquiry review

`app/admin/duplicate-review.tsx` displays the source, retained enquiry and archive blockers. `app/admin/crm.server.ts` supplies the read-only preview and the shared archive gate.

## Duplicate merge planning

`app/admin/duplicate-review.tsx` exposes Compare linked work. `app/admin/crm.server.ts` gathers projected dependency counts for each side. `tests/manual-leads.test.mjs` verifies count separation and private-field boundaries.

## Duplicate follow-up transfer

The duplicate-review action calls moveDuplicateTask in crm.server.ts. Tests cover transfer, stale forms, blockers and uncertain audit completion.

## Office expenses

`app/admin/finance.server.ts` validates and records expenses and computes bounded monthly totals. `app/admin/finance.tsx` renders the web workflow. `app/admin/mobile-api.ts` exposes finance reads/writes. The separate mobile checkout contains `src/Finance.tsx`.

## Expense void corrections

`voidExpense` in `app/admin/finance.server.ts` is shared by the web action and native finance API. The native screen collects a reason and preserves uncertain retries.

## Monthly expense export

`app/admin/finance-export.ts` serves the owner-only month CSV. `exportExpenses` in `finance.server.ts` uses `csvCell` from the existing report service.

## Monthly office budget

Budget read/write and remaining calculation live in `app/admin/finance.server.ts`. The web Finance form and native Finance screen use the same service through their existing actions.

## Expense payment details

Payment fields span finance.server.ts, finance.tsx, mobile-api.ts and the native Finance screen. No separate payee directory or payment provider is introduced.

## Expense search and filtering

`app/lib/expense-search.ts` contains the pure expense filter. Its matching native copy is `src/expense-search.ts` in Proconsulting-App. Keep the two copies synchronized when changing filter semantics.

## Expense receipts

`app/admin/expense-receipts.server.ts` validates, scans, uploads and downloads owner-only receipts. `app/admin/expense-receipt.tsx` serves the private browser workflow. The native Finance screen opens that page in the system browser.

Receipt attachment downloads use the dedicated resource route `app/admin/expense-receipt-download.ts`, separate from the rendered receipt page.

## Finance readiness command

`scripts/check-finance.mjs` reads finance schema and receipt bucket metadata. Optional `--scanner` sends a synthetic clean PDF to the configured scanner without saving a file.

## Repeated office expenses

`copyExpenseDraft` in `app/lib/expense-search.ts` and its matching native copy whitelist reusable fields. Web/native Finance show the draft in the standard entry form.

## Yearly office spending

`expenseYear` and `exportExpenseYear` in finance.server.ts supply `finance-year.tsx`, the `finance-year-export.ts` resource and native finance-year API. Native Finance renders the same aggregate response.

## Finance release preflight

`scripts/check-crm-edge.mjs --finance` checks anonymous monthly/yearly API denial and private caching; `tests/crm-edge.test.mjs` covers missing/exposed routes, content type, caching and connection failure.

## Native consultations — 21 November

`app/admin/mobile-api.ts` exposes consultation history and recording; `tests/mobile-api.test.mjs` verifies the adapter with synthetic storage. Separate mobile checkout: `src/Consultations.tsx` is the native lead panel, `src/mobile-api.ts` contains typed calls, and `tests/consultations-api.test.mjs` verifies request encoding/retries.

## Native consultation reports — 21 November

`app/admin/mobile-api.ts` projects consultation reports for the native client. `tests/mobile-api.test.mjs` exercises combined filters, dates, role denial, paging and projection. In the separate mobile checkout, `src/ConsultationReport.tsx` is the report tab and `src/mobile-api.ts` holds typed filter/page calls; the consultation API test also checks query encoding.

## Native follow-up lifecycle — 21 November

`app/admin/crm.server.ts` exports `followUpFor` for scoped detail reads; `app/admin/mobile-api.ts` adds detail and PATCH routes without changing older snapshot payloads. `tests/mobile-api.test.mjs` verifies shared web/mobile behavior. In the separate mobile checkout, `src/FollowUpEditor.tsx`, `src/NativeWorkspace.tsx`, typed API calls and `tests/follow-ups-api.test.mjs` implement the native workflow.

## Retry-safe follow-up creation — 21 November

`app/admin/crm.server.ts` implements retry-safe creation; `app/admin/lead.tsx` emits and preserves submission IDs/drafts; `app/admin/mobile-api.ts` adds POST follow-ups and lead form context. `tests/task-creation.test.mjs` covers interrupted writes and original-request identity; mobile API tests cover web-to-native recovery. Separate mobile checkout adds `src/FollowUpCreate.tsx` and typed creation calls.

## Native applications — 22 November

operations.server.ts adds caseFor/updateCaseProgress; mobile-api.ts exposes applications/application. Separate mobile checkout adds src/Applications.tsx.

## Native appointments — 22 November

operations.server.ts adds appointmentFor and the outcome-only save path; mobile-api.ts exposes appointments/appointment. tests/mobile-api.test.mjs covers scope/status/timing/version and lost acknowledgements. Separate mobile checkout adds src/Appointments.tsx and tests/appointments-api.test.mjs.

## Native appointment rescheduling — 22 November

The appointment handler in `app/admin/mobile-api.ts` selects the mutation mode in `app/admin/operations.server.ts`. Calendar and access regressions run in `tests/mobile-api.test.mjs`. The separate mobile checkout implements the form in `src/Appointments.tsx` and its transport in `src/mobile-api.ts`.

## Blog Studio authoring — 22 November

`app/admin/blog-edit.tsx` owns publication fields and search previews. `rich-editor.tsx` handles visual blocks and reader mode. `article-media-picker.tsx` selects recent public images through `media.tsx`. `content.server.ts` merges feature image descriptions into existing metadata and restores them from revisions.

## Native appointment booking — 23 November

`app/admin/mobile-api.ts` issues the form token and accepts booking requests. `app/admin/appointment-booking.server.ts` handles access, conflict checking and creation recovery. `tests/mobile-api.test.mjs` covers the API. In the separate mobile checkout, `src/AppointmentCreate.tsx` owns the form, `src/booking-time.ts` converts the office date and time, and `src/Appointments.tsx` opens the confirmed appointment.

## Offline mobile agenda — 23 November

`app/admin/mobile-api.ts` handles the optional agenda query. The personal mode of `scopedQueue` in `app/admin/crm.server.ts` checks owner and lead scope. Mobile `src/SavedAgenda.tsx` renders titles and times, `src/NativeWorkspace.tsx` handles refresh and invalidation, and `src/offline-cache.ts` owns persistence and expiry.

## Native personal reminder inbox — 23 November

`app/admin/notifications.server.ts` resolves current reminders and their source times. `app/admin/mobile-api.ts` serves the mobile inbox and read action. `tests/mobile-api.test.mjs` exercises recipient and source checks. The mobile checkout contains the inbox in `src/Reminders.tsx` and record navigation in `src/NativeWorkspace.tsx`.

## Native lead activity — 23 November

`app/admin/crm.server.ts` scopes and projects events in `activityFor`. `app/admin/lead.tsx` renders these fields and `app/admin/mobile-api.ts` serves them with mobile-safe author labels. The mobile lead editor is in `src/NativeWorkspace.tsx` in the mobile checkout.

## Native internal notes

The note writer is in `app/admin/crm.server.ts`, the native action in `app/admin/mobile-api.ts` and the editor in the mobile checkout’s `src/NativeWorkspace.tsx`.

## Native application creation

The CRM action is in `app/admin/mobile-api.ts`, creation is in `app/admin/operations.server.ts` and the mobile form is in `src/ApplicationCreate.tsx`.

## Native application detail editing

`app/admin/operations.server.ts` shares field validation with the web form. The mobile editor lives in `src/Applications.tsx`.

## Application document checklist

Rules live in `app/admin/document-domain.ts`. The metadata query is in `app/admin/documents.server.ts`. The native component is in the mobile checkout’s `src/Applications.tsx`.

## Native application search

The filter action lives in `app/admin/mobile-api.ts`. Mobile controls and applied pagination state live in `src/Applications.tsx`.

## Native application deadline filters

Deadline matching lives in `app/admin/operations.server.ts`, API negotiation in `app/admin/mobile-api.ts` and the native controls in `src/Applications.tsx`.

## Application-to-lead navigation

The mobile controls are in `src/Applications.tsx` and `src/NativeWorkspace.tsx`.

## Lead applications

`app/admin/mobile-api.ts` applies lead scope. Mobile navigation and paging live in `src/NativeWorkspace.tsx` and `src/Applications.tsx`.

## Lead appointments

`app/admin/mobile-api.ts` handles the scoped appointment list. The mobile controls live in `src/NativeWorkspace.tsx` and `src/Appointments.tsx`.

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

## Mobile navigation redesign

Navigation, Today and More are implemented in the mobile checkout’s `src/NativeWorkspace.tsx`. Follow-up discard handling is in `src/FollowUpEditor.tsx`.

### Mobile guard checkpoint — 28 November 2026

In the separate mobile checkout, `src/navigation-guard.ts` implements the tested draft policy; `src/NavigationGuard.tsx` binds mounted screens to native confirmation. Callers include the workspace, application/appointment editors and creation forms, follow-up editor/creation, consultations and Finance. `tests/navigation-guard.test.mjs` covers the policy. `docs/NAVIGATION-ACCEPTANCE.md` records synthetic interaction evidence and links retained role-menu previews. No new dependency or backend endpoint was added.

### Mobile Router integration — 28 November 2026

Separate mobile checkout: `src/app/_layout.tsx` mounts the persistent owner and Router Navigator. `src/app/index.tsx` plus ten named destination files render `src/WorkspaceRoute.tsx`. `src/workspace-routes.ts` maps known destination names/paths; `src/workspace-router.ts` enforces top-level replacement semantics. `tests/workspace-routes.test.mjs` verifies route files and round trips; `tests/workspace-router.test.mjs` verifies action normalization; guard tests now cover reactive subscriptions. `docs/DEVICE-ACCEPTANCE.md` records the pending native checklist.

## Phase 2 Today checkpoint

Mobile src/daily-work.ts derives sorted daily work; src/NativeWorkspace.tsx renders summaries; tests/daily-work.test.mjs covers date boundaries and snapshot preservation.

## Lead filter checkpoint

Mobile NativeWorkspace now separates draft and applied lead filters, adds Apply/reset and an applied summary, and explains page-scoped empty results. Typecheck/lint, 21 tests and actual Router browser checks passed, including selection before Apply and reset restoration. Dedicated Today visual states and lead-card refinement remain unfinished. No tooling installation or OTA publication.

## Daily-work rendered acceptance

Dedicated Router fixtures verified populated, partial, empty, unavailable and failed-refresh/offline Today summaries; screenshots inspected alongside long-name lead cards. Cards distinguish stage/priority and overdue next actions. Tasks opened from Today now return with a Back to Today label. Browser harness: `/tmp/proconsulting-daily-states.cjs`; evidence `/tmp/proconsulting-daily-states.log`. Typecheck/lint, 21 tests and both exports passed. Lead search/paging and compact filter retention remain pending; no device tooling or publication.

## Phase 2 lead-discovery acceptance

Actual Router synthetic browser checks passed online search terms, next/previous paging, destination/search/filter retention, cancelled draft filters and clear search. Compact 320×568 inspection exposed an almost-hidden lead card; search/filter controls now share a row and sync details appear when filters expand. Final screenshot inspected. Harness `/tmp/proconsulting-lead-acceptance.cjs`, log `/tmp/proconsulting-lead-acceptance.log`. Typecheck/lint, 21 tests and both exports passed. Both phase 2 local acceptance criteria are met; native/device acceptance remains explicitly deferred. No tooling installation or publication.

## Phase 3 lead workspace checkpoint

Mobile NativeWorkspace separates lead Overview, Activity, Tasks and Edit. Activity/task surfaces mount on first visit and remain mounted when hidden to preserve draft and retry state. Exit checks cover hidden drafts. Typecheck/lint, 21 tests, both exports and a dedicated actual-Router browser draft-retention check passed; screenshot inspected. Harness `/tmp/proconsulting-lead-workspace.cjs`, evidence `/tmp/proconsulting-lead-workspace.log`. Full save/retry and linked-record regression acceptance remains pending. No API/schema change, native tooling installation or publication.

## Phase 4 office-time display checkpoint

Mobile `src/office-date.ts` provides consistent Karachi-time summaries for tasks, appointments and applications. Version numbers no longer dominate record summaries; optimistic version validation is unchanged. Added midnight/missing-date test. Typecheck/lint, 22 tests and actual Router regression passed. Practical date/time entry and complete phase 4 acceptance remain pending; no tooling installation or publication.

## Shared operational time-entry checkpoint

Mobile `src/OfficeDateTime.tsx` provides separate date/time fields with explicit Karachi time and optional deadline clearing. `src/office-time-input.ts` reuses booking-time validation; task/application create/edit and appointment reschedule callers disable invalid saves. Original timestamps are retained until edited, including seconds; local edits convert to UTC. Typecheck/lint, 23 tests and existing actual Router regression passed. Full rendered application-clear/reschedule acceptance remains pending. No native dependency, tooling installation or publication.

## Phase 5 account/update checkpoint

Mobile `src/AccountUpdates.tsx` adds a guarded account route; `src/update-client.ts` checks/downloads via installed Expo Updates, including rollback responses. It exposes version/run type, download feedback, explicit restart and saved-workspace metadata/removal. Aggregate draft/busy guards block restart; failures restore controls. Typecheck/lint, 24 tests, both exports and actual Router synthetic update-state/restart-guard/cache-clear checks passed; screenshot inspected. Mobile `docs/ACCOUNT-UPDATE-ACCEPTANCE.md` records exact scope. No native dependency/config/runtime change, tooling installation or OTA publication. Offline lifecycle review and real device delivery remain pending.

## Persisted offline status and pending-update review

Fixed AccountUpdates displaying in-memory data as saved: it now reads the serialized secure-cache restore path and verifies matching account identity. Loading/absent/read-failure states are distinct; stale unmounted reads are ignored. Extended storage test covers account replacement and clear. Actual Router synthetic checks passed native-pending update visibility after route remount, progress/check/download locks, restart protection, cache mismatch and read failure. Typecheck/lint, 24 tests and both exports passed. Mobile `docs/ACCOUNT-UPDATE-ACCEPTANCE.md` records evidence. Offline policy review is locally accepted; real handset storage/update delivery remains pending. No installation, provisioning or publication.

## Mobile storage recovery — 29 November 2026

Mobile `src/offline-cache.ts` distinguishes read failure from corruption; `src/NativeWorkspace.tsx` adds startup restore retry; `src/AccountUpdates.tsx` adds reread, expiry and awaited removal/retry. `tests/offline-cache.test.mjs` verifies retention/queue recovery. See [[Sessions/2026-11-29-01]].

## Mobile role workflows — 29 November 2026

Mobile `src/ConsultationReport.tsx` owns result-first report UI and cancellable filter draft; workspace owns applied ReportView. `src/Finance.tsx` provides focused sections and denial cleanup. `src/Reminders.tsx` adds loaded-page unread triage and acknowledgment guard. `src/NativeWorkspace.tsx` preserves scopes, financial background state and bottom navigation. Evidence/previews: mobile `docs/ROLE-WORKFLOWS-ACCEPTANCE.md` and `docs/previews/role-*.png`.

## Native manual enquiries — 29 November 2026

`app/admin/mobile-api.ts` adapts the shared `app/admin/manual-leads.server.ts` service. `tests/mobile-api.test.mjs` covers native boundary/assignment/replay. Mobile `src/ManualLeadCreate.tsx`, `src/app/create-lead.tsx`, `src/mobile-api.ts` and workspace wiring implement the native flow; `tests/manual-enquiry-api.test.mjs` checks client allowlisting/retry. Mobile acceptance/previews are recorded in `docs/MANUAL-ENQUIRY-ACCEPTANCE.md`.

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

## Recurrence UI/API drift review — 30 November 2026

`app/admin/lead.tsx` retains recurrence selection with task retry fields and conditionally renders creation controls. `app/admin/mobile-api.ts` now exposes recurrence capability/metadata, validates creation transport and delegates `follow-up-recovery` to the shared service. Separate native source changes are outside this repository inventory.

## Recurrence workflow files

`app/admin/task-recurrence.ts` handles calendar/activation policy; `task-recurrence.server.ts` handles durable preparation/activation. Shared CRM owns authorization, locks, completion, recovery and pending dependencies. `lead.tsx`, `tasks.tsx` and `mobile-api.ts` connect creation/recovery. Tests span task creation, recurrence calendar, mobile API, manual leads and reminders. Deployment gate/reconciliation: `docs/FOLLOW-UP-RECURRENCE-PLAN.md`. Native controls remain in the separate mobile checkout.

## Next source focus: REMIND-04

Recurring follow-up checkpoint 830f711 pushed; mobile 999c90b local only. Started [[Sessions/2026-11-30-02]] for approved overdue task escalation. `docs/OVERDUE-ESCALATION-PLAN.md` specifies configuration, responsible management recipients, deduplication and current-scope web/native requirements; no escalation delivery implemented. Release gates remain deferred.

## Overdue escalation source — 30 November 2026

`app/admin/task-escalation.server.ts` owns bounded minimal recipient reads and optimistic/audited configuration. `reminder-policy.ts` owns pure threshold/eligibility checks. `settings.tsx`, `mobile-api.ts`, `notifications.server.ts` and `notifications.tsx` connect both clients and inbox policy. `scripts/remind-tasks.mjs`/`worker.mjs` add opt-in delivery. `tests/task-escalation.test.mjs` plus reminder/API suites cover policy, failures and stale state. Contract: `docs/OVERDUE-ESCALATION-PLAN.md`. Native adds `TaskEscalations.tsx` and the `escalations` route in its separate checkout.

## Next source focus: REMIND-05

Manager escalation source ab286a6 pushed; native 0bba8fb local only. Started [[Sessions/2026-11-30-03]] and `docs/FOLLOW-UP-TASK-DETAILS-PLAN.md` for approved task type, priority and completion metadata across shared/web/native lifecycle. Metadata implementation remains planned. No infrastructure or phone release.

## Task classification and completion source — 30 November 2026

Task metadata touches domain.ts, crm.server.ts, task-recurrence.server.ts, lead.tsx, tasks.tsx, mobile-api.ts and team-queues.server.ts. Completed task queues retain personal/team scope and status through paging. Additive schema is in scripts/appwrite-schema.mjs; release contract is docs/FOLLOW-UP-TASK-DETAILS-PLAN.md. Native changes are in FollowUpCreate/Editor/History, NativeWorkspace, mobile-api, offline-cache and offline-search in its separate checkout.

## Next source focus: REMIND-06

Task metadata/completion checkpoint 2cf4112 pushed; native 99f1e6b local only. Started [[Sessions/2026-11-30-04]] and `docs/TASK-DELEGATION-PLAN.md` for approved explicit delegation. Existing owner-equality assumptions require a coherent task-level authorization policy before implementation. No delegation behavior or external release yet.


## REMIND-06 observed source drift — 30 November 2026

`app/admin/task-delegation.server.ts` owns versioned delegation/audit and minimal contact/options reads. `task-detail.tsx` supplies the scoped web task workspace; `task-action-form.tsx` reuses existing actions. `tests/task-delegation-policy.test.mjs` covers pure grant rules; existing task, lead, API and reminder tests cover integration. Separate native `src/TaskDelegation.tsx`, `FollowUpEditor.tsx`, `NativeWorkspace.tsx`, `mobile-api.ts` and `offline-cache.ts` contain matching controls and cache boundaries; that checkout is outside the generated inventory.

[[Session Wall]] · [[Feature Ledger]] · [[05 Maintenance]]


## REMIND-07 policy prerequisite

Started REMIND-07 configurable task reminder times from approved section 8 after pushed delegation 7696a76 (native 05c0659 local only). Contract `docs/TASK-REMINDER-OFFSETS-PLAN.md`; pure parser accepts bounded canonical 0/60/1440-minute offsets with mandatory due reminder, shared trigger windows suppress missed advance reminders at/after due, and optional notice validation preserves legacy due behavior. Targeted 43 tests passed in `/tmp/proconsulting-offset-policy.log`. This prerequisite is not wired into persistence, worker, inbox capability or clients; feature acceptance stays pending. No schema, deployment or publication.


## REMIND-07 connected source workflow

REMIND-07 now connects canonical reminder times to creation retry binding, reasoned/versioned settings edits, recurring successors, bounded worker queries and current inbox validation. Web/native controls are capability-gated; due-only IDs and escalation use the actual deadline. Advance notices are in-app only and delegated provider exclusions remain intact. Connected 95 tests, rendered web/native checks and native typecheck/lint, 28 tests/both exports passed. Screenshots inspected. Optional task/notice fields remain unapplied, flag default-off; no release, worker activation, device or OTA acceptance.


## Appointment reminder timing source focus

Started REMIND-08 from approved plan section 8: appointment reminder times (24 hours and one hour). Contract inventories shared policy, worker, inbox, booking/calendar and email compatibility. Existing behavior remains one-hour-only; no new timing implementation or provisioning yet. Resume [[Sessions/2026-11-30-06]] and [[Session Wall]]. Prior task timing source de74fe0 pushed; native 22b6cbe local only.


## REMIND-08 connected source

REMIND-08 appointment reminder timing is connected across shared policy, booking/settings edits, worker/inbox and web/native controls. Manager-only canonical 60/1440-minute settings preserve retry/version/scope rules and existing one-hour IDs. One-day delivery is in-app only. Connected 72 tests passed, with earlier handoff regression; rendered web/native reason/version, uncertain reload, legacy hiding and booking retry checks passed. Optional appointments.reminderOffsets field and flag remain unapplied/default-off. Final general/native verification still required; no release, provider, device or OTA action.


## REMIND-09 maintenance observation — 1 December 2026

New `app/admin/case-reminders.server.ts` supplies settings reads/writes; `case-reminder-select.tsx` is the web selector. `reminder-policy.ts`, `operations.server.ts`, `work.tsx`, `mobile-api.ts`, notification readers/views and reminder worker/schema source are modified. New pure tests are in `tests/case-reminder-offsets.test.mjs`; existing workflow/API/worker tests are extended. Separate native `CaseReminders.tsx`, `Applications.tsx` and transport edits exist outside this inventory and need implementation acceptance.

[[Session Wall]] · [[Feature Ledger]]


## REMIND-09 connected acceptance progress

REMIND-09 source is connected across shared settings/policy, worker/inbox, web and native controls. Explicit active global reviewer nomination creates no access grant and never broadcasts to the directory. Optional case offset/reviewer fields are source-only; flag remains default-off. Targeted 78 tests passed (`/tmp/proconsulting-case-reminder-guarded.log`), including lost/unknown writes, role guards, handoff and review delivery isolation. Rendered web/native cross-draft/cache/uncertain/reload/legacy checks passed; styled screenshots inspected. The earlier HTTP409 was correct for an empty deadline; the fixture now verifies rejection and sets a deadline through the API. Native typecheck/lint and 29 tests passed; final exports/general checks remain required. No deployment/provider/device/publication changes.


## Scoped web reminder navigation

REMIND-10 fixes the ledger-recorded web task reminder navigation gap. `notification-links.ts` routes task/escalation notices to `/admin/tasks/:id` only when the existing task-workspace capability is enabled; legacy disabled mode keeps lead links, and appointment/case/review targets remain their scoped record routes. `requireStaff` continues denying restricted managers at the inbox boundary (the initial test assumption that they could load legacy links was corrected; no permissions widened). IDs are URL-encoded. Targeted 48 tests passed in `/tmp/proconsulting-reminder-links-scope-accepted.log`; rendered actual Notifications view verifies all five targets, task click and disabled fallback (`/tmp/proconsulting-reminder-links-rendered.log`). No native source, schema, worker, provider or release change. General verification pending.


## MOB-39 durable note prerequisites

`app/admin/mobile-api.ts` now projects staffId at login and serves minimal authenticated identity; `tests/mobile-api.test.mjs` checks both. Separate native files `src/queued-notes.ts`, `src/sync-queued-notes.ts` and their two test files implement primitives; Session.staffId is optional for legacy compatibility. Contract: `docs/OFFLINE-NOTE-QUEUE-PLAN.md`. These native files are outside this inventory.


## MOB-39 connected native workflow

Native `src/PendingNotes.tsx` owns review/sync/discard UI. `AccountUpdates.tsx` embeds it; `NativeWorkspace.tsx` threads Session into the timeline, transfers drafts only after durable commit and rotates the enquiry form on fresh note token. `queued-notes.ts` preserves attempted/review markers. Actual Router fixtures are temporary verification artifacts, not product source.


## MOB-40 source map

`docs/COLD-OFFLINE-NOTES-PLAN.md` defines the pending contract; `app/admin/mobile-api.ts` adds optional workspace metadata. In the separate native checkout, `src/saved-note-forms.ts`, `src/offline-cache.ts`, `src/queued-notes.ts` and `src/mobile-api.ts` contain partial prerequisites. `src/NativeWorkspace.tsx` still needs the connected form and refresh lifecycle wiring.


## MOB-40 connected source checkpoint

`src/SavedNoteForm.tsx` in the native checkout owns saved-summary composition, local queue confirmation and draft/background/expiry guards. `NativeWorkspace.tsx` connects saved lead rows, pause/reset/back paths and post-cache compaction. New native sanitizer and queue tests cover minimal projections, consumed forms, migration and publication failures.


## MOB-41 online document review

`app/admin/mobile-api.ts` now has lead-documents and document-review resources; `tests/mobile-api.test.mjs` checks scope, projection, valid/stale/invalid/denied reviews. Native `src/LeadDocuments.tsx` is reached from the lead Documents tab; `src/mobile-api.ts` supplies typed metadata/review calls.


## MOB-42 upload prerequisites

MOB-42: `documents.server.ts` owns optional stable upload intent/replay; `mobile-api.ts` exposes online upload capability and bounded authenticated multipart document-upload; `storage.server.ts` now explicitly types custom file IDs as strings. `tests/documents.test.mjs` exercises shared replay and real synthetic bearer multipart/scanner/storage flow.


## MOB-42 native upload source

Native `src/document-files.ts` owns SDK picker/temp lifetime and Expo multipart transport; `src/DocumentUpload.tsx` owns selection/draft/retry/confirmation controls. `LeadDocuments.tsx` retains the child across background/list invalidation and guards reload against all document drafts. `NativeWorkspace.tsx` initiates owned-cache cleanup. `tests/document-files.test.mjs` and `docs/PRIVATE-DOCUMENT-UPLOAD.md` record contracts/evidence.


## Native dependency and preview preparation

Native `package.json`/lockfile contain targeted security and SDK58 compatibility updates. `tests/fingerprint-compat.test.mjs` verifies the actual fingerprint consumer and bounded matcher preprocessing. `docs/DEPENDENCY-REMEDIATION.md` records primary advisories, override removal conditions and verification. `app.json` retains future runtime1.0.5, adds recommended StatusBar plugin and blocks unnecessary legacy storage permissions.


## Installed live preview environment

Native `docs/LIVE-PREVIEW.md` records installed tools, canonical SDK path, LAN startup and pending screen-control permission. `docs/DEVICE-ACCEPTANCE.md` now separates the installed-tooling update from its historical no-SDK baseline. Host SDK/AVD/profile files are outside both application repositories and must not be committed.


## 1 December preview checkpoint

MOB-43: app/admin/mobile-api.ts exposes scoped binary document-download; documents.server.ts validates scan markers/types. Native src/document-preview.ts owns bounded transfer/viewer temporary files; LeadDocuments.tsx connects explicit preview and cleanup; tests/document-preview.test.mjs verifies transfer/lifetime failures.


## Shared contact correction source — 1 December

app/admin/contact-master.server.ts owns shared contact access/version/audit/locks; contact-profile.tsx wires web form. Mobile contact-master resource and optional linked-contact capability connect native SharedContact.tsx inside ContactEnquiries.tsx. tests/contact-master.test.mjs covers service/API/web action failures; native contact-enquiries-api tests cover transport. deploy/env.example declares default-off gate.


## Native expense receipt progress

Expense receipt service and mobile-api.ts handle owner authorization, scanning and binary delivery. Native ExpenseReceipt.tsx connects Finance to receipt-specific document-files.ts/document-preview.ts paths; expense-receipts and native file tests cover boundaries.


## Duplicate follow-up pagination

CRM-05 adds bounded 25-item pages to management duplicate review; pair, merge context, owner scope and versioned move guards remain intact. Targeted synthetic 30-item paging/access test passes. Rendered interface acceptance remains pending.


## CRM-08 maintenance observation — 2 December 2026

CRM-08 in-progress files: app/admin/note-revisions.server.ts, note-history.tsx, lead.tsx, mobile-api.ts and app/routes.ts. Native NoteCorrections.tsx and NativeWorkspace.tsx contain the corresponding unaccepted client source.


## Note corrections source acceptance

CRM-08 connects note-revisions.server.ts and note-history.tsx to lead timeline and mobile-api.ts. Native NoteCorrections.tsx and NativeWorkspace.tsx provide correction controls.


## Scoped pipeline board

CRM-09 read-only stage board uses the existing lead scope, with independently paginated 25-row columns. Synthetic counselor/global/team access and rendered narrow/wide paging tests pass; CRM verifier passes. Twelve stage queries per load; target performance and deployment remain unverified.

Counselor claim source: `app/admin/lead-claim.server.ts`, `app/admin/claim-queue.tsx`, `app/admin/mobile-api.ts`, and the sibling native project’s `src/ClaimQueue.tsx` and `src/NativeWorkspace.tsx`.

Duplicate consultation reconciliation extends `app/admin/crm.server.ts`, `app/admin/duplicate-review.tsx` and `tests/manual-leads.test.mjs`.

CRM-12 extends `app/admin/crm.server.ts`, `app/admin/duplicate-review.tsx`, and synthetic tests in `tests/manual-leads.test.mjs`.

CRM-13 extends `app/admin/crm.server.ts`, `app/admin/duplicate-review.tsx`, `tests/manual-leads.test.mjs`, `tests/mobile-api.test.mjs` and `tests/reminders.test.mjs`.

CRM-14 extends `app/admin/crm.server.ts`, `app/admin/duplicate-review.tsx`, and `tests/manual-leads.test.mjs`; existing file access and review are in `app/admin/documents.server.ts`.

CRM-15 extends `app/admin/crm.server.ts`, `app/admin/duplicate-review.tsx`, `tests/manual-leads.test.mjs` and `tests/mobile-api.test.mjs`.

CRM-16 extends `app/admin/crm.server.ts`, `app/admin/duplicate-review.tsx`, `tests/manual-leads.test.mjs`, and `tests/mobile-api.test.mjs`.

CRM-17 extends `app/admin/crm.server.ts`, `app/admin/duplicate-review.tsx`, `tests/manual-leads.test.mjs` and `tests/mobile-api.test.mjs`.

MOB-45 spans `app/admin/mobile-api.ts`, `tests/mobile-api.test.mjs`, and sibling native `src/DuplicateReview.tsx`, `src/ContactEnquiries.tsx`, `src/mobile-api.ts` and `tests/contact-enquiries-api.test.mjs`.

MOB-46 spans `app/admin/mobile-api.ts`, `tests/mobile-api.test.mjs` and sibling native `src/DuplicateReview.tsx`, `src/mobile-api.ts`, `tests/contact-enquiries-api.test.mjs`.

MOB-47 spans `app/admin/mobile-api.ts`, `tests/mobile-api.test.mjs` and sibling native `src/DuplicateReview.tsx`, `src/mobile-api.ts`, `tests/contact-enquiries-api.test.mjs`.

MOB-48 spans `app/admin/mobile-api.ts`, `tests/mobile-api.test.mjs` and sibling native `src/DuplicateReview.tsx`, `src/mobile-api.ts`, `tests/contact-enquiries-api.test.mjs`.

CRM-18 spans `app/admin/crm.server.ts`, `app/admin/duplicate-review.tsx`, `app/admin/mobile-api.ts`, `tests/manual-leads.test.mjs`, `tests/mobile-api.test.mjs`, and sibling native `src/DuplicateReview.tsx`, `src/mobile-api.ts`.

CORE-02 affects `app/lib/intake.server.ts` and `tests/workspace.test.mjs`; callers remain `app/routes/api.leads.ts` and `app/education/routes/contact.tsx`.

REMIND-11 spans `app/lib/intake.server.ts`, `app/admin/manual-leads.server.ts`, `app/admin/first-contact.server.ts`, `app/admin/intake-routing.server.ts`, `scripts/intake-routing-worker.mjs`, `scripts/appwrite-schema.mjs` and synthetic intake/CRM tests.

REMIND-12 source in progress: an unconnected timezone-aware working-time evaluator handles weekday windows, partial minutes and DST; targeted synthetic cases pass. Its minute-by-minute scan is bounded to 400 days and may be too slow under worker load. Optimize and verify it before integrating manager configuration, escalation worker and scoped web/native inbox; no deployment or activation.

REMIND-12 continuation: a default-off manager-only policy save service validates timezone and working schedule, canonicalizes days, checks current role and stale values, records an audit, and handles uncertain writes under the staff lock. Synthetic tests and the full verifier pass. Optional staff policy schema is source-only; no settings UI, worker, scoped inbox, target provisioning or release.

REMIND-12 continuation: gated web settings expose manager timezone, working days, start/end and response minutes using the protected policy service. Form conversion and service tests plus full verifier pass; browser rendering is unverified. Worker, scoped inbox, mobile controls, 400-day handling, target schema and release remain pending.

REMIND-12 continuation: gated worker now scans 25 New enquiries per page, takes enquiry/staff locks, validates current manager policy and generates deterministic private notices. Web inbox checks current policy hash, lead version, assignment and recipient. One synthetic retry/assignment test and full verifier pass. Source acceptance requires paging/race/failure, scoped inbox and mobile tests; 400-day bound, additive policyHash schema, provisioning and activation remain open.

REMIND-12 continuation: gated mobile API and native management controls now load/save recipient working schedules through the shared server service. Synthetic API checks cover disabled flag, manager access and stale writes; native API client check, typecheck, lint, existing tests and CRM verifier pass. Native commit d01c282 is local only. Rendered/device checks, real interleavings, 400-day limit, target schema and release remain pending.

REMIND-12 continuation: worker now persists 30-day first-response progress slices in a proposed private collection keyed to lead/version/manager/policy; web inbox checks the completed binding before showing long-schedule notices. Synthetic beyond-400-day progress and inbox binding tests plus full verifier pass. Delayed/lost progress writes, restart, target access/load and rendered/device checks remain pending. New collection is unapplied; flag stays off.

CRM-19 in progress: web and native no-first-contact discovery filters select New and Attempting contact stages and can be saved with priority. Synthetic tests cover counselor/team scope, pagination, stage exclusion, mobile API and capability fallback. Native ea801ff local only; typecheck/lint/57 tests and CRM verifier pass. Stage is a proxy for contact, not notes analysis. Rendered/device and target multi-stage query/release acceptance remain pending.

CRM-20 in progress: explicit ref: search matches exact enquiry ID through the existing scoped query. Invalid references fail closed; counselor/team scope, combined filters and mobile API pass synthetic tests. Signed-in isolated web HTTP search passed. Native capability guard source c82bca4 is local only; native checks and full CRM verifier pass. Target query, visual/device and release checks remain pending.

CRM-21 in progress: gated web/native contact-attempt logging records explicit channel, outcome and optional note as an idempotent scoped activity; no stage update or message is sent. Synthetic service, mobile API/client and signed-in web submission/timeline checks pass; native 289c9a1 local only, native typecheck/lint/58 tests and CRM verifier pass. An initial test edit had duplicate local variable names and a legacy projection mismatch; both were corrected before passing. Native rendered/device, target, first-response reporting and release remain open.

CRM-21 continuation: a separate default-off projection records the first explicitly Connected event timestamp and ID under lead/staff locks, preserving unanswered outcomes and retry safety. First-contact task and unassigned escalation suppress valid connection evidence; invalid projection fails closed/degrades health. Synthetic recovery tests and full verifier pass. An initial shared-module import required correction for direct Node/TypeScript resolution before checks passed. Values mean first recorded after enablement, not confirmed absence of older contact; discovery/report integration, target schema/recovery, visual/device and release remain pending.

CRM-21 continuation: with the default-off connection projection enabled, pre-contact discovery excludes nonempty connection evidence and scoped operational reports classify recorded, unknown and invalid markers. Missing legacy markers remain unknown, not confirmed no-contact. Synthetic counselor/team/report tests, native checks and full verifier pass; native 45c5976 local only. New query indexes, target behavior, rendered/device checks, first-response time reporting and release remain pending.

CRM-21 connection reporting: app/admin/reports.server.ts calculates scoped aggregates; app/admin/mobile-api.ts exposes the private mobile summary. The separate native repository uses src/ConnectionReport.tsx and src/app/connections.tsx for its online management screen.

CRM-22 uses app/admin/reports.server.ts and reports.tsx for intake cohorts, app/admin/mobile-api.ts for the aggregate endpoint, and the separate native repository src/IntakeReport.tsx and src/app/intake-report.tsx.

CRM-22 CSV export uses app/admin/intake-export.ts, app/admin/reports.server.ts and the intake.csv route; tests/reports.test.mjs covers scope and release behavior.

CRM-23 uses app/admin/reports.server.ts, app/admin/workload-report.tsx and app/admin/mobile-api.ts. Native source uses src/WorkloadReport.tsx and src/app/workload-report.tsx.

CRM-23 drill-down uses app/admin/workload-enquiries.tsx, workloadEnquiries in app/admin/reports.server.ts and the mobile API; native list/navigation lives in src/WorkloadReport.tsx.

CRM-24 uses taskDeadlineReport in app/admin/reports.server.ts, app/admin/task-deadline-report.tsx and app/admin/mobile-api.ts. Native screen/route live in the separate mobile repository src/TaskDeadlineReport.tsx and src/app/task-deadline-report.tsx.

CRM-24 owner drill-down uses taskDeadlineEntries in app/admin/reports.server.ts, app/admin/task-deadline-entries.tsx and app/admin/mobile-api.ts; the native task list is in src/TaskDeadlineReport.tsx.

CRM-25 uses agedEnquiries in app/admin/reports.server.ts, app/admin/aged-enquiries.tsx and app/admin/mobile-api.ts; native source lives in src/AgedEnquiries.tsx and src/app/aged-enquiries.tsx.

CMS-04 route review uses scripts/ghost-route-manifest.mjs, scripts/validate-ghost-routes.mjs, tests/ghost-route-manifest.test.mjs and docs/GHOST-ROUTE-REVIEW.md. Review manifests and generated import plans remain private and ignored.

CMS-04 image inventory is generated by scripts/import-ghost.mjs and covered by tests/ghost-import-media.test.mjs; private generated migration reports remain ignored.

CMS-04 link candidate extraction lives in scripts/import-ghost.mjs, summary comparison in scripts/ghost-route-manifest.mjs, with synthetic coverage in tests/ghost-import-media.test.mjs and tests/ghost-route-manifest.test.mjs.

CMS-04 media availability checks use scripts/ghost-media-check.mjs, scripts/check-ghost-media.mjs and tests/ghost-media-check.test.mjs; private reports remain ignored.

CMS-04 candidate response review uses scripts/ghost-link-check.mjs, scripts/check-ghost-links.mjs and tests/ghost-link-check.test.mjs with shared network controls in scripts/ghost-media-check.mjs.

CMS-04 failed-link source correlation uses scripts/ghost-link-issues.mjs, scripts/review-ghost-link-issues.mjs and tests/ghost-link-issues.test.mjs; the private inventories and reports remain ignored.

CMS-MOB-01 metadata reads use app/admin/mobile-content.server.ts and app/admin/mobile-api.ts; native article overview uses src/ArticleLibrary.tsx and src/app/articles.tsx in the separate mobile repository.

CMS-MOB-01 native reading uses app/admin/mobile-article-blocks.server.ts and app/admin/mobile-content.server.ts, with native rendering in src/ArticleBodyView.tsx in the separate mobile repository.

CMS-MOB-01 staged metadata-write work currently touches app/admin/content.server.ts and app/admin/mobile-api.ts; native editing UI and acceptance remain unfinished.
CMS-MOB-01 in-progress mobile files include `src/ArticleMetadataEditor.tsx`, `src/ArticleLibrary.tsx`, `src/NativeWorkspace.tsx`, `src/mobile-api.ts`, and `tests/articles-api.test.mjs` in the separate mobile checkout. Server changes are in `app/admin/content.server.ts`, `app/admin/mobile-api.ts`, and their focused tests.

CMS-MOB-01 publication controls are in `src/ArticlePublicationEditor.tsx` and `src/ArticleLibrary.tsx` in the separate mobile checkout; the staged publication service and API live in `app/admin/content.server.ts` and `app/admin/mobile-api.ts`.

CMS-MOB-01 staged text additions use `src/ArticleAppendEditor.tsx`, `src/ArticleLibrary.tsx` and `src/mobile-api.ts` in the mobile checkout, plus the shared content service and mobile API in this repository.

CMS-MOB-01 native draft creation is in `src/ArticleCreate.tsx` and `src/ArticleLibrary.tsx` in the mobile checkout and the shared content service and mobile API in this repository.

CMS-MOB-01 native revision history is in `src/ArticleHistory.tsx` and `src/ArticleLibrary.tsx` in the mobile checkout; revision reads and restoration are implemented in `app/admin/mobile-content.server.ts`, `app/admin/content.server.ts` and `app/admin/mobile-api.ts`.

CMS-MOB-01 cover selection uses `src/ArticleCover.tsx`, `src/ArticleLibrary.tsx` and `src/mobile-api.ts` in the mobile checkout, with shared content/media services and mobile APIs in this repository.

CMS-MOB-01 private image upload uses `src/ArticleMediaUpload.tsx` and `src/document-files.ts` in the mobile checkout and `app/admin/media.server.ts`, `app/admin/storage.server.ts` and `app/admin/mobile-api.ts` in this repository.

CMS-MOB-01 private media library uses `src/ArticleMediaLibrary.tsx` and `src/document-preview.ts` in the mobile checkout; reads and visibility mutations are in `app/admin/mobile-content.server.ts`, `app/admin/media.server.ts` and `app/admin/mobile-api.ts`.

CMS-MOB-01 native HTML source editing uses `src/ArticleBodyEditor.tsx`, `src/ArticleLibrary.tsx` and `src/mobile-api.ts` in the mobile checkout; body source, preview and write live in the shared content and mobile API services.

CMS-MOB-01 visual text block editing uses `app/admin/mobile-visual-blocks.server.ts`, shared content/mobile APIs, and `src/ArticleVisualEditor.tsx` in the separate mobile checkout.

CMS-MOB-01 native plain-table editing uses `src/ArticleTableForm.tsx` and `src/ArticleVisualEditor.tsx` in the mobile checkout, backed by `app/admin/mobile-visual-blocks.server.ts` and the shared visual structure API.

CMS-MOB-01 article filters use `app/admin/mobile-content.server.ts`, `app/admin/mobile-api.ts` and the separate mobile checkout’s `src/ArticleLibrary.tsx` and `src/mobile-api.ts`; synthetic coverage is in `tests/mobile-content.test.mjs`, `tests/mobile-api.test.mjs` and mobile `tests/article-library-filter.test.mjs`.

Native title search uses the existing mobile article API/library and adds `posts.title_search` in `scripts/appwrite-schema.mjs`; the index has not been provisioned by this work.

Formatted-table row operations use `app/admin/mobile-visual-blocks.server.ts`, `tests/cms-workflow.test.mjs` and the mobile visual editor and interaction test.

Formatted-table row insertion extends `app/admin/mobile-visual-blocks.server.ts` and the native visual editor; preservation and interaction tests cover the operation.

Empty formatted-table cell support extends `app/admin/mobile-visual-blocks.server.ts`, `tests/cms-workflow.test.mjs`, and the native row insertion UI.

Empty inline wrapper projection and preservation checks live in `app/admin/mobile-visual-blocks.server.ts` and `tests/cms-workflow.test.mjs`.

Native article author filtering extends the mobile article API/library, `app/admin/mobile-content.server.ts`, and the source schema index declaration in `scripts/appwrite-schema.mjs`.

Web article discovery uses `app/admin/blogs.tsx`, `app/admin/content.server.ts` and synthetic query/render checks in `tests/web-content-discovery.test.mjs` and `tests/web-content-discovery-render.test.mjs`.

Article duplication uses `app/admin/content.server.ts`, `app/admin/blog-edit.tsx`, `app/admin/mobile-api.ts`, and mobile `src/ArticleDuplicate.tsx` with synthetic CMS/API/native interaction tests.

Duplication metadata validation and preservation are in `app/admin/content.server.ts`; web/native descriptions and CMS workflow tests reflect the allowlist.

Article tag management spans `app/admin/content.server.ts`, `app/admin/blog-edit.tsx`, mobile content/API handlers and mobile `src/ArticleTags.tsx`; synthetic workflow and interaction tests cover it.

Featured setting uses `app/admin/content.server.ts`, `app/admin/blog-edit.tsx`, mobile content/API handlers and mobile `src/ArticleFeatured.tsx`, with synthetic CMS/API/native interaction tests.

Featured public labels span `app/lib/public-content.server.ts`, `app/lib/content-client.ts`, education/immigration blog listing routes and `tests/blog-render.test.mjs`.

Image descriptions span `app/admin/content.server.ts`, `app/admin/blog-edit.tsx`, mobile handlers, public content and blog routes, plus mobile `src/ArticleImageDetails.tsx` and synthetic tests.

Revision editorial metadata restore spans `app/admin/content.server.ts`, `app/admin/history.tsx`, mobile revision handlers and `src/ArticleHistory.tsx`; synthetic workflow and interaction checks cover it.

Social sharing spans `app/admin/content.server.ts`, web/mobile article handlers, `app/lib/public-content.server.ts`, article routes and mobile `src/ArticleSocial.tsx`; synthetic CMS/API/blog/native tests cover it.

Social revision restore extends `app/admin/content.server.ts`, `app/admin/history.tsx`, mobile revision handlers and mobile `src/ArticleHistory.tsx`, with synthetic workflow and interaction tests.

Social-field duplication and combined revision-mode checks are in `app/admin/content.server.ts` and `tests/cms-workflow.test.mjs`; both duplicate interfaces describe the copied fields.

Canonical settings span `app/admin/content.server.ts`, web/mobile handlers, public article metadata and mobile `src/ArticleCanonical.tsx`; synthetic workflow, API, blog and interaction tests cover them.

Canonical revision restore extends `app/admin/content.server.ts`, `app/admin/history.tsx`, mobile revision handlers and mobile `src/ArticleHistory.tsx`, with synthetic workflow and interaction tests.

Web editor navigation protection: `app/admin/blog-edit.tsx`; synthetic router/unload checks: `tests/blog-editor-guard.test.mjs`.

Web rich-preview lifecycle checks: `tests/rich-editor-preview-lifecycle.test.mjs`.

Private article recovery source: `app/admin/article-recovery.server.ts`; additive schema: `scripts/appwrite-schema.mjs`; synthetic checks: `tests/article-recovery.test.mjs`.

Recovery endpoint: `app/admin/blog-recovery.ts`, routed in `app/routes.ts`; synthetic request checks: `tests/blog-recovery-route.test.mjs`.

Web recovery review: `app/admin/article-recovery.tsx`; synthetic UI checks: `tests/article-recovery-ui.test.mjs`.

Web autosave hook: `app/admin/article-autosave.ts`; synthetic lifecycle checks: `tests/article-autosave.test.mjs`.

Native recovery review: `../Proconsulting-App/src/ArticleRecovery.tsx`; transport and capability: `app/admin/mobile-api.ts`, `app/admin/mobile-content.server.ts`.

Native body autosave: `../Proconsulting-App/src/useArticleRecoveryAutosave.ts`; shared merge and conflict checks: `app/admin/article-recovery.server.ts`.

Bulk archive source: `app/admin/article-bulk-archive.server.ts`, `app/admin/blogs.tsx`; checks: `tests/article-bulk-archive.test.mjs`, `tests/article-bulk-archive-web.test.mjs`.

Native bulk archive: `../Proconsulting-App/src/ArticleBulkArchive.tsx`; transport: `app/admin/mobile-api.ts` and `app/admin/mobile-content.server.ts`.

Custom enquiry fields: `app/admin/custom-fields.server.ts`, `app/admin/custom-field-settings.tsx`, `app/admin/lead-custom-fields.tsx`, `app/admin/mobile-api.ts`, and `../Proconsulting-App/src/LeadCustomFields.tsx`.

Communication preferences: `app/admin/communication-preferences.server.ts`, `app/admin/lead-communication.tsx`, `app/admin/mobile-api.ts`, and `../Proconsulting-App/src/LeadCommunication.tsx`.

Education profile: `app/admin/education-profile.ts`, `app/admin/education-profile.server.ts`, `app/admin/lead-education-profile.tsx`, `app/admin/mobile-api.ts`, and `../Proconsulting-App/src/LeadEducationProfile.tsx`.

CRM-TAGS-01: `app/admin/lead-tags.server.ts` owns scoped tag operations; `lead-tags.tsx` and `lead-bulk-tags.tsx` provide web controls. `app/admin/mobile-api.ts` and native `src/LeadTags.tsx` provide individual native tagging. `tests/lead-tags.test.mjs` exercises synthetic service behavior.

CRM-TAGS-01 continuation: native `src/BulkLeadTags.tsx` provides management bulk selection, preview and results; native interaction tests exercise confirmation, connectivity and uncertainty. CRM mobile API tests cover scoped reads, individual writes and management bulk submissions.

CRM-QUAL-01: `app/admin/lead-qualification.ts` validates the controlled choices, `lead-qualification.server.ts` applies scoped versioned writes and audit, and `lead-qualification-page.tsx` plus mobile `src/LeadQualification.tsx` provide the interfaces.

CRM-IMM-01: `app/admin/immigration-profile.ts` validates the fields, `immigration-profile.server.ts` applies scoped versioned audited writes, and `lead-immigration-profile.tsx` plus native `src/LeadImmigrationProfile.tsx` provide controls.

CRM-FILTER-01: `app/admin/crm.server.ts` owns the filtered query; `app/admin/leads.tsx` and `app/admin/mobile-api.ts` provide web and API paths. Native `src/lead-triage.ts` and `src/NativeWorkspace.tsx` handle filters and saved-page display.

CRM-FILTER-02: `app/admin/crm.server.ts`, `leads.tsx` and `mobile-api.ts` implement source/date filtering and validation; native `src/NativeWorkspace.tsx`, `lead-triage.ts` and `mobile-api.ts` carry the controls and server confirmation.

CRM-COLLAB-01: `app/admin/lead-collaboration.server.ts` handles scoped handoff notes and deterministic notice creation; `lead-handoff.tsx`, `notifications.server.ts`, `mobile-api.ts`, native `src/LeadHandoff.tsx` and `src/Reminders.tsx` connect web and mobile.

CRM-COLLAB-01 continuation: web `lead.tsx` links a completed assignment to the separate handoff form; native `LeadAssignment.tsx` guides staff to reload and open it. Multi-recipient validation and retry behavior are covered by `tests/lead-collaboration.test.mjs`.

CRM-COLLAB-01 continuation: `app/admin/handoff-staff.ts` exposes a private, no-store paged directory for the web form; the existing mobile API exposes the same cursor-based directory.

CRM-COLLAB-01: `tests/lead-handoff-interaction.test.mjs` exercises web paging with React test renderer, a development-only test dependency.

CRM-BULK-TASK-01: `app/admin/bulk-follow-ups.server.ts` orchestrates batches; `lead-bulk-followups.tsx`, `mobile-api.ts` and native `src/BulkFollowUps.tsx` provide selection, preview and results. The existing `createTask` service enforces current lead version and management scope for this path.

CRM-FILTER-03: `app/admin/lead-team-filter.server.ts` provides the manager-only team directory; `crm.server.ts`, `leads.tsx` and `mobile-api.ts` enforce and expose the query. Native `src/LeadTeamFilter.tsx` connects the picker.

MOB-OFFLINE-01: `app/admin/offline-follow-up.server.ts` handles scoped idempotent updates and `mobile-api.ts` supplies eligible forms/API. Native `src/queued-followups.ts`, `saved-follow-up-forms.ts`, `sync-queued-followups.ts`, `SavedFollowUpForm.tsx` and `PendingFollowUps.tsx` implement storage, review and sync.

`app/admin/lead-tag-membership.ts` defines deterministic tag membership IDs and diffs for the planned enquiry tag filter; persistence and querying are not yet connected.

`app/admin/lead-tag-index.server.ts` stages idempotent membership writes; the collection schema is source-only and no caller exposes filtering.

`app/admin/lead-tags.server.ts` stages default-off index updates and management-only single-lead reconciliation; no batch runner or filter endpoint exists.

`backfillLeadTagIndexPage` in `app/admin/lead-tags.server.ts` stages resumable cursor-page reconciliation; no operator route or persistent progress exists.

`advanceTagIndexBackfill` in `app/admin/lead-tags.server.ts` stages durable management-only scan progress; verification and activation remain absent.

`app/admin/lead-tag-backfill.tsx` provides the staged management backfill page at `/admin/lead-tag-backfill`.

`verifyLeadTagIndex` and `verifyLeadTagIndexPage` in `app/admin/lead-tags.server.ts` stage read-only discrepancy checks; no user-facing verification or readiness gate exists.

`verifyTagMembershipPage` and `advanceTagIndexVerification` in `app/admin/lead-tags.server.ts` stage reverse verification and durable two-pass progress.

`app/admin/lead-tag-backfill.tsx` stages management verification progress and restart controls alongside backfill.

`app/admin/lead-tag-backfill.tsx` stages check and reconcile controls for a known enquiry reference.

`findTagSourceIssues` and `retireOrphanTagMembership` in `app/admin/lead-tags.server.ts` support staged management discovery and repair; the backfill page exposes them.

`activateTagIndex` in `app/admin/lead-tags.server.ts` and `requireReadyTagIndex` in `app/admin/lead-tag-index.server.ts` stage activation and read preconditions.

`app/admin/tagged-leads.server.ts` stages scoped indexed tag queries. `app/admin/leads.tsx` and `app/admin/mobile-api.ts` integrate the filter; native `src/NativeWorkspace.tsx`, `src/mobile-api.ts`, and `src/lead-triage.ts` provide controls.

`app/admin/lead-tag-index.server.ts` stages index epoch writes/reads; `app/admin/tagged-leads.server.ts` stages segmented locked scans and final enquiry revalidation.

Native `src/manual-enquiry-draft.ts` stages account-bound secure draft persistence; `src/ManualLeadCreate.tsx` and `src/NativeWorkspace.tsx` integrate recovery and offline access.

## Appointment calendar file source

`app/admin/appointment-calendar.server.ts` generates scoped ICS content; `app/admin/appointment-calendar.ts` serves the web download. Native `src/AppointmentCalendar.tsx` and `src/appointment-calendar-file.ts` handle explicit opening and temporary-file cleanup. See [[Sessions/2026-12-06-calendar-invites]].

`app/admin/appointment-attendees.ts` contains standalone attendee validation; `scripts/appwrite-schema.mjs` declares an unapplied optional appointment attribute. Neither implements the attendee workflow yet. [[Sessions/2026-12-06-appointment-attendees]]

`app/admin/appointment-attendees.server.ts` owns scoped attendee saves; `appointment-attendees-form.tsx` is the web editor and native `src/AppointmentAttendees.tsx` is the mobile editor. [[Sessions/2026-12-06-appointment-attendees]]

`app/admin/appointment-week.server.ts` supplies scoped week queries; `app/admin/appointment-week.tsx` is the web view and native `src/AppointmentWeek.tsx` renders the same week navigation. [[Sessions/2026-12-06-weekly-calendar]]

`scripts/appwrite-schema.mjs` declares source-only appointment range indexes for the weekly schedule; target compatibility and index readiness are unverified. [[Sessions/2026-12-06-weekly-calendar]]

`app/admin/team-queues.server.ts` now avoids returning a cursor from a candidate whose enquiry moved out of scope; incomplete pages can carry an explicit signal. [[Sessions/2026-12-06-weekly-calendar]]

Native `src/TeamCalendar.tsx` renders the team-only week/detail path; `NativeWorkspace.tsx` isolates its session branch. `app/admin/appointment-week.server.ts` provides scoped detail projection. [[Sessions/2026-12-06-weekly-calendar]]

`app/admin/case-tracking.server.ts` owns scoped tracking persistence; `case-tracking.tsx` provides the web page and native `src/CaseTracking.tsx` the native editor. The optional collection is declared in `scripts/appwrite-schema.mjs`. [[Sessions/2026-12-06-case-tracking-details]]

Native `src/TeamCases.tsx` discovers scoped team applications and preserves hidden in-memory drafts during background access rechecks; `CaseTracking.tsx` uses separate team endpoints. [[Sessions/2026-12-06-case-tracking-details]]

`app/admin/case-followups.server.ts` provides scoped case task discovery; `case-followups.tsx` serves the web workflow and native `src/CaseFollowUps.tsx` the mobile workflow. `crm.server.ts` enforces case binding and duplicate move guards; `task-recurrence.server.ts` carries bindings to successors. [[Sessions/2026-12-06-case-followups]]

Team case follow-up detail and lifecycle use `app/admin/case-followups.server.ts`, `app/admin/mobile-api.ts`, and native `../Proconsulting-App/src/TeamCaseTask.tsx`; see [[Sessions/2026-12-06-case-followups]].

`app/admin/crm.server.ts` implements the staged coordinated application/task move; `app/admin/task-recurrence.server.ts` validates the updated recurrence journal. Operator recovery is documented in `deploy/CRM-DEPLOYMENT.md`. [[Sessions/2026-12-06-case-followups]]

`app/admin/message-templates.server.ts` and the `message_templates` definition in `scripts/appwrite-schema.mjs` stage reusable communication templates. [[Sessions/2026-12-06-communication-templates]]

Web routes `app/admin/message-templates.tsx` and `app/admin/lead-message-templates.tsx`, the mobile API and native `../Proconsulting-App/src/LeadMessageTemplates.tsx` stage management and scoped text discovery. [[Sessions/2026-12-06-communication-templates]]

`prepareMessageHandoff` in `app/admin/message-templates.server.ts` prepares encoded manual destinations; web `app/admin/lead-message-templates.tsx`, `app/admin/mobile-api.ts`, and native `../Proconsulting-App/src/LeadMessageTemplates.tsx` provide the user-triggered handoff. [[Sessions/2026-12-06-communication-templates]]

`app/admin/partners.server.ts`, `app/admin/partners.tsx`, `app/admin/work.tsx`, and native `../Proconsulting-App/src/ApplicationCreate.tsx` stage the partner directory and application selection. [[Sessions/2026-12-06-partner-directory]]

Partner name search spans `app/admin/partners.server.ts`, `app/admin/partners.tsx`, `app/admin/mobile-api.ts`, `scripts/appwrite-schema.mjs`, and native `../Proconsulting-App/src/ApplicationCreate.tsx`. [[Sessions/2026-12-06-partner-directory]]

`app/admin/case-checklists.server.ts`, `app/admin/checklist-templates.tsx`, `app/admin/application-checklist.tsx`, mobile API, and native `../Proconsulting-App/src/ApplicationChecklistTemplates.tsx` stage reusable application checklists. [[Sessions/2026-12-06-reusable-checklists]]

`app/admin/case-checklists.server.ts`, `app/admin/crm.server.ts`, `app/admin/application-checklist.tsx`, mobile API, and native `../Proconsulting-App/src/DocumentChecklistFollowUp.tsx` stage internal document follow-ups. [[Sessions/2026-12-06-document-followups]]

`app/admin/inactivity-review.server.ts`, `app/admin/inactivity-settings.tsx`, `scripts/intake-routing-worker.mjs`, mobile API and native `../Proconsulting-App/src/InactivitySettings.tsx` stage inactivity review policy, worker and health. [[Sessions/2026-12-06-inactivity-review]]

- `app/admin/next-action.ts` and `app/admin/next-action.server.ts` stage next-action classification and scoped exception storage; neither is connected to clients or enforcement yet. [[Sessions/2026-12-06-next-action]]

- `app/admin/lead-next-action.tsx` and native `src/LeadNextAction.tsx` stage the scoped web and native guidance interfaces. [[Sessions/2026-12-06-next-action]]

- `app/admin/next-action-review.tsx` and native `src/NextActionReview.tsx` stage the management legacy-review interface. [[Sessions/2026-12-06-next-action]]

- `app/admin/lead-appointments.tsx` stages enquiry-scoped booked appointment review for next-action remediation. [[Sessions/2026-12-06-next-action]]

- `app/admin/team-lead-followups.tsx` stages restricted-team enquiry follow-up review and completion/cancellation. [[Sessions/2026-12-06-next-action]]

- Native `src/AppointmentRepair.tsx` stages manager review and repair of stale appointment assignments. [[Sessions/2026-12-06-next-action]]

Web `app/admin/lead-appointments.tsx` contains the scoped appointment-review and draft-safe repair workflow; `tests/lead-appointments-guard.test.mjs` covers its synthetic interaction guards. [[Sessions/2026-12-06-next-action]]

Native `src/FollowUpHistory.tsx` displays per-page hidden-assignment guidance from the scoped mobile API; `tests/follow-up-history-assignment.test.mjs` covers its synthetic warning. [[Sessions/2026-12-06-next-action]]

`app/admin/next-action.server.ts` handles stale follow-up assignment repair; `app/admin/tasks.tsx` and `app/admin/mobile-api.ts` expose it, and native `src/TaskRepair.tsx` stages its mobile interface. [[Sessions/2026-12-06-next-action]]

`tests/task-assignment-repair-guard.test.mjs` covers synthetic web repair drafts; native `tests/task-repair-interaction.test.mjs` covers uncertainty and background handling. [[Sessions/2026-12-06-next-action]]

`app/admin/overdue-digest.server.ts` and `app/admin/overdue-digest.tsx` stage web digest preview; native `src/OverdueDigestPreview.tsx` stages the mobile preview. [[Sessions/2026-12-07-overdue-digest]]

`scripts/staff-digest-email.mjs` stages daily digest eligibility and delivery; `app/admin/digest-preference.server.ts` handles self-service consent and native `src/DigestEmailPreference.tsx` provides the mobile control. [[Sessions/2026-12-07-overdue-digest]]

`tests/digest-worker-cli.test.mjs` runs the actual digest email worker against isolated synthetic local storage and a fake provider. [[Sessions/2026-12-07-overdue-digest]]

`app/admin/staff-timezone.server.ts` and `app/admin/staff-timezone.tsx` stage account timezone settings; native `src/StaffTimezoneSettings.tsx` stages the mobile control. [[Sessions/2026-12-07-staff-timezone]]

`app/admin/staff-timezone-value.ts` validates stored zones; `app/admin/display-timezone.tsx` supplies per-request web display formatting. Native `src/staff-timezone-context.tsx` supplies account-scoped formatting. The account context also feeds `src/SavedAgenda.tsx`, `src/SavedApplications.tsx`, `src/AppointmentCreate.tsx`, `src/ContactProfile.tsx`, report and article recovery screens. [[Sessions/2026-12-07-staff-timezone]]

Native `src/refresh-session-timezone.ts` validates the optional workspace timezone profile against the active staff ID; `src/NativeWorkspace.tsx` persists it before applying. The team-only session does not call this workspace endpoint. [[Sessions/2026-12-07-staff-timezone]]

Native `src/use-team-timezone-refresh.ts` handles foreground timezone refresh for team-only sessions; `tests/team-timezone-refresh.test.mjs` exercises account changes, background, availability and revocation. [[Sessions/2026-12-07-staff-timezone]]

`app/admin/lost-reason-report.ts` classifies structured reason records; `reports.server.ts` scopes and limits aggregation; `lost-reason-page.tsx` and the `lost-reason-report` mobile endpoint expose it. Native `src/LostReasonReport.tsx` provides the gated view. [[Sessions/2026-12-07-lost-reasons]]

The mobile lost-reason endpoint accepts an explicitly gated team mode; `src/LostReasonReport.tsx` and the team workspace expose scoped counts when the team capability is present. [[Sessions/2026-12-07-lost-reasons]]

`app/admin/intake-leads.server.ts` owns bounded exact intake filtering; `leads.tsx` and `mobile-api.ts` expose the gated workflow. Native `src/NativeWorkspace.tsx`, `src/mobile-api.ts` and `src/lead-triage.ts` carry the filter. `scripts/appwrite-schema.mjs` declares the education profile intake index. [[Sessions/2026-12-07-intake-filter]]

`app/admin/intake-tag-match.server.ts` verifies tag membership and current intake for filtered bulk updates; `bulk-leads.server.ts`, `crm.server.ts` and `lead-routing.server.ts` apply the guard inside existing write locks. [[Sessions/2026-12-07-intake-filter]]

`app/admin/lead-view-filters.ts` validates saved criteria; `lead-views.server.ts` handles scoped compatibility and storage; `leads.tsx` and `mobile-api.ts` expose gated support. Native `src/saved-view-filters.ts` and `src/SavedLeadViews.tsx` preserve and apply the supported criteria. [[Sessions/2026-12-07-expanded-saved-views]]

Native `src/SavedLeadViews.tsx` uses short visible actions with descriptive accessibility labels; its isolated Android preview used synthetic data only. [[Sessions/2026-12-07-expanded-saved-views]]


## EspoCRM migration — 2026-12-07

Espo migration: `scripts/espo-lead-review.mjs` and `scripts/espo-lead-plan.mjs`; synthetic tests are in `tests/espo-lead-review.test.mjs` and `tests/espo-lead-plan.test.mjs`. See `docs/ESPO-LEAD-MIGRATION.md`.

Target comparison is implemented in `scripts/espo-target-review.mjs` with synthetic coverage in `tests/espo-target-review.test.mjs`.

Create-only migration prototype: `scripts/espo-lead-import.mjs`; synthetic tests: `tests/espo-lead-import.test.mjs`.

Staged import intent log: `scripts/espo-import-journal.mjs`; tests in `tests/espo-import-journal.test.mjs` and `tests/espo-profile.test.mjs`.

Migration entry points: `scripts/espo-import.mjs` and `scripts/espo-reconcile.mjs`; tests in `tests/espo-import-cli.test.mjs` and `tests/espo-reconcile.test.mjs`.

Import recovery inspection: `scripts/espo-inspect-journal.mjs`; local HTTP coverage: `tests/espo-http-integration.test.mjs`.

VPS operator handoff for the Espo migration: `docs/ESPO-VPS-HANDOFF.md`.

Source drift comparison: `scripts/espo-compare-exports.mjs`; synthetic tests: `tests/espo-compare-exports.test.mjs`.

Journal recovery inspection and lock-owner tests live in `scripts/espo-inspect-journal.mjs` and the `tests/espo-*journal*` and HTTP integration tests.

Native metadata recovery uses ArticleRecovery.tsx, ArticleLibrary.tsx and ArticleMetadataEditor.tsx in the mobile checkout; interaction tests cover loading and stale/session guards.

Native metadata recovery autosave: `useArticleMetadataRecovery.ts`; server support is in `app/admin/article-recovery.server.ts` and `app/admin/mobile-api.ts`.

- `app/admin/article-recovery.server.ts` and `app/admin/mobile-visual-blocks.server.ts`: version-checked private visual recovery and protected-block transformation.
- `/Users/fidaali/Proconsulting-App/src/useVisualArticleRecovery.ts`: native debounced visual recovery state, used by the block editor.

- `/Users/fidaali/Proconsulting-App/src/restore-visual-changes.ts`: checks and applies reviewed block changes to the currently loaded native editor view.

- `/Users/fidaali/Proconsulting-App/src/visual-form-draft.ts`: validates recovered insert, image, list, nested-item and table forms against the current blocks.

- `app/admin/reports.server.ts`, `app/admin/export.ts`, `app/admin/reports.tsx` and `app/admin/mobile-api.ts`: audited, bounded detailed lead-record export and web/mobile access.
- `/Users/fidaali/Proconsulting-App/src/IntakeReport.tsx`: explicit native confirmation and share handoff for the detailed CSV.

- `app/admin/mobile-api.ts`: saved-enquiry form issuance and version-checked offline follow-up creation endpoint.
- `/Users/fidaali/Proconsulting-App/src/queued-followup-creations.ts`, `saved-creation-forms.ts`, `sync-queued-creations.ts`, `SavedCreationForm.tsx` and `PendingCreations.tsx`: account-bound storage, validation, review and explicit sync.

- `app/admin/communication-review.server.ts`, `communication-review-domain.ts` and `communication-review.tsx`: scoped recorded-permission review and web screen.
- `/Users/fidaali/Proconsulting-App/src/CommunicationReview.tsx`: online native review and enquiry navigation.

- `app/admin/document-requests.server.ts` and `document-requests.tsx`: scoped manual document request logging and paged web history.
- `/Users/fidaali/Proconsulting-App/src/DocumentRequests.tsx`: native request form, history and unconfirmed-write recovery.

Document replacement source: `app/admin/document-version-store.server.ts`, `app/admin/document-versions.server.ts`, document domain/listing and web/mobile API; native `src/DocumentVersions.tsx` and `src/LeadDocuments.tsx`. Focused tests cover service, routes and native interaction.

Team queue incomplete-result disclosures reach `app/admin/tasks.tsx`, `app/admin/work.tsx`, and `app/admin/consultation-report.tsx`; the underlying bounded pagination is in `app/admin/team-queues.server.ts`.

Ghost featured normalization is in `scripts/ghost-featured.mjs`, used by `scripts/import-ghost.mjs`; synthetic import coverage is in `tests/ghost-featured.test.mjs`.

`scripts/compare-ghost-featured.mjs` produces a private, read-only comparison of source featured flags with imported posts; normalization and comparison live in `scripts/ghost-featured.mjs`.

Featured listing ordering is in `app/lib/public-content.server.ts`, opted into by the education and immigration blog routes. `tests/blog-render.test.mjs` covers synthetic pagination and failure cases.

Counselor availability: `app/admin/counselor-availability.ts`, `.server.ts`, `.tsx`, mobile API and native `src/CounselorAvailability.tsx`; `tests/counselor-availability.test.mjs` covers source validation and save.

Scoped booking availability is implemented in `app/admin/counselor-availability.server.ts`, `app/admin/work.tsx`, `app/admin/mobile-api.ts` and native `src/AppointmentCreate.tsx`.

Days-off settings use `app/admin/counselor-leave.tsx`, shared availability service/domain and mobile API; native controls are in `src/CounselorLeave.tsx`.

Reasoned booking overrides are handled by `app/admin/counselor-availability.server.ts`, appointment booking/operations and web/mobile clients.

`scripts/espo-reconcile.mjs` supports private detailed reconciliation and optional target claim inventory; tests are in `tests/espo-reconcile.test.mjs` and operator instructions in `docs/ESPO-LEAD-MIGRATION.md`.

Offline lead edits: `app/admin/crm.server.ts`, `app/admin/mobile-api.ts`, native `src/queued-lead-edits.ts`, `src/saved-lead-edit-forms.ts`, `src/SavedLeadEditForm.tsx`, `src/PendingLeadEdits.tsx`, `src/sync-queued-lead-edits.ts` and workspace/cache integration.

Native `src/LeadNextAction.tsx`, `src/AppointmentRepair.tsx`, `src/TaskRepair.tsx`, and `src/DuplicateReview.tsx` consume the shared staff timezone context for displayed operational timestamps. [[Sessions/2026-12-08-staff-timezone-continuation]]

`app/admin/permission-filter.server.ts` stages a default-off scoped communication-permission enquiry scan; it is not connected to client routes. [[Sessions/2026-12-08-permission-filter]]

Native `src/BulkLeadUpdates.tsx` provides manager bulk selection and confirmation; `app/admin/bulk-leads.server.ts` and `app/admin/mobile-api.ts` share the existing lead update policy. [[Sessions/2026-12-08-mobile-bulk-leads]]

`app/admin/routing-specialties.ts` validates and matches counselor criteria; `lead-routing.server.ts` persists them and applies them to shared routing. Native `src/RoutingSpecialties.tsx` exposes manager settings. [[Sessions/2026-12-08-routing-specialties]]

`app/admin/intake-language.ts` reads the optional original enquiry language for shared routing and communication preference initialization. [[Sessions/2026-12-08-intake-language]]

`scripts/espo-import.mjs` runs the source comparison before gated apply; `scripts/espo-compare-exports.mjs` compares complete private rows by source identity. [[Sessions/2026-12-08-espo-source-guard]]

`docs/HERMES-ESPO-RELEASE-PROMPT.md` is the paste-ready VPS handoff for the focused Espo status release; it distinguishes the public `main`, focused `espo-compat`, and broader staged `crm-workspace` branches. [[Sessions/2026-12-08-espo-source-guard]]

Personal consultation list: `app/admin/my-consultations.tsx`, shared `app/admin/consultations.server.ts`, and native `src/PersonalConsultations.tsx`. [[Sessions/2026-12-09-personal-consultations]]

Offline manual queue: native `src/queued-manual-enquiries.ts`, `src/sync-queued-manual-enquiries.ts`, `src/PendingManualEnquiries.tsx`; server `app/admin/manual-leads.server.ts` and `app/admin/mobile-api.ts`. [[Sessions/2026-12-09-offline-manual-queue]]

CSV mapping review: `app/admin/csv-review.server.ts`, `app/admin/csv-review.tsx`, `app/admin/csv-review-api.ts`, and native `src/CsvReview.tsx` / `src/csv-review-file.ts`. [[Sessions/2026-12-09-csv-review]]

CSV review target assessment reuses `scripts/espo-lead-import.mjs` and `scripts/espo-target-review.mjs`; their `.d.mts` declarations describe the server-side interfaces.

`scripts/csv-import-jobs.mjs` stages and reloads private hash-checked CSV job inputs; `tests/csv-import-jobs.test.mjs` covers persistence, permissions, invalid input and tampering.

`scripts/csv-import-worker.mjs` implements the disabled operator worker; `tests/csv-import-worker.test.mjs` covers single-run execution, revocation, uncertain writes and progress parsing.

`app/admin/csv-job-api.ts` handles authenticated same-origin execution requests; the mobile API shares the same service. `scripts/csv-import-worker.mjs --next` processes at most one valid queued job per invocation.

`scripts/csv-import-jobs.mjs` serializes job request and unrequested-job deletion; `scripts/espo-reconcile.mjs` supplies the read-only aggregate comparison exposed to authorized web/native clients.

`scripts/csv-import-inspection.mjs` adapts the existing Espo journal inspector to staged CSV jobs and checks local lock presence; tests include uncertain writes and incomplete journals.

`scripts/espo-recovery-evidence.mjs` creates a private, hash-bound aggregate inspection/reconciliation report; `tests/espo-recovery-evidence.test.mjs` covers confidentiality and exclusive file creation.

`scripts/csv-import-retention.mjs` implements explicit completed-job source retirement; `tests/csv-import-retention.test.mjs` exercises access, target changes, locks and interrupted removal.

`scripts/csv-import-retention.mjs` also inspects and supervises recovery of interrupted source retirement using ownership tokens; `tests/csv-import-retention.test.mjs` covers missing, changed and legacy evidence.

`scripts/espo-recover-confirmed.mjs` implements narrow supervised confirmed-write lock recovery; `tests/espo-recover-confirmed.test.mjs` covers eligibility, ownership changes, audit failure, ambiguous deletion and confirmation gates.

The legacy-named `scripts/espo-recover-confirmed.mjs` now supports explicitly acknowledged unconfirmed phases as well as confirmed writes; its original confirmed-only behavior remains the default.

`app/admin/stage-age.ts`, `stage-age.server.ts` and `stage-age-report.tsx` implement recorded stage entry analysis and scoped web reporting. The native `StageAgeReport.tsx` uses the authenticated mobile API.

`app/admin/reports.server.ts` provides cohort calculations and audited export; `cohort-conversion.tsx` and `cohort-conversion-export.ts` serve web. Native `CohortConversion.tsx` uses the mobile API.

`app/admin/application-cohorts.server.ts`, `application-cohorts.tsx` and `application-cohorts-export.ts` implement scoped case cohort calculations and audited aggregate export; native `ApplicationCohorts.tsx` uses the mobile API.

`app/admin/document-readiness.server.ts`, `document-readiness.tsx` and `document-readiness-export.ts` implement scoped checklist readiness and audited page export. Native `DocumentReadiness.tsx` uses the mobile API.

- `app/lib/intake-attribution.ts` and `app/components/IntakeAttributionChoice.tsx` implement the optional current-page campaign choice used by public enquiry forms. [[Sessions/2026-12-09-intake-attribution]]

- `app/admin/activity-change.ts` validates the completed lead audit differences displayed in scoped enquiry timelines. [[Sessions/2026-12-09-lead-timeline-changes]]

- Native `src/Pipeline.tsx` and `src/app/pipeline.tsx` implement the mobile stage pipeline using the existing lead list API. [[Sessions/2026-12-09-mobile-pipeline]]

- Native `src/OfflinePipeline.tsx` renders the saved subset and delegates eligible actions to existing encrypted offline forms. [[Sessions/2026-12-09-mobile-pipeline]]

- `app/admin/activity-history.tsx` and native `src/ActivityHistory.tsx` provide scoped older activity browsing through the shared history service. [[Sessions/2026-12-09-activity-history]]

- `app/admin/lost-reason-export.ts` exposes the audited aggregate lost-reason CSV service to the web report. [[Sessions/2026-12-09-lost-reason-export]]

- `scripts/csv-import-jobs.mjs` provides creator-scoped job ownership and optional stable staging identities used by the web/native CSV review workflow. [[Sessions/2026-12-09-csv-stage-recovery]]

- `app/admin/csv-stage-references.ts` and native `src/csv-stage-references.ts` manage local account-bound opaque staging IDs, without CSV content. [[Sessions/2026-12-09-csv-stage-recovery]]

- `app/admin/csv-discovery-api.ts` exposes gated, creator-scoped server job-reference discovery. [[Sessions/2026-12-09-csv-stage-recovery]]

CSV deletion recovery is in `scripts/csv-import-jobs.mjs`, `app/admin/csv-review.server.ts`, the CSV job API and web/mobile CSV review screens; synthetic recovery tests are in `tests/csv-deletion-recovery.test.mjs`. [[Sessions/2026-12-09-csv-deletion-recovery]]

`scripts/ghost-featured.mjs` builds the private historical featured comparison; valid unique target matches include a target article ID and version for manual review. [[Sessions/2026-12-08-ghost-featured]]

`app/admin/blog-edit.tsx` and native `src/ArticleFeatured.tsx` expose the current version and explicit featured choice for reviewed reconciliation. [[Sessions/2026-12-08-ghost-featured]]

Native `src/ArticleVisualEditor.tsx` and `src/visual-form-draft.ts` hold and validate unfinished link addresses within private visual recovery. [[Sessions/2026-12-08-visual-recovery]]

CSV staging-intent inspection/recovery lives in `scripts/csv-import-jobs.mjs`, CSV review service/API and web/native review clients; synthetic checks include `tests/csv-stage-intent-recovery.test.mjs`. [[Sessions/2026-12-09-csv-stage-recovery]]

`src/CustomFieldSettings.tsx` in the mobile checkout and the `custom-field-settings` mobile API expose existing versioned custom-field definition management. [[Sessions/2026-12-09-mobile-custom-field-settings]]

The mobile checkout's `src/Finance.tsx` and the `finance-month-export` / `finance-year-export` mobile API routes implement gated native finance CSV sharing. [[Sessions/2026-12-09-mobile-finance-readiness]]

`app/admin/finance.server.ts`, Finance web loaders and mobile API perform owner rechecks; native `src/Finance.tsx` revalidates after backgrounding. [[Sessions/2026-12-09-finance-access-continuity]]

Native `src/finance-dates.ts` supplies bounded month navigation and device-local date formatting to `src/Finance.tsx`. [[Sessions/2026-12-09-finance-month-workflow]]

Native `src/finance-draft.ts` and `src/SavedFinanceDraft.tsx` store and review the owner expense draft; `src/Finance.tsx` exposes it, and the mobile API advertises the default-off capability. [[Sessions/2026-12-10-finance-device-draft]]

`app/admin/finance.server.ts` and the `finance-filtered-export` mobile API apply validated Finance filters; native `src/Finance.tsx` confirms and shares the result. [[Sessions/2026-12-10-finance-filtered-export]]

- Finance draft status: `app/admin/finance.server.ts`, `app/admin/mobile-api.ts`, native `src/SavedFinanceDraft.tsx` and `src/mobile-api.ts`.

Personal consultation summary: `app/admin/consultations.server.ts`, `app/admin/my-consultations.tsx`, `app/admin/mobile-api.ts`, and native `src/PersonalConsultations.tsx`.

Blog video: `app/lib/article-video.mjs`, `app/lib/article-html.ts`, `app/admin/rich-editor.tsx`, `app/admin/mobile-article-blocks.server.ts`, and `tests/article-video.test.mjs`.

Native video authoring also uses `app/admin/mobile-visual-blocks.server.ts`, `app/admin/mobile-api.ts`, native `src/ArticleVisualEditor.tsx` and `src/visual-form-draft.ts`.

Personal summary export uses `app/admin/consultations.server.ts`, `app/admin/my-consultations.tsx`, `app/admin/mobile-api.ts`, and native `src/PersonalConsultations.tsx`.

Native source outside this checkout: `src/OfflineEnquiry.tsx` handles the explicit read-only snapshot flow and `src/offline-enquiry.ts` validates and stores it. [[Sessions/2026-12-10-offline-enquiry-snapshot]]

Native `src/finance-preparation.ts` stores and consumes the one-use blank offline expense form; `src/Finance.tsx` connects it to the existing device-draft editor. [[Sessions/2026-12-10-mobile-finance-offline-preparation]]

Native `src/finance-draft.ts` owns the bounded encrypted expense-draft queue and legacy single-draft reader; `src/Finance.tsx` selects drafts for the shared editor. [[Sessions/2026-12-10-mobile-finance-draft-queue]]

- `app/admin/document-expiry-review.server.ts` and `app/admin/document-expiry-review.tsx`: scoped expiry query and web review; `app/admin/mobile-api.ts` exposes its separately gated mobile route. Native implementation is `DocumentExpiryReview.tsx` in the separate mobile repository. [[Sessions/2026-12-10-document-expiry-review]]

- Expiry team access uses `app/admin/document-expiry-review.server.ts`, `app/admin/leads.tsx` and `app/admin/mobile-api.ts`; the separate native checkout supplies a read-only team queue in `src/DocumentExpiryReview.tsx` and `src/NativeWorkspace.tsx`. [[Sessions/2026-12-10-document-expiry-review]]

- `app/admin/documents.server.ts` applies the guarded team expiry metadata mutation; `app/admin/mobile-api.ts` provides its separately gated endpoint. Native draft and update controls are in the separate mobile checkout's `src/DocumentExpiryReview.tsx`. [[Sessions/2026-12-10-document-expiry-review]]

Document-expiry shared-lock regression uses `tests/document-expiry-race.test.mjs` and `tests/helpers/document-expiry-race-child.mjs`; its HTTP storage is synthetic, not an Appwrite integration test. [[Sessions/2026-12-10-document-expiry-review]]

Native team expiry preview is implemented in `../Proconsulting-App/src/TeamExpiryPreview.tsx` and the existing native `document-preview.ts` helper; server download checks are in `app/admin/documents.server.ts` and `app/admin/mobile-api.ts`. [[Sessions/2026-12-10-document-expiry-review]]

Native duplicate field comparison uses `app/admin/mobile-api.ts` and the mobile repository's `src/DuplicateReview.tsx` and `src/mobile-api.ts`; the shared web comparison remains in `app/admin/crm.server.ts` and `app/admin/duplicate-review.tsx`. [[Sessions/2026-12-11-duplicate-field-comparison]]

Duplicate-to-contact draft handoff uses the native `ContactEnquiries.tsx`, `DuplicateReview.tsx`, and `SharedContact.tsx`; the web handoff uses `app/admin/duplicate-review.tsx`. [[Sessions/2026-12-11-duplicate-field-comparison]]

Assignment timestamps use `app/admin/crm.server.ts`, `manual-leads.server.ts`, `lead-claim.server.ts`, `lead.tsx`, `mobile-api.ts` and `scripts/appwrite-schema.mjs`; native display is in the mobile repository's `src/ContactProfile.tsx`. [[Sessions/2026-12-11-assignment-timestamp]]

Handoff inspection source: `app/admin/handoff-inspection.server.ts` validates and scans; `app/admin/handoff-inspection.tsx` provides the gated web view; `tests/handoff-inspection.test.mjs` covers synthetic scope and bounds. [[Sessions/2026-12-11-handoff-reconciliation]]

Native handoff inspection: `src/HandoffInspection.tsx` and the mobile API client live in the separate native checkout; the gated HTTP adapter is `app/admin/mobile-api.ts`. [[Sessions/2026-12-11-handoff-reconciliation]]

`scripts/handoff-repair.mjs` contains the disabled supervised operator repair; `tests/handoff-repair.test.mjs` covers synthetic stale, uncertain and exclusion cases. [[Sessions/2026-12-11-handoff-reconciliation]]

`scripts/handoff-repair.mjs` also contains disabled original-handoff audit review closure; `tests/handoff-repair.test.mjs` covers synthetic scan, conflict and uncertain acknowledgement behavior. [[Sessions/2026-12-11-handoff-reconciliation]]

## Web shell redesign in progress

`app/admin/layout.tsx` owns the responsive navigation disclosure and skip link. `app/admin/login.tsx` and `app/admin/admin.css` contain the staged W1 sign-in and shell presentation. See [[Web UI Redesign#W1 continued checkpoint]] for verification limits.

`tests/overview-redesign.test.mjs` and `tests/workspace-shell-redesign.test.mjs` exercise synthetic W1 role and navigation behaviour. Visual inspection remains pending.

`tests/login-redesign.test.mjs` checks sign-in labels, autocomplete, errors and setup-unavailable presentation.

`app/admin/payment-references.tsx` and native `src/PaymentReferences.tsx` present bounded read-only payment and audit evidence. `tests/payment-inspection-ui.test.mjs` and the native payment screen tests cover its display and frozen-write behaviour.

W1 shell navigation groups and contextual area labels are in `app/admin/layout.tsx`; scoped presentation is in `app/admin/admin.css`. Role and navigation tests are in `tests/workspace-shell-redesign.test.mjs`.

`app/admin/finance.server.ts`, `finance.tsx`, `finance-year.tsx`, `mobile-api.ts` and `scripts/appwrite-schema.mjs` contain the staged PKR currency boundary. `deploy/FINANCE-PKR.md` records rollout dependencies.


14 December · `app/admin/payment-reference.server.ts` verifies and records the gated review, `app/admin/payment-references.tsx` and `app/admin/mobile-api.ts` expose it, and `../Proconsulting-App/src/PaymentReferences.tsx` provides the native control. `tests/payment-review-ack.test.mjs` and `tests/payment-review-web.test.mjs` cover synthetic service and web action behavior.


14 December · Payment device comparison spans `app/admin/payment-reference.server.ts`, `app/admin/mobile-api.ts`, and `../Proconsulting-App/src/PaymentReferences.tsx`; synthetic service/API/client tests cover the capability.

Mobile saved-agenda location: `app/admin/mobile-api.ts` conditionally projects the existing location field, while the native `src/mobile-api.ts`, `src/offline-cache.ts`, `src/saved-agenda-search.ts` and `src/SavedAgenda.tsx` request, validate, search and display it. [[Sessions/2026-12-15-offline-agenda-location]]

Mobile `src/daily-work.ts` builds the Today timeline, `src/TodayAction.tsx` renders an accessible work row, and `src/NativeWorkspace.tsx` connects its existing online/offline routes. [[Sessions/2026-12-15-mobile-today-timeline]]

Mobile `src/WorkspaceNavigation.tsx` owns the role-filtered tab bar, restricted team choices and capability fallback; `src/NativeWorkspace.tsx` retains session, route and draft guards. [[Sessions/2026-12-15-mobile-shell]]

Mobile `src/TodaySummary.tsx` presents the scoped overdue count and review action; `src/daily-work.ts` retains meetings outside the visible timeline preview. [[Sessions/2026-12-15-mobile-today-compact]]

Mobile `src/finance-offline-summary.ts` validates and stores owner-bound expense previews; `src/Finance.tsx` provides explicit confirmation, review and snapshot removal. [[Sessions/2026-12-15-offline-finance-expenses]]

Mobile `src/Finance.tsx` presents the M005 loaded-period summary and expense ledger; per-expense actions, filters and server-backed mutation paths remain in the same component. [[Sessions/2026-12-15-mobile-finance-ledger]]

## 15 December 2026 · Mobile dashboard review

| Entry | Purpose |
| --- | --- |
| [[Design/Mobile Dashboard Execution]] | Current visual and interaction rules, source mapping for the layout and 34 Expo routes, D1–D7 task sheets and acceptance boundaries. |
| [Interactive review](Design/Mobile-dashboard-preview.html) | Standalone local prototype with embedded assets, fictional workflows, theme choices, a brief intro and tab loading examples. |
| [Illustrated walkthrough](Design/output/pdf/Mobile-dashboard-review.pdf) | Fifteen bookmarked pages with historical synthetic Android comparisons, proposed screens, evidence and icon notices. |
| [[Sessions/2026-12-15-mobile-dashboard-review]] | Scope, measured results, earlier native draft interruption and next file. |
| `../Proconsulting-App/src/Finance.tsx` and `../Proconsulting-App/src/SavedFinanceDraft.tsx` | Owner expense entry, local drafts, retry and offline recovery in the separate Expo checkout. |
| [[Sessions/2026-12-15-mobile-baseline]] | Earlier source results and observations only. |
| [[History/Checkpoint reference]] and [[History/Feature evidence through 2026-12-15]] | Prior risks, external observations, feature results and unresolved gates. |
| `docs/MOBILE-CRM-REDESIGN-PLAN.md` and `context-vault/Mobile UI Redesign.md` | Short links for earlier bookmarks. Neither holds an alternate plan. |
| `../Proconsulting-App/context-vault/Session Wall.md` | Native link to the single CRM handoff. Earlier builds are recorded in the native `Build history.md`. |
| `../Proconsulting-App/src/ui/` and `assets/dashboard/` | Theme, opening, navigation, progress, rows, case and finance components, local art and licence. |
| `src/TodayAgenda.tsx`, `daily-work.ts` and `NativeWorkspace.tsx` in the mobile checkout | Timeline, staff date labels, selected detail and return state. |
| `use-saved-tasks.ts`, `saved-task-status.ts`, `queued-followups.ts`, `SavedFollowUpForm.tsx`, `PendingFollowUps.tsx` | Scoped device storage, list status and explicit review. See `tests/saved-task-roundtrip.test.mjs`. |
| `WorkloadReport.tsx`, `LeadAssignment.tsx`, `Pipeline.tsx`, `ConsultationReport.tsx` and `PersonalConsultations.tsx` | Scoped enquiries, ownership preview and historical credit. |
| `../Proconsulting-App/docs/MOBILE-1.0.5.md` | Local release files, signing and device gates. |

## Consultation verification and document requests · 15 December 2026

| Scope | Files |
|---|---|
| Consultation review, access and receipt | `app/admin/consultations.tsx`, `consultations.server.ts`, `consultation-report.tsx` and `mobile-api.ts` in the same directory |
| Web document email | `app/routes.ts` and `app/admin/application-checklist.tsx`, `case-checklists.server.ts`, `document-email-panel.tsx`, `document-email.ts` and `document-email.server.ts` |
| Delivery | `scripts/document-email.mjs` and its `.d.mts` declaration, `scripts/appwrite-schema.mjs`, `email-outbox.mjs` and `email-worker.mjs`, `app/admin/email-delivery.server.ts` and `email-delivery.tsx` |
| CRM tests | `tests/consultation-form.test.mjs`, `consultations.test.mjs`, `manual-leads.test.mjs`, `mobile-api.test.mjs`, `document-email.test.mjs`, `document-email-web.test.mjs` |
| Native sibling | `src/NativeWorkspace.tsx`, `Consultations.tsx`, `consultation-attempt.ts`, `ConsultationReport.tsx`, `PersonalConsultations.tsx`, `ApplicationChecklistTemplates.tsx`, `DocumentEmail.tsx` and `mobile-api.ts`. See [[Sessions/2026-12-15-mobile-implementation]]. |

## Daily work · 16 December 2026

- `app/admin/work-navigation.ts` supports `appointment-week.tsx`, `notifications.tsx`, `task-detail.tsx` and `work.tsx`. `case-progress-fields.tsx` and `task-action-form.tsx` show the consequences of time and stage changes.
- `app/admin/escalation-directory.server.ts` supplies paged staff reads. `escalation-editor.tsx` participates in the existing settings action. See `tests/work-navigation.test.mjs` and `tests/task-escalation.test.mjs`.
- The mobile sibling adds `src/daily-operations.ts` and `tests/daily-operations.test.mjs`. [[Sessions/2026-12-15-mobile-implementation#Daily work and reminders]] records the connection to the workspace.

## Management reports and message review · 16 December 2026

- `app/admin/deadline-scope.ts`, `reports.server.ts`, `task-deadline-report.tsx`, `task-deadline-entries.tsx` and `lead.tsx` anchor the drill-down. The mobile API exposes the same reference and reporting scope.
- `app/admin/message-fields.ts`, both message template routes, the template service and `scripts/appwrite-schema.mjs` own field resolution and manual handoff. `tests/message-fields.test.mjs` and the integration tests cover validation and access.
- The native sibling uses `src/ui/Management.tsx`, `src/message-fields.ts` and `tests/management-flows.test.mjs` for report coverage, protected sharing, review and access changes.

## Paired review and article publishing · 16 December

| File group | Responsibility |
| --- | --- |
| `app/admin/publication.ts`, `blog-edit.tsx`, `blogs.tsx`, `content.server.ts` | Publication labels, transitions, date validation, editorial hints and review writes. |
| `app/admin/mobile-api.ts`, `mobile-content.server.ts`, `mobile-article-blocks.server.ts` | Guarded editor review, proposed blocks and preview without a write. |
| `app/admin/office-date.ts` and monthly, annual, CSV and mobile Finance loaders | Default periods in the Karachi office time zone. |
| `scripts/open-paired-preview.mjs`, `scripts/check-paired-preview.mjs`, `tests/helpers/paired-preview.mjs`, `preview-appwrite.mjs`, `workspace-records.mjs` and `cms-preview.mjs` | Local launcher, synthetic store, isolated web service and direct native client checks. See [instructions](../docs/PAIRED-PREVIEW.md). |
| `../Proconsulting-App/scripts/` and sibling `src/ArticleVisualReview.tsx`, `src/ui/Studio.tsx`, `src/PendingWork.tsx`, `src/pending-work.ts` and `src/ui/use-queue-lifecycle.ts` | Native test launchers, editorial flow and account-scoped device review. |

## D7 workspace access · 17 December

| Path | What to inspect |
| --- | --- |
| `app/admin/mobile-api.ts` | Workspace viewer fields, second staff check after assembling records and existing identity route. |
| `tests/mobile-api.test.mjs` | Role change during a read, denied response and viewer fields for counsellor and editor. |
| `scripts/check-paired-preview.mjs` | Direct client checks for mismatched staff ID or role and a content-only workspace. |
| [Paired preview](../docs/PAIRED-PREVIEW.md) and [deployment guide](../deploy/CRM-DEPLOYMENT.md) | Saved workspace removal, cold reopen, account switching and pilot prerequisites. |

## Android recovery checks · 17 December

- `tests/helpers/paired-preview.mjs` owns the local role chooser, connection controls and one-use response failures. `tests/helpers/workspace-records.mjs` supplies the Administrator profile. `tests/paired-reporting.test.mjs` and `scripts/check-paired-preview.mjs` cover safe selection and recovery.
- In `../Proconsulting-App/src/`, `workspace-access.ts` and `workspace-removal.ts` supply the rules used by `NativeWorkspace.tsx` and `offline-cache.ts`. The queue synchronizers check role and identity. `tests/native-container-text.test.mjs` checks native container children. See [the paired guide](../docs/PAIRED-PREVIEW.md).
