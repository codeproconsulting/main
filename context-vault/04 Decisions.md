---
tags: [architecture, decisions]
updated: 2027-01-01
---
# Decisions

## 1 January 2027 · Use the frozen candidate and a separate import host

Reuse the independently verified build. The copyable verifier contains no pipe operators. An exact match permits reporting readiness only. Fida manages Hostinger backups independently. Leave provider operations with Fida. Journal reconciliation concerns the old importer and its two locks. It still requires Hermes to confirm exclusive, drained access for the Mac.

Protect the old import evidence. Bind each later receipt to its specific database and ordered history, including corrections that revert at the same timestamp. Prefer bounded supervised batches and explicit handback. Keep raw previews and approval values off the web server. The optional [migration panel](../docs/ESPO-CATCHUP.md#read-only-migration-report) consumes an aggregate only.

## 31 December · Existing PM2 release and writer coordination

Use the exact `286c3663` application as the base. The existing delivery controller and private mirror were absent. A separate approved builder can use a verified export and signed tools. Keep the old rollback, its four local documentation changes and all historical runtime paths private. Only the administrator can approve a signer, build account, release and traffic change. A key registered for Git access does not establish signing trust.

The user designated Hermes to coordinate all writers with the VPS administrator. The Mac remains the sole migration operator. Keep Espo available until the final readback and an agreed cutoff. No timed proposal by itself authorises a lock change. See [[06 Deployment#Serving CRM and isolated reader]].

## 30 December · Preserve corrections and distinct enquiries

Earlier CRM revisions include a private runtime path. Do not branch, check out, deploy or archive the entire older tree. Build a new candidate from an explicit list of application paths, validate all resulting files against the verified manifest, and stop on drift. Preserve upstream fixes, live configuration and human changes. The confirmed base determines the scope of the update.

Use visible dates to prioritise enquiries with recorded answers. The current page order is reversible. A delegated task, a meeting or a case may exist elsewhere. Exclude incomplete task scans, closed and duplicate records, unassigned leads, reminders and current tasks from the undated prompt. Never turn a response slot into a scheduled or completed task. Hide live counts on cached Staff lists.

Read all reviewed fields even if timestamps match. Compare the unfiltered source count before saving. A blank cell can indicate restricted access even when list and detail agree. Flag previously filled cells that become blank for review and preserve the preceding snapshot.

[[Sessions/2026-12-30-espo-catchup]] separates imported answers from dated tasks. Preserve line breaks, gaps, original field numbers, edited and cleared wording. Use Espo IDs for identity even where contact details repeat. Reject backward snapshots, owners that conflict with known IDs, unresolved opt-outs, missing historical confirmations and contradictory CRM changes. Keep the initial fingerprint valid for prior journal checks. A lost response needs an independent read, full comparison, verified maintenance and an explicit decision. Preserve the journal and any marker. Only an exact Appwrite missing-document or missing-row result counts as absence. Never infer consent or completion from a response.

[[Sessions/2026-12-30-studio-review]] · Preserve each role’s starting screen. Show an incomplete count as unavailable. Restore as a new version without moving the URL, schedule or publication state. Require a successful preview before inserting a public image from the picker. Preserve withdrawal for already public images. Stop on uncertain writes.

## 30 December · Evidence of email delivery

Keep Resend acceptance separate from delivery to a receiving mail server. Neither proves the message was read. A later complaint or bounce must remain visible even after delivery. A suppressed attempt is an outbox decision. Filter uncertain and failed attempts together for investigation without offering a retry action. Withhold unverified history or totals, including duplicate provider references across different pages. See [[Sessions/2026-12-30-delivery-report]].

## 30 December · What counts as money and work

- Reserve finance for the existing owner role. An administrator can compare team activity without being granted access to cash or expense records. Current workload and work logged within a period answer different questions.
- Use PKR by default for new office finance. Do not reclassify GBP or missing-unit history. Resolve incompatible months separately before the switch.
- Cash is cumulative. A transfer has a date, amount and optional note. Several transfers in a month are valid. Correct by reasoned void and replacement. A monthly target is optional. A receipt can be attached after recording an expense.
- Use one expense per advertising bill. Campaign rows allocate its total and never count as additional costs. Count a combined Europe campaign separately from country-specific campaigns. Compute group CPL from totals and keep a platform-reported cost distinct. Missing counts never become zero.
- [[Sessions/2026-12-30-ceo-dashboard]] and [[Design/Mobile Dashboard Execution]] govern the first tab. Previous mock-ups remain historical evidence.

29 December · [[Sessions/2026-12-29-cohort-readiness]] counts an enquiry once across linked applications. Only confirmed current education enrolment overrides an unknown outcome. Case-stage totals count individual cases. No checklist or more than 100 documents leaves requirements unassessed.

29 December · [[Sessions/2026-12-29-workload-return]] uses the latest scoped rows on return, with a selection marker only when the record is still present. Last edit, last contact and recorded stage start represent separate facts. Retain a single 24-hour cutoff for edit-age comparisons. Unknown stage history never becomes a zero-day observation.

29 December · Use UTC enquiry creation dates for comparable windows. Count current Lost status separately from a historical loss event. Include uncertain dates only in the explicit all-dates view. Show unknown evidence separately from bad timing and missing reasons. Bind new aggregate shares to a reviewed result while keeping installed clients compatible. See [[Sessions/2026-12-29-operational-reports|Operational reports]].

29 December · Keep recorded credit stable when a lead changes owner. Display personal and team results under current enquiry access. On opening a report row use the session ID and lead ID together. A missing match must never be replaced by another consultation with the same country or date. Query strings hold bounded filters and references only. A summary covers the selected period, while a list may cover one page. See [[Sessions/2026-12-29-consultation-return]].

## Case identity and backwards compatibility · 29 December

Use the case reference with the enquiry, course and intake to distinguish parallel applications. Keep progress, reminder review, tracking, checklist and task mutations separate. A next-action note never schedules a task. Staff opens one tool at a time. Discard confirmation protects edits, and failed acknowledgements require reconciliation. A saved agenda has no live write controls.

Use `caseList=1` for the new query contract and leave unflagged requests unchanged. Deadline views use Pakistan calendar boundaries. Staff text search stays on the page and out of URLs. An unsupported stage index permits a limited personal agenda read using the older deadline query. A denied scope never triggers that fallback. See [[Sessions/2026-12-28-application-deadlines]].

28 December · [[Sessions/2026-12-28-appointment-agenda]] treats the end of a meeting as the time boundary so an active appointment does not vanish. All records stays available for cancelled bookings and older readers. A saved edit triggers a separate read. Recovery from a failed read must never submit the booking again.

## Overdue is a live preview · 28 December

[[Sessions/2026-12-28-overdue-preview]] keeps personal overdue work separate from inbox acknowledgement and email delivery. Only the page and selected task travel back from detail. Refresh the permitted rows on return and explain a missing task. A skipped or inaccessible page must still offer further pages. A delayed read must not replace a different page.

## Reminder search and acknowledgement · 28 December

Unread filtering is page-local. An explicit action searches older pages. This keeps an ordinary inbox load bounded and does not imply that an empty visible page is the end. Staff retains a stack of visited cursors. A search jump counts as one visit. Do not label visits with a page number that skips hidden pages. Save confirmation and the next read are independent. A failed refresh never causes an automatic write. See [[Sessions/2026-12-28-reminder-inbox]].

## Follow-up return and drafts · 28 December

Keep a validated task scope instead of accepting arbitrary destinations. Do not carry names, contact searches or unsaved text in storage or links. An expired window renews on page one. If a task moves, announce the change instead of selecting a different task. Web outcome and delegation forms prevent competing writes while one has a draft. A separate Staff read after confirmation can be retried safely. See [[Sessions/2026-12-28-follow-up-return]].

## Task totals are scoped · 26 December

Keep the same cutoff across date-filtered pages so tasks do not move between windows solely because the user read another page. Refresh starts a new window. Reject an expired or missing cutoff on later pages and start again on the first page. Recheck permissions even when the clock stays fixed.

Do not use the stored assignee field alone to count a counsellor's work. A record can still reference them after a handoff. Recheck the parent or a current delegation. Check up to 1,000 matching tasks and label every partial count as a minimum. Keep the raw count out of the response. Manager queries use the same predicates as their full queue. The feature follows the existing date-filter switch and preserves older service and offline behaviour. See [[Sessions/2026-12-26-follow-up-totals]].

## 26 December · Keep a manual date independent of its tasks

[[Sessions/2026-12-26-enquiry-reminders|Enquiry reminders]] preserves existing dates without manufacturing tasks, reconstructing history or merging two items that happen to share a due time. Require a reason and fresh version for a change, including clearing. Never copy an in-memory search into saved device storage or extend a saved deadline. Scope counts on the server so a long queue does not look complete after one page.

## Require the production branch result · 26 December

[[Changes/2026-12-26]] · The same CRM revision produced different browser results on the workspace and production branches. Keep the release blocked when its own verification fails. Retain the visible active-view and scroll-position assertions. Check the client and router state before inspecting results. The hosted error annotation reports the test file, available source line, failure category and optional step number without embedding form content, URLs or raw exceptions. A failed check still exits unsuccessfully.

## Separate production branches and private runtime data

[[Sessions/2026-12-23-push-deploy]] · Keep public pages and the dashboard independently deployable. An ordinary workspace push cannot deploy. GitHub signs a short request for an exact service and revision. Keep private application configuration, customer storage, application package signing and all import actions outside delivery. A release never updates its own installed controller. Old in-place scripts now refuse to change the host.

The first preparation command uses the same permissions as automatic releases, even in a private operator shell. Keep read access to immutable assets separate from private records, settings and delivery state. A private login or owner view with public marketing tags or cacheable HTML must fail its health check.

A previously tracked public-site data file was present in Git history. Protect the real original separately, remove the file from the new revisions and ignore runtime storage. Preserve a local rollback reference to the old public commit. Do not republish it as an extra remote tag. A separate owner-led review must address earlier history and copies. The original website fallback must reject writes after moving the authoritative file.

## A contact match requires a decision

[[Sessions/2026-12-22-enquiry-review]] · Shared phone numbers and emails are common. An exact match is a reason to check earlier cases. Staff can explicitly start another enquiry. No automatic merging, reassignment, updates to existing profiles or blanket uniqueness constraint. Offline sync holds possible matches for individual review.

Reuse the original submission reference when the result is uncertain. A retry of an existing case must match its original details. Two separate submissions for the same phone can represent different cases. A contact check cannot establish identity or guarantee uniqueness.

## Private shortcuts preserve applied criteria · 22 December

Keep the existing staff and filter keys. Use an optional label and compute revisions from the stored row. A rename cannot change its filters. Confirm removal, keep the applied results and reject a stale change. When a required filter or assignee is unavailable, explain why instead of broadening the search. [[Sessions/2026-12-22-private-views]]

## 22 December · One task per selected enquiry

Keep existing tasks, manual dates and historical outcomes intact. Make the intended PKT time, reminder settings, recipients and exclusions visible before confirmation. A batch can succeed for some enquiries. Show each outcome and stop after an uncertain response. Keep schedule capability independent from bulk editing and preserve older client payloads. See [[Sessions/2026-12-22-selected-follow-ups]].

## 22 December · Keep searches private and approvals specific

Use a short-lived, access-scoped return position, intentional read-only requery and a clear moved-record message. Never put private searches in history or save edits as part of a return. Use the reviewed page only and omit unchanged records. Pause after uncertain outcomes instead of resubmitting a selection. Keep older mobile contracts additive.

## Direct lead sheet · 21 December

Detect the exact seven-column format without inventing a historical Espo identity, owner, follow-up or source date. Keep local phone digits and flag uncertain numbering. Require a new check after changing the file or defaults. Block both sides of a repeated contact. Never overwrite a counsellor edit on replay. Keep the original qualification separate from any reviewed education record. The device holds a temporary copy of a selection and rechecks access after the Android picker returns.

## Espo arrival bridge · 21 December

Use the dedicated read-only API and two bounded identity scans for the temporary transition. This catches missed arrivals after downtime. Webhook delivery alone cannot backfill historical gaps. Keep those gaps separate, count version changes and leave edited target leads alone. Use [the bridge procedure](../docs/ESPO-ONGOING-SYNC.md).

## 21 December · Distinguish imported history, notes and tasks

Keep button text and its icon together. Use a full row, a short visible label or a compact selector before reducing type. Preserve the accessible label and allow content such as long notes and names to reflow. The original business value stays intact even when both Converted spellings share one filter.

The working implementation preserves source numbering, empty gaps, repeated levels and line breaks. It does not infer a date, task completion or reminder from imported text. New contact notes reuse the existing activity record. Scheduling another task uses a fresh submission identity, while retrying the same unconfirmed action reuses its original identity. [[01 Architecture#Follow-ups and Staff restart · 21 December]] describes the local contract. The server now blocks a new follow-up on a marked duplicate and can acknowledge an exact prior retry. See [[07 Data and Permissions#Staff follow-up access · 21 December]].

## 17 December · Preserve installed Staff clients

Serve compatible API changes on the existing versioned routes. Compatible JavaScript and assets may use a separately approved Android update. New native requirements need a higher signed APK and compatible runtime. Preserve package and signer. Never instruct staff to uninstall to fix a conflict. A pinned private installer makes the current APK retrievable after the hosted link expires. Staff sign in separately in a browser. The light login retains the original logo in every workspace appearance. See [[Changes/2026-12-17#Signed Staff and light sign-in]].

## ADR-001: Same codebase, separate website and CRM processes

**Accepted:** 2026-10-29. Use one React Router build with loopback ports 3000 and 3001 and hostname routing at the VPS edge. This preserves the public site and allows independent process restarts. Shared build, VPS, and backend still create shared failure domains.

## ADR-002: CRM hostname

**Accepted by user:** `crm.proconsulting.uk`. Appwrite remains `appwrite.proconsulting.uk`; its API endpoint ends in `/v1`. The React Router dashboard path is `/admin`, with a redirect from the CRM hostname root. No Nginx path rewrite is needed.

## ADR-003: Server authorization for all staff data

The previous shared-password/client-state gate did not secure the server handlers. Replace it with real Appwrite sessions and active staff profiles checked on every loader and action. Privileged REST calls require explicit policy checks. Role edits cannot come from ordinary account preferences.

## ADR-004: Keep Ghost readers until migration validation

Preserve current public URLs and public Ghost delivery while building the Appwrite CMS. Dashboard posts do not automatically become public website posts in this initial increment. Resolve tags, historical routes, assets, source conversion, metadata, and redirects before cutover.

## ADR-005: Conservative initial authoring

Use a sanitized HTML editor first. Clearly label the last-saved preview and do not call this a complete rich-text editor. Existing slugs/sections are locked until redirect management exists.

## ADR-006: Single CRM instance for initial concurrency control

Use a keyed in-process queue and record versions for interactive edits. This does not provide distributed transactions, worker coordination, or atomic multi-record audit/assignment changes. Keep `instances: 1` and document those limits until version-specific Appwrite transactions are integrated.

## ADR-007: Documentation is an Obsidian vault in the repository

Use ordinary Markdown, relative wiki links, minimal core Obsidian configuration, and an automated source inventory. Keep secrets and personal data out. Maintain notes alongside substantial code changes and through a daily documentation-only heartbeat.

## ADR-008: Explicitly trusted reverse proxy in the runtime

Use a small Express/React Router server instead of relying on the default serve CLI. Trust forwarded scheme/host only from loopback, matching the local Nginx edge. This preserves the HTTPS request origin used by both staff cookies and CSRF checks after the React Router security update.

## ADR-009: Use only this project's existing brand

User correction, 29 October 2026: ProConsulting is independent of all other Codex projects. Use this repository's actual `public/Logo_main.png`, public CSS pink `#E91E8C` and blue `#2B4EAE`, with navy `#0B1B3A` from the existing constants. The initial green dashboard palette and recreated wordmark were incorrect and have been replaced. Dashboard accent colors reference the public CSS variables. No other project's design context should be used here.

## ADR-010: One bounded feature per session with explicit handoff

User requirement, 29 October 2026: comprehensive delivery may span many sessions, but each session must focus on a specific feature and resume remaining work accurately. The canonical structured checkpoint is `session-state.json`; `Session Wall.md` is its generated Obsidian view. [[Feature Ledger]] retains the full scope and staged work. Repository instructions require reading these on "continue". Verification records actual commands and source fingerprints, and completion is refused while acceptance or verification remains incomplete. The documentation heartbeat cannot silently advance feature status.

## ADR-011: Separate scheduled publishing from reminder activation

The dedicated publishing runner can be enabled independently, after rollout checks, without enabling staged reminder workflows. Both publishing and dashboard edits use the same private post lock. Revision snapshots are deterministic and audit intents precede mutation. Crash-left locks deliberately block rather than expire automatically; operational recovery and pending-intent reconciliation are explicit in the publishing runbook. Production activation remains a separate gate.

## 29 October — first-day CRM isolation and private media

Use a certificate-only HTTP bootstrap, then the final HTTPS vhost; never forward staff login over HTTP while requesting a certificate. Start only `proconsulting-crm` during trial to preserve the existing website and Appwrite edge. Include framework root-data and manifest paths in proxy routing. No second edge may bind occupied VPS ports.

Media starts private at both application and schema-default levels. Server routes mediate public image streaming; bucket grants remain private. Durable pre-upload IDs allow operator reconciliation after ambiguous network failures. No automatic orphan sweep or full image decoder is claimed. Next bounded feature is REMIND-01; public cutover remains separately gated.

## 29 October — due-task reminder boundary

Use a deterministic private notification as the durable in-app event, retry at the next 60-second cycle and revalidate state at read time. Do not add an external message provider or claim transactional exactly-once external delivery. Keep publishing independent and leave appointment/case adapters disabled until their parent modules pass. Managers do not implicitly gain access to other staff inboxes.

Preserve abandoned locks instead of guessed expiry takeover; document stop-owner-first recovery. A six-minute PM2 stop grace allows bounded in-flight work to release locks. Expose stale/failed/degraded health to managers, while logging IDs/counts only. Full provider outbox, recurrence/snooze/escalation and task pagination beyond 100 remain separately planned.

## Resend email provider decision

User selected Resend (resend.com) for application email delivery on 3 November 2026. COMMS-01 will use a server-side adapter, durable outbox and verified webhooks; integration remains planned. Appwrite-managed authentication mail needs separate configuration.

## CASE-01 audit recovery — 6 November 2026

Application saves now record a pending intent with case ID and versions before the mutation, then mark it completed. Failed intent prevents the write; lost acknowledgment preserves the committed version and pending recovery evidence. Four added focused regressions cover independent records, validation/access, audit failure and ambiguous writes. Global tests/typecheck/build pass. CASE-01 remains incomplete: ownership transfer/listing, kind-specific policy and browser checks remain. No production deployment or provider activation.

## CASE-01 service policy and recovery continuation

Added service-specific stage choices to server validation and the application form: immigration excludes education offer/deposit/enrolment stages; Shortlisted remains for legacy intake compatibility. Existing application service cannot be changed; create a separate application instead. Added an interrupted multi-record handoff test: pending audit and old lead owner remain after failure, new counselor access stays blocked, and an intentional retry reconciles application owners. Browser acceptance and required-field completeness review remain open; CASE-01 is not complete.

## CASE-01 acceptance — 7 November 2026

CASE-01 locally accepted: both service forms require appropriate identifying fields/destination and an active CRM assignee; stage choices match service and existing service is fixed. Keyed forms refresh saved values on navigation/version change; missing records return 404. Focused tests cover permissions, stale forms, independent records, audit failures, ambiguous writes, paginated handoff and interrupted-transfer retry. Actual built-app browser exercised both service creations, deadline normalization/display, independent list states, fixed service and second-tab stale rejection. Existing private cases schema checked read-only. Production rollout and case-reminder adapter remain separate gates. See `docs/APPLICATION-WORKFLOWS.md` and `tests/manual/CASE-01-browser.md`.

## CAL-01 appointment acceptance

Use one shared calendar lock to coordinate booking and lead transfers on the existing Appwrite deployment. Require reasons for reschedules, cancellations and no-shows. Keep terminal appointment times and outcomes fixed, and book a new record when a closed session needs another time.

## DOC-01 scanning and recovery

Require an explicit clean verdict from a trusted Unix socket before writing any new applicant file. The bucket antivirus setting provides a separate control. Older records with a blank scan marker need a scanned replacement. Use a decimal 20 MB cap and Appwrite's chunk protocol. Preserve pending audit intents when a write may still have committed and compensate only after a definite rejection and confirmed missing metadata. Keep expired scanned files available to authorized staff for investigation.

## TEAM-01 offboarding and uncertain writes

Persist inactive access before attempting session revocation. Retain a marker for retry and require a successful revocation before reactivation. Apply owner safeguards and lead ownership checks under the shared staff access lock. Unconfirmed writes that could change staff access or final lead ownership retain their locks for operator reconciliation.

## REPORT-01 bounded current counts

Scan at most 10,000 leads and use one extra record to detect partial results. Keep exact-cap export available. Refuse oversized export and duplicate cursor results. Use a separate data projection for counts and escape spreadsheet formula prefixes in CSV cells.

## CRM-02 contact keys and manual ownership

Keep display contact values and store separate normalized keys for exact lookup. Preserve explicit country codes. Use the authenticated counselor as their own manual lead assignee and leave manager-created leads unassigned. Use one stable lead ID and audit intent for a retried form submission.

## Consultation attribution

Store the actual counselor separately from the recorder and current enquiry owner. Count completed sessions. Preserve historical credit after lead handoff. A retried form reuses its consultation record ID.

## Mobile workflow delivery

Use the existing CRM routes and staff permission checks inside the native app so deployed features are shared across platforms. Release builds require a valid HTTPS workspace origin. Hand off attachments to the system browser, which can establish its own staff session.

## Native workspace and offline data

Use native views for counselor workflows and keep an explicit browser link for the full dashboard. Reuse CRM service functions so mobile and dashboard scope changes use the same rules. Keep the initial snapshot in memory and clear it on sign-out, auth rejection or expiry. Review device protection, offline authorization and write conflict handling before persisting applicant records or queuing edits. See [[Sessions/2026-11-11-05]].

Both clients submit the displayed version with a lead edit. After a conflict, staff reload the current lead before applying their changes. The first mobile edit exposes stage and priority only. It preserves ownership and the next follow-up inside the shared lead lock.

Interrupted handoffs retain their locks for operator reconciliation. A same-target retry skips records already moved. Work queues calculate navigation from the stored page before filtering stale assignments, so empty filtered pages can still link forward.

## Matching enquiry review — 2026-11-15

Matching email/phone is a review hint only. No automatic identity linking, merging, assignment changes or cross-counselor disclosure. Match type is explicit and pages contain at most 25 results.

## Confirmed contact links

Staff confirm identity before linking. Membership changes write one enquiry at a time with audit intent and existing locks. There is no automatic identity inference.

Match-list confirmation checks versions of both the group enquiry and the enquiry being added.

For duplicate resolution, first build an explicit manager decision for two enquiries representing the same request. Require confirmed contact membership, both current record versions, and a reason. Record the retained enquiry reference and prior status in the audit trail. Preserve both records and let staff reverse the decision. Block resolution while the duplicate has open follow-ups or linked business records until a separate reconciliation workflow covers those dependencies. Repeat enquiries for different services or destinations remain independent.

## Duplicate enquiry decisions

Duplicate resolution requires the same confirmed contact, service and destination. Marking locks both enquiries and rejects open follow-up or any attached case, appointment, consultation or document, and rejects duplicate chains.

## Saved lead views

Presets store only stage and priority. Labels are derived from those values, and repeated saves are idempotent.

## Bulk lead changes

The manager selects up to ten rows on one page. A batch reports individual outcomes because each lead update is separate. Refresh and inspect unconfirmed results before retrying.

## Bulk counselor handoff

Bulk assignment requires an explicit destination and reason. Rows keep independent audit and outcomes. The owner filter is temporary and saved presets continue to hold stage and priority.

## Counselor routing

Active workloads exclude Converted and closure stages. Counselors are paused until explicitly enabled. Manual assignment and stage changes may exceed routing capacity. Calendar conflicts skip the affected enquiry for manual review.

## Automatic intake routing

Intake records the marker with the new enquiry. A definitive rejection of the marked write retries ordinary intake; ambiguous writes retain existing error behavior. Worker logs use counts only.

Proposed team ownership, explicit manager scope and safe rollback order are recorded in [[Sessions/2026-11-16-02]].

## Team-scoped lead workspace

Existing managers without a scope retain global access. Profiles explicitly configured for team access fail closed on missing, inactive or invalid membership. Branch names label teams and confer no additional access.

## Team classification tooling

Classification changes only an empty enquiry team. The reviewed version is checked before and during apply, and reruns skip already applied assignments.

## Team directory administration

Changing a new or restricted manager to organization-wide scope requires explicit confirmation. Teams with active staff or enquiries cannot be deactivated.

## Team linked work queues

Team queues use an ID cursor and require a matching current parent. They support up to 500 team enquiries; an indexed linked-team projection is needed beyond that limit.

## Team follow-up edits

A team manager may change a task only when its owner agrees with the current lead owner. A task owner mismatch requires reconciliation. An ambiguous task write retains locks.

## Team application edits

Application edits use the route record ID and patch stage, deadline and version only. Ambiguous writes retain locks.

## Team appointment edits

Appointment record identity comes from the route and current parent. Time, status and version are the only fields patched. Ambiguous writes retain locks.

## Team aggregate reports

Retain the 10,000 lead cap. The team report projects grouping fields and teamId for verification, never contact fields for CSV.

## Team CSV export

Reuse the existing CSV allowlist and formula protection. Team ID is used for verification and audit and is not a CSV column.

## Team consultation reads

Use the existing 500-enquiry queue cap and ID cursor. Global reports retain date ordering. Team filter options use the current team roster.

## Team consultation recording

Only active counselors from the manager’s team can receive attribution from a restricted manager. Retain deterministic submission IDs.

## Team document checklist

Use category as the team display label. File names, file IDs, and private notes stay outside the team response.

## Team private downloads

Team downloads use a generic name with the validated file extension. Existing attachment and no-store policy applies.

## Team document reviews

Team review changes status, expiry and version only. Ambiguous writes retain locks.

## Team document uploads

Team upload defaults disabled. Activate only after scanner and storage acceptance.

## Appointment reminders

Send one reminder per booking version in the hour before start. Use the current owner and suppress stale notices.

## Case deadline reminders

Deliver once per current case version in the 24 hours before a deadline. Exclude terminal cases and preserve existing task and appointment options.

## Resend outbox

Use a stable event ID, immutable payload and a 23-hour cutoff within the documented Resend idempotency window.

## Staff reminder email

Use generic content, a staff allowlist and verified Auth addresses. Exclude restricted managers while their inbox route is unavailable. Only recent unread notices are enqueued.

## Resend delivery events

Use immutable event records to avoid delivery order overwriting bounce or complaint. Check provider ID and single recipient against outbox. Unknown IDs request retry.

## Email delivery operations

Show provider counts as event counts, distinct from the queue acceptance state. Keep the latest 25 entries for each table.

## Staff email preferences

Require explicit staff consent in addition to the operator allowlist. Missing or unrecognized values fail closed. Opt-out gates pending sends without altering in-app reminders or trying to recall accepted mail.

## Linked contact profiles

Show contact details from the anchor enquiry and keep each linked enquiry’s own stage and assignment. The profile does not infer a canonical email or phone from a match.

## Duplicate enquiry review

Archive keeps both enquiry histories. A future merge must explicitly reconcile follow-ups, case and appointment ownership, private document access, consultation attribution and inbound duplicate references. Closed task history and audit history need a retention decision before any records move.

## Duplicate merge planning

Keep closed tasks and all audit events on the originating enquiry. Preserve consultation attribution. Before implementing merge execution, resolve follow-up and ownership conflicts, review calendar bookings and document access, and repoint inbound duplicate references only after explicit review.

A future merge write must re-read both enquiry versions and the dependency inventory under the existing lead and staff locks. Any calendar updates also need the calendar lock. Define retries and recovery for partial writes before allowing archive after a move. The comparison is a live read and cannot authorize a mutation.

## Duplicate follow-up transfer

Move one selected task at a time. Preserve its identity, due date and owner while incrementing its version. Closed tasks and existing audit history stay on the source. An uncertain task write or audit acknowledgement retains locks for operator reconciliation.

## Office expenses

Initial finance scope is an append-only office expense register in GBP. Amounts are stored as decimal strings of whole pence and validated before conversion. Retry identity is scoped to the actor and submission ID. The month view caps at 1,000 expenses and fails explicitly above the cap. Corrections, receipts, income, approvals and other currencies remain future work.

## Expense void corrections

A correction voids the original expense and records actor, time and reason on that record. Voids are irreversible through the app. Enter a replacement expense after verifying the correction. Unconfirmed writes retain expense and staff-access locks for reconciliation.

## Monthly expense export

CSV exports retain voided entries so bookkeeping review can reconcile corrections. The monthly screen’s total excludes voids. Exports inherit the same 1,000-entry cap and fail when audit recording fails.

## Monthly office budget

One GBP office budget per calendar month. Positive budgets use whole pence, version checks and a recorded change intent. Repeating a saved change is idempotent. Uncertain writes retain locks. Budgets are tracking values and do not block expense recording.

## Expense payment details

Payee and reference are optional text. Payment method is a server-validated choice. Existing missing values are treated as empty. These fields describe recorded payments and do not execute transactions.

## Expense search and filtering

Expense search filters only the selected monthly response. The view labels its filtered active subtotal explicitly. CSV remains a full-month bookkeeping export.

## Expense receipts

Receipt uploads are append-only and support one attachment per expense, including voided expenses. No replacement or deletion UI. Upload intent records the file ID before storage. Unconfirmed storage/metadata/audit outcomes retain locks for operator reconciliation.

## Repeated office expenses

Reuse description, category, payee, method and amount only. Require a new date and clear the old reference so the owner may enter a reference for the new payment. Existing saved entries remain immutable. Each copy follows the standard submission identity and retry rules.

## Yearly office spending

Annual totals reuse the monthly definition of active spending. Budget totals are labeled with the number of months configured, and unbudgeted months show Not set. A monthly scan above 1,000 records fails the report explicitly. Reads are live, rather than a transactional year-end snapshot.

## Finance promotion gate — 20 November

Keep the base edge check usable for older CRM deployments; opt into monthly/yearly Finance checks with `--finance`. Anonymous HTTP 401 JSON with private/no-store caching is required but does not prove owner access, schema readiness or scanner acceptance. Native Finance publication follows authenticated server acceptance.

## Native consultations — 21 November

Use the existing consultation service on web and native rather than a second recording workflow. Keep history and drafts out of offline snapshots. The 15 December recovery flow retains the original reference and a digest in a scoped device marker or tab session. Check the original save under the same account. A retry must match the original details. On older servers, inspect history before retrying the same entry. User explicitly deferred Finance deployment to resume feature work.

## Native consultation reports — 21 November

Reuse web report authorization and query semantics. Report pages reflect applied filters even while form inputs are being changed; Apply resets to page one. Reports remain online-only and are cleared on failed loads or access denial. Use existing staff roles for UI visibility, with fresh server authorization deciding access.

## Native follow-up lifecycle — 21 November

Use the existing web task mutation instead of native-specific lifecycle logic. Clear persistent offline workspace before submitting a task write; if cache removal fails, do not send the write. A conflict, transport failure or server failure after submission requires a detail reload, not automatic retry. Updated task status/outcome can reconcile a lost response; pending audit intents may still need operator review.

## Retry-safe follow-up creation — 21 November

Require a UUID submission ID for all new web/native follow-up forms; old already-open forms must reload. Stable task/audit IDs prevent duplicate retries without changing schema. A genuinely unconfirmed task write retains locks for operator reconciliation; a known task with an unfinished audit can retry completion safely. Original request fields are kept even if the task later changes. Native creation clears offline persistence before sending and locks uncertain drafts for identical retry.

## Native applications — 22 November

Limit native case edits to stage/deadline and current version. Preserve institution/course/notes. Keep creation and offline mutation separate.

## Application acceptance follow-up

Application progress refreshes current staff inside the staff-access lock; unconfirmed writes retain locks for operator reconciliation. Native stale responses cannot invoke access callbacks after unmount. Hide the backgrounded panel without discarding drafts.

## Native appointments — 22 November

Preserve private appointment notes and existing metadata by applying native outcomes within the shared calendar mutation. Native cannot create, reschedule, reopen or alter the title/location. Cancellation/no-show require a reason; completion/no-show remain blocked before start. Uncertain writes retain locks for operator reconciliation and native requires reload.

## Native appointment rescheduling — 22 November

An explicit reschedule action accepts only an existing booking, a changed interval and a reason. Older clients can keep sending their existing outcome requests. After a stale version or uncertain write the native form requires a fresh appointment read.

## Blog Studio authoring — 22 November

Use the existing sanitized HTML and revision format for rich blocks. Keep the editable cover description in the existing feature_image_alt metadata property and merge only that property so other imported metadata survives edits. A new article gets a suggested slug until its author takes over.

## Native appointment booking — 23 November

Acquire lead, staff-access and calendar locks in that order. Record a fingerprint of the original form before creating a booking. Reject a changed payload submitted with a used token. Confirm an identical retry against the stored record and audit so it cannot undo a later cancellation.

## Offline mobile agenda — 23 November

The server scans the first 25 upcoming records ordered by start time, filters to current lead ownership and booked status, then returns up to 12 meetings. Mobile retains the original snapshot deadline and drops the optional agenda first if secure storage fills. Older clients continue using the base workspace response.

## Native personal reminder inbox — 23 November

Keep reminder contents out of the offline snapshot because reassignment, deadline changes and completed work affect visibility. A read acknowledgement changes only inbox state. The current source supplies the event time shown to staff.

## Native lead activity — 23 November

Recent lead history is read on demand and excluded from offline snapshots. The CRM uses the existing entity ID index and the existing 100-record limit, then excludes records associated with other entity types or with restricted events. An optional flag on the lead response lets the mobile editor work with older CRM deployments.

## Native internal notes

Native retries reuse an activity document ID derived from the actor, lead and submission. The draft stays in memory while the lead editor is open.

## Native application creation

New mobile applications start at Shortlisted. A deterministic case ID and audit fingerprint let identical retries reconcile an uncertain save. The draft stays in memory while the lead editor is open.

## Native application detail editing

The application response advertises detail editing. Legacy clients can still send progress-only updates.

## Application document checklist

Checklist categories share the enquiry’s document records. Staff decide which categories apply to each application. The native checklist stays in memory while visible.

## Native application search

Search text is sent in the request body. Each scoped page is filtered in memory with existing indexes, so an empty filtered page can precede matches.

## Native application deadline filters

Upcoming windows use the remaining Karachi calendar day or today plus six days. Closed stages and invalid dates are excluded. Filters reuse existing page order.

## Application-to-lead navigation

Save or reload application edits before opening the linked lead. Returning fetches fresh application details.

## Lead applications

The lead is a fixed filter for this navigation path. The client verifies that the API returned the expected scope.

## Lead appointments

The client verifies the lead scope on every page. The lead-specific list requires a connection.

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

## Mobile design authority

[[Design/Mobile Dashboard Execution]] contains the current mobile design and delivery order. [[Session Wall]] is the active handoff. The following earlier engineering decisions describe the implemented foundations and constraints. [[Sessions/2026-12-15-mobile-baseline]] preserves their test evidence.

## Mobile navigation redesign

Retain the current workspace ownership of authenticated data during the first navigation pass. The existing Expo Router entry remains in use. Further route extraction requires preserving sessions and edit lifetimes.

### Shared draft guards within the mobile workspace

Use one mounted-draft registry rather than separate discard policies for each navigation control. Parent exits check nested drafts; local cancellation checks its own form. Busy/uncertain creation writes retain existing retry semantics. Invalidate old dialog callbacks after screen/account changes. This checkpoint retains the installed Expo Router entry and current data owners; route extraction remains an explicit unfinished phase 1 action. Do not count simulated BackHandler callbacks as native Android acceptance.

### Single active top-level mobile destination

Keep one persistent authenticated owner above file-based Router screens. Replace top-level destinations, including incoming push/navigation actions, so removal prevention covers hidden-form data loss. Reuse installed SDK 58 Navigator/StackRouter/usePreventRemove instead of adding a navigation dependency. The factory depends on the installed Router API and must be retested on upgrades. Detail editors retain their current version/retry and record-to-list behavior. Device and future record-stack acceptance remain separate.

## Phase 2 Today checkpoint

Use loaded snapshot counts, distinguish missing summaries from empty arrays, and show partial indicators. No aggregate totals are inferred.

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

Treat a rejected SecureStore read as unavailable storage, not corrupt content. Preserve encrypted bytes for retry while displaying no private workspace until validation succeeds. Invalid/expired snapshots still fail closed. No native dependency/configuration change.

## Mobile role workflows — 29 November 2026

Preserve financial forms during app background by hiding their existing mounted subtree; do not reconstruct uncertain submissions on resume. Keep report applied query separate from filter draft, and store it above the route so enquiry return reloads the exact page. Reminder counts/filter describe one loaded page, never a global unread total. Preserve existing APIs/native runtime.

## Native manual enquiries — 29 November 2026

Reuse web manual-entry validation, assignment, audit and actor-bound deterministic record ID for native entry. Keep personal drafts in component memory; do not add unencrypted/durable form storage. Freeze uncertain payloads for same-form retry, block duplicate form departure, and require prior-record review after process loss. Preserve cancelled lead-list scope; refresh after confirmed creation.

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

Recurrence creation UI follows an explicit server capability flag; absent capability keeps older-server clients from offering unsupported creation. Recovery transport reuses the manager-only shared service and does not bypass retained mutation locks. This records current source behavior, not completed recovery UI acceptance.

## Recurring follow-up source acceptance — 30 November 2026

REMIND-03 source workflow is locally accepted: anchored daily/weekly/monthly creation, completion with one deterministic pending successor, confirmed activation, manager recovery on web/native, cancellation and anchor-preserving snooze. Failure tests cover each persistence stage, lost acknowledgements, duplicate/concurrent requests, scope/version/active-owner guards, pending handoff, duplicate blockers and stale/pending reminder exclusion. Web rendered controls and actual Expo Router synthetic native flows passed, including uncertain retry/freeze/reload and capability compatibility. Native typecheck/lint, 28 tests and both platform exports passed. General CRM checks are recorded in [[Session Wall]]. No schema provisioning, VPS deployment, worker activation, Android tooling, physical-device acceptance or OTA publication. Default-off flag remains required; retained locks need targeted operator reconciliation after owners stop.

## Overdue escalation source — 30 November 2026

Reuse optional per-staff `overdueHours` rather than introduce a general settings collection. Notifications bind the threshold in optional `escalationHours`; re-enabling the same threshold preserves the original read state. A dedicated minimal directory reader is required because shared listStaff intentionally omits settings fields. Global management only; the existing first-100-active-staff settings directory limit remains explicit. Email remains a separate Resend opt-in and escalation does not enqueue it.

## Task classification and completion source — 30 November 2026

Classification uses explicit taskType/taskPriority, distinct from lead priority. Legacy records display General/Normal without backfill; historical completion time remains absent. New writes/options are gated by CRM_TASK_DETAILS_ENABLED. Recurrence uses durable requestedAt for completion time. Existing due-date ordering stays unchanged. Native offline tasks allowlist base cards and recognized classification only; outcomes, completed history and unrelated fields are excluded. Unknown future classification is dropped from cache rather than invalidating base tasks.


## REMIND-06 observed source drift — 30 November 2026

Observed REMIND-06 source uses a task-only Open grant bound to the current lead owner/team. Closed tasks revoke delegated contact access; lead owners may review colleague tasks without acquiring mutation rights. Versioned deterministic journals and retained locks handle uncertain writes. Delegated notices do not enqueue provider email. These are implemented source decisions, pending final session acceptance and release.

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

Observed REMIND-09 source uses canonical one-day/three-day/week offsets, a default-off capability, and one explicitly selected active global management reviewer. It excludes restricted managers from reviewer selection rather than extending their scope. Settings writes retain reason/version/audit and current identity checks; unknown writes retain reconciliation state. These source decisions await connected acceptance.

[[Session Wall]] · [[Feature Ledger]]


## REMIND-09 connected acceptance progress

REMIND-09 source is connected across shared settings/policy, worker/inbox, web and native controls. Explicit active global reviewer nomination creates no access grant and never broadcasts to the directory. Optional case offset/reviewer fields are source-only; flag remains default-off. Targeted 78 tests passed (`/tmp/proconsulting-case-reminder-guarded.log`), including lost/unknown writes, role guards, handoff and review delivery isolation. Rendered web/native cross-draft/cache/uncertain/reload/legacy checks passed; styled screenshots inspected. The earlier HTTP409 was correct for an empty deadline; the fixture now verifies rejection and sets a deadline through the API. Native typecheck/lint and 29 tests passed; final exports/general checks remain required. No deployment/provider/device/publication changes.


## Scoped web reminder navigation

REMIND-10 fixes the ledger-recorded web task reminder navigation gap. `notification-links.ts` routes task/escalation notices to `/admin/tasks/:id` only when the existing task-workspace capability is enabled; legacy disabled mode keeps lead links, and appointment/case/review targets remain their scoped record routes. `requireStaff` continues denying restricted managers at the inbox boundary (the initial test assumption that they could load legacy links was corrected; no permissions widened). IDs are URL-encoded. Targeted 48 tests passed in `/tmp/proconsulting-reminder-links-scope-accepted.log`; rendered actual Notifications view verifies all five targets, task click and disabled fallback (`/tmp/proconsulting-reminder-links-rendered.log`). No native source, schema, worker, provider or release change. General verification pending.


## MOB-39 durable note prerequisites

Use stable staff ID plus CRM origin, not a mutable name or token, for pending-note ownership. Separate durable note banks from clearable workspace cache; preserve encrypted work across expiry/sign-out, hiding it until same-account authentication. Five-note capacity and immutable submission payloads bound storage and retries. No new dependency or native config.


## MOB-39 connected native workflow

Queueing is explicit and clears the editor only after secure persistence. A new note form requests a fresh server token; retries keep the old one. Sync is explicit and foreground-only. Global identity denial signs out; per-enquiry denial holds work without granting access. No background sender or new native dependency.


## MOB-40 pending contract

The saved-note contract requires atomic consumption with queue publication; delivery and discard must retain consumed identifiers. Compaction is permitted only after a fresh online snapshot is durably published. Source contains storage primitives but root ordering and acceptance remain unfinished. See `docs/COLD-OFFLINE-NOTES-PLAN.md`; this is not a release approval.


## MOB-41 online document review

MOB-41 reuses documentsFor/reviewClientDocument rather than duplicating review permissions, audit/version rules or Pakistan expiry semantics. Private metadata is online-only. Unknown review responses require reloading the current record before retrying; background invalidates visible rows. Native file selection/transfer remains a separate required parity workflow, without adding native dependencies in this increment.


## MOB-42 upload prerequisites

MOB-42 does not automatically replay file writes after an unresolved intent. Existing private activities persist the immutable fingerprint; completed metadata is verified against stable ID, actor, enquiry and file checksum before confirming. Replays may repair the final audit outcome but never overwrite subsequent document reviews. No additional schema is required. Native picker and file lifetime/compatibility remain unfinished.


## MOB-42 native upload source

MOB-42 adds SDK58 DocumentPicker/FileSystem and isolates them under future runtime/version 1.0.5 (Android6/iOS6). The recorded 1.0.4 binary cannot gain these native modules by OTA. Copies are private temporary sandbox files, not encrypted SecureStore snapshots or an offline document archive. No background upload/retry service exists. Explicit same-submission checks remain immutable; unresolved server intents require reconciliation. OS-managed picker cache after process termination remains a device acceptance limit.


## Native dependency and preview preparation

SEC-DEP-01 uses compatible cross-spawn/ESLint/Expo CLI/fingerprint updates, plus a narrowly scoped fingerprint minimatch override where its declared range remains vulnerable. Override compatibility is tested against actual consumer APIs; remove it after upstream declares a patched range. The official SDK check required aligning recommended SDK58 packages; no SDK-major/React Native upgrade or runtime rollback was forced. No clean-audit result is treated as proof of application security.


## Installed live preview environment

On1December the user resumed Android tooling/live preview and confirmed same Wi-Fi. Use local LAN, not a public tunnel. Keep the existing Metro and isolated AVD running; do not duplicate installers or expose ADB over the network. Computer use cannot bind the standalone Qt emulator, so alternative ADB screen/input permission was requested explicitly. This is separate from SDK diagnostic/package installation commands already authorized.


## Shared contact correction source — 1 December

Shared contact corrections are stored once per confirmed group. Preserve original enquiries, existing message recipients and consent rather than silently applying identity changes across historical records. Existing management-only contact scope remains unchanged. Rollout is gated until private schema and matched API are verified.


## Native expense receipt progress

Receipt uploads retain a stable submission and immutable file fingerprint for safe retry; unresolved writes keep locks for targeted reconciliation. Existing receipt limits and owner-only access remain authoritative.


## CRM-08 maintenance observation — 2 December 2026

CRM-08 currently retains original note activity and appends deterministic correction activities; no original enquiry or historical note is overwritten. History gap checks and uncertain-write locks are implemented in source but not release-accepted.


## Note corrections source acceptance

Preserve original notes and append immutable corrections; reject revision gaps and uncertain writes. Cap at 100 corrections with bounded batch queries.

Counselor self-claim uses existing lead/staff locks and audit-before-write; uncertain mutations retain locks for operator reconciliation. Queue projection excludes contact data before ownership and is limited by counselor team. The capability stays off pending target verification.

Duplicate consultation transfers preserve consultation attribution and original enquiry activity, record an audit and require matching counselor/team; other linked record types and full merge remain separate.

Application relinking preserves all application details and historical activity while incrementing its version; reminders based on the earlier version become stale. Full duplicate merge is not implied.

Duplicate appointment movement retains the shared calendar lock with both enquiry and staff locks. The owner and booking time do not change; uncertain writes retain the global calendar lock for reconciliation.

Private document relinking preserves storage identity, scan state and prior activity. Increment review version and require matching counselor/team to avoid stale reviews and unintended scope expansion.

Document downloads serialize with enquiry changes and reject a changed document link before authorizing the stored file.

Archived references can be repointed only across matching contact, service, destination, counselor and team, with three enquiry locks and version checks to avoid stale or cyclic links.

Duplicate date conflicts require explicit manager selection. Preserve the chosen date on the retained enquiry before clearing the source; partial writes require audit and record reconciliation rather than automatic retry.

Original enquiry identity, consent, stage and source attribution remain preserved during duplicate reconciliation. Shared contact corrections use the existing contact profile rather than modifying historical submissions; retained priority requires an explicit auditable choice.

Native duplicate review projects only scoped enquiry summaries and dependency counts; archiving delegates to existing shared audit and dependency checks. An uncertain archive blocks retry until reconciliation.

Native duplicate task movement uses the same source/target/task versions, blockers and audit as web and remains online-only; uncertain writes require reconciliation.

Native duplicate decisions expose only the selected priority/date values, require explicit choices and use the existing shared audit, version and partial-write safeguards.

Native duplicate linked-record projections omit private file IDs, checksums, notes and original enquiry content. Individual moves use the existing per-kind shared audit, version, lock and recovery rules.

Duplicate reconciliation is guided and explicit: readiness distinguishes enabled controls, unavailable controls and separate recovery; it does not infer that scope checks pass or perform bulk moves.

A reused public submission reference cannot confirm a different enquiry. Compare persisted original submission fields, ignoring ordinary CRM status/assignment/version changes; reject mismatches without modifying the existing lead.

First-contact generation uses one deterministic task/audit identity per newly marked enquiry and shared lead/staff locks. Unassigned enquiries wait; advanced enquiries are skipped. Delay is elapsed minutes, and existing manual tasks do not imply automatic suppression.

REMIND-12 source in progress: an unconnected timezone-aware working-time evaluator handles weekday windows, partial minutes and DST; targeted synthetic cases pass. Its minute-by-minute scan is bounded to 400 days and may be too slow under worker load. Optimize and verify it before integrating manager configuration, escalation worker and scoped web/native inbox; no deployment or activation.

REMIND-12 continuation: a default-off manager-only policy save service validates timezone and working schedule, canonicalizes days, checks current role and stale values, records an audit, and handles uncertain writes under the staff lock. Synthetic tests and the full verifier pass. Optional staff policy schema is source-only; no settings UI, worker, scoped inbox, target provisioning or release.

CRM-21 in progress: gated web/native contact-attempt logging records explicit channel, outcome and optional note as an idempotent scoped activity; no stage update or message is sent. Synthetic service, mobile API/client and signed-in web submission/timeline checks pass; native 289c9a1 local only, native typecheck/lint/58 tests and CRM verifier pass. An initial test edit had duplicate local variable names and a legacy projection mismatch; both were corrected before passing. Native rendered/device, target, first-response reporting and release remain open.

CRM-21 continuation: a separate default-off projection records the first explicitly Connected event timestamp and ID under lead/staff locks, preserving unanswered outcomes and retry safety. First-contact task and unassigned escalation suppress valid connection evidence; invalid projection fails closed/degrades health. Synthetic recovery tests and full verifier pass. An initial shared-module import required correction for direct Node/TypeScript resolution before checks passed. Values mean first recorded after enablement, not confirmed absence of older contact; discovery/report integration, target schema/recovery, visual/device and release remain pending.

CRM-21 continuation: with the default-off connection projection enabled, pre-contact discovery excludes nonempty connection evidence and scoped operational reports classify recorded, unknown and invalid markers. Missing legacy markers remain unknown, not confirmed no-contact. Synthetic counselor/team/report tests, native checks and full verifier pass; native 45c5976 local only. New query indexes, target behavior, rendered/device checks, first-response time reporting and release remain pending.

CMS-04 route validation never invents historical URLs or changes the provider. Evidence references and editorial decisions require human verification; a successful consistency result is not migration acceptance.

Mobile article filters use server-side equality queries so page counts and results reflect the selected criteria. Capability is advertised explicitly; a filtered request fails closed if disabled. Query ordering/index behavior must be verified on target before activation.

Article title discovery uses the existing Appwrite full-text query pattern with explicit capability detection and a 3–100 character bound. It is not substring or body search; target full-text semantics require acceptance.

Formatted table row changes are limited to supported parsed tables and preserve untouched bytes; unsupported or merged tables stay protected. Last-row deletion is refused.

New formatted-table rows require nonempty plain text in each cell so every inserted cell remains editable as a visual text run. Tabs and line breaks are refused; unsupported markup remains protected.

The previous requirement that all inserted cells be nonempty is superseded: canonical empty cells receive validated zero-length runs. Tabs and newlines remain disallowed in newly inserted rows.

Empty supported inline wrappers are retained and projected as editable runs; more complex unsupported content remains protected.

The author filter compares the trimmed input to the stored author field; it does not normalize historical names or resolve author profiles. Case matching follows target Appwrite/database behavior.

Web and native article discovery use bounded live Appwrite queries and explicit release gates; paginated results are not a snapshot. The web legacy inventory stays available while the feature flag is off.

A duplicated article is always a new draft. Only image alternative text is copied from additional metadata; legacy identity, publication state and other metadata including tags are not copied. Content that the sanitizer would change is refused for manual review.

Duplication copies bounded validated tags and feature image caption/alternative text; unrelated metadata, legacy identity and publication state remain excluded. Unknown tag fields are rejected rather than silently discarded.

Tag changes modify only the selected array entry, preserve other metadata and use version checks. Invalid imported tag structures are refused for review. New tags use a public visibility value.

Missing featured metadata is presented as unset, not inferred from old imports. The staged editorial flag does not change the active Ghost site or public placement.

Featured status adds a label within the existing chronological page rather than changing pagination or ordering. Ghost delivery and routes remain unchanged.

Feature image captions are rendered as escaped plain text only for Appwrite-backed article pages when explicitly enabled. Ghost output and fallback markup remain unchanged. Existing unrelated metadata is preserved.

Revision editorial restore is opt-in and explicitly acknowledged. Missing tags/featured values are restored as absent; malformed revision metadata is rejected and unrelated current metadata remains intact.

Social image URLs must use HTTPS without credentials. Public projection applies bounded allowlisted fields only. Ghost output remains unchanged, and revision restore does not yet replace social metadata.

Social revision restore requires a separate acknowledgement so older clients cannot unknowingly change social fields. Missing fields are restored as absent; malformed revision metadata is rejected.

Copied legacy social image values remain as stored; the public Appwrite projection filters unsafe URLs. Other unrelated source metadata remains excluded.

Canonical overrides require HTTPS without credentials or fragments; external HTTPS destinations are allowed and require editorial review. Invalid imported values fall back. Ghost canonical behavior remains unchanged.

Canonical revision restore requires separate acknowledgement so older clients cannot unknowingly alter SEO. Missing values are restored as absent; malformed metadata is rejected and public projection filters invalid legacy URLs.

CMS-MOB-01: Unsaved article warning uses a router blocker and browser-controlled unload prompt; it does not save editor data to browser storage.

CMS-MOB-01: Freeze article edits during POST saves to prevent changes after the submitted snapshot being lost on redirect.

CMS-MOB-01: Only one separate article metadata form may hold a draft at a time; uncertain writes retain the draft but disable retry until reconciliation.

CMS-MOB-01: Article save and competing metadata operations wait for rich preview sanitization to settle to avoid saving a stale editor snapshot.

CMS-MOB-01: Autosave must not blindly call the publication-mutating save operation; private recovery requires version and authorization checks and explicit reconciliation.

CMS-MOB-01: Recovery drafts are actor-bound and private, preserve raw authoring content without changing publication, and reject stale article or recovery versions. Uncertain writes retain locks for operator reconciliation.

CMS-MOB-01: Recovery API responses are private/no-store; writes require same-origin JSON with a bounded body and existing version checks.

CMS-MOB-01: Recovery content is displayed as escaped text and sanitized through the existing preview endpoint before explicit editor loading; publication settings are retained.

CMS-MOB-01: Recovery autosave uses private versioned snapshots, never publication writes, and stops after any unconfirmed response. Existing recovery drafts are not overwritten without review.

CMS-MOB-01: Recovery discard uses a versioned empty marker instead of deleting the record, preventing an old client from overwriting a newly created draft.

CMS-MOB-01: Mobile recovery requires both general and separate mobile feature flags and uses the same per-actor versioned discard; recovery HTML is shown as text.

CMS-MOB-01: Native recovery loads HTML only and rechecks the recovery revision at editor entry; normal preview and explicit save remain required.

CMS-MOB-01: Native recovery autosaves body only and preserves existing web recovery fields; unreviewed drafts or mismatched versions block writes and uncertain outcomes halt retries.

CMS-MOB-01: Recovery drafts are retained until explicitly discarded; automatic expiry is deferred pending a retention decision. The saved timestamp supports manual review.

CMS-MOB-01: Bulk archival requires publisher permission, uses per-article revision/audit controls and stops after uncertain outcomes or access loss. Completed items are not rolled back.

CMS-MOB-01: Mobile bulk archive requires both general and mobile feature flags; connectivity changes invalidate pending confirmations.

CMS-MOB-01: When stored article markup changes under sanitization, normal web save requires explicit review and snapshots the original stored source.

CRM-CUSTOM-01: Custom answers are separate from original submissions; field visibility is all scoped CRM staff or global management. Audit records field identifiers and versions, not answer values.

CRM-CUSTOM-01: Required transition fields must be visible to all scoped staff. Editing choices preserves old values, which must be corrected before a required transition. Initial intake is not blocked.

CRM-CUSTOM-01: Never reject incoming enquiries for custom fields unavailable at intake. Require missing current/target-stage values before ordinary transitions or duplicate archival; allow duplicate restoration even if requirements changed.

CRM-COMM-02: Permission defaults to unknown; staff-recorded contact permission is separate from marketing consent and does not automatically enforce outbound delivery. Original enquiry values remain unchanged.

CRM-EDU-01: Education profiles preserve original intake and explicitly represent unknown scholarship/refusal answers. Archived duplicates retain readable profile history but require restoration before editing.

CRM-TAGS-01: Keep tags separate from the original enquiry and require version checks, actor scope and a change reason. Manager bulk operations report individual outcomes and stop after an uncertain write. Do not automatically move tags between duplicate records.

CRM-TAGS-01: Revalidate the authenticated session for each batch item; stop and report remaining items when access is denied or a write is uncertain. Batch previews identify the selected records before submission.

CRM-QUAL-01: Qualification and lost reasons remain explicit staff-maintained data, independent of lifecycle stage and original intake. Historical stages are not backfilled or inferred; archived duplicate records are read-only.

CRM-IMM-01: Keep staff-entered immigration profiles independent of original intake and application cases. A case-officer name is a reference rather than an authorization or assignment, and date notes do not create reminders.

CRM-FILTER-01: Preserve legacy free-text service/destination values and use explicit exact matching without silent backfill or normalization. Keep page-local offline filtering distinct from the server-wide filtered query.

CRM-FILTER-02: Explicit UTC calendar dates avoid silently applying the device timezone; the inclusive through date is translated to the next UTC midnight as an exclusive upper bound. Source uses existing stored values without backfill.

CRM-COLLAB-01: Handoff notes are explicit enquiry activities and do not transfer ownership. In-app notifications contain no note text and disappear when the recipient loses current scope; deterministic IDs support duplicate-safe retry and uncertain writes fail closed.

CRM-COLLAB-01: Validate all selected recipients before recording a multi-recipient note, use stable notice IDs and stop on unconfirmed delivery. Save handoff notes separately after assignment rather than silently treating a partial two-operation result as atomic.

CRM-COLLAB-01: Page the raw active-staff directory using its last raw ID even if no candidate on a page is eligible; filter by current enquiry scope and revalidate every selected recipient on write.

CRM-BULK-TASK-01: A batch does not create follow-ups for unassigned or closed enquiries. Per-enquiry IDs are derived deterministically from the batch and lead; unexpected outcomes stop further processing for operator review.

CRM-FILTER-03: Team filtering is a global-management query narrowing option, not a grant of cross-team access. Restricted team managers and counselors cannot supply arbitrary team IDs.

MOB-OFFLINE-01: Offline follow-up updates are explicit, account-bound and versioned; sync requires current server identity and ownership. A deterministic activity and `offlineChangeId` task marker distinguish a committed update from another actor’s change. Recurring and delegated work is not queued; uncertain writes require reconciliation.

CRM-TAGS-FILTER-01 stages deterministic membership records with active tombstones. An uncertain index write requires retaining the enquiry lock and targeted reconciliation; do not enable reads until synchronization and backfill gates exist.

Tag index writes use `CRM_LEAD_TAG_INDEX_WRITE_ENABLED` and remain default-off. An uncertain index update following a saved tag set retains locks for targeted administrator reconciliation.

Backfill repeats a page after errors and returns its cursor only after every row succeeds. A cursor alone does not prove a complete, synchronized index.

An uncertain progress write retains the backfill lock for administrator reconciliation. Scan completion never implies readiness; no filter read path is enabled.

The tag backfill page reports only processed count and scan status; scan completion is explicitly separate from index readiness.

Tag verification is read-only and reports counts; a source-page scan alone cannot prove absence of orphan memberships or safe cross-process readiness.

Verification progress is stored separately from backfill and cannot enable reads. Orphan counts include active memberships with missing source enquiries or tags; uncertain progress writes retain the verification lock.

Completed tag verification can be restarted by management with an audit event; a failed or uncertain restart retains the verification lock for targeted reconciliation.

Management reconciliation of a known enquiry uses the authoritative tag set and existing locked audit path. Verification must be restarted after a repair.

Orphan membership retirement is explicit, audited and rechecks current source under lead/staff locks. Verification must be repeated afterward; uncertain writes retain locks.

Tag index activation and verification restart serialize with staff access and verification locks. Future indexed reads must hold staffAccessLock through the read; all deployed tag writers must maintain the index. A marker cannot prove mixed-version or misconfigured workers are safe.

Tag query batches 100 active memberships, applies existing staff scope and enquiry predicates to each batch, merges and paginates. It materializes all matching results and holds staffAccessLock; high-cardinality performance must be addressed or accepted before release.

Even if no tag memberships exist, tag filtering runs the standard enquiry filter validation and role checks; an empty result cannot bypass team-filter authorization.

Index-changing writes advance an epoch under staffAccessLock; an uncertain epoch write retains the lock. Indexed reads recheck epoch and staff scope between batches and fail on change; final returned enquiries are revalidated. Out-of-band writes and mixed-version processes remain outside this guarantee.

Tag scan memory for results is bounded by 25 times the requested page plus the current batch; ordered membership IDs replace a full seen-ID set. It still scans all matching memberships to calculate total.

Manual enquiry drafts are a single encrypted per-account device draft, with explicit submission. After an uncertain attempt the original payload and ID stay immutable; only a definite first-attempt 400 or a request known not to have been sent permits editing again.

A manual enquiry form is keyed to its session identity and role; delayed submissions recheck lifecycle and cannot start after background or unmount. If the attempted marker completes while backgrounded, retry mode remains visible on return.

## Appointment files

Use explicit generated ICS files without automatically sending invitations or connecting a calendar provider. Include appointment title, time and location but exclude internal notes. Native opening uses the installed file-system API; actual device calendar import is not yet verified. [[Sessions/2026-12-06-calendar-invites]]

Appointment attendees are stored separately from audit payloads; attendee editing does not send invitations. Existing appointment version and locks protect current scope. [[Sessions/2026-12-06-appointment-attendees]]

Native booking retry fingerprints include normalized attendee details so retries with changed people conflict. Audit does not contain raw attendee values. [[Sessions/2026-12-06-appointment-attendees]]

The initial weekly schedule shows appointments starting in a Karachi week, with bounded pages and explicit omissions rather than implying a complete team or overlapping-event calendar. [[Sessions/2026-12-06-weekly-calendar]]

Weekly schedule queries use overlapping time ranges, retaining the bounded page cap; global managers may select all counselors after current-role checks. Team scope requires its own privacy-preserving query. [[Sessions/2026-12-06-weekly-calendar]]

Restricted team calendars discover work only through team enquiries and use appointment-reference cursors; no global appointment count or foreign cursor is disclosed. Native team access requires a separately scoped workspace rather than weakening the existing shared guard. [[Sessions/2026-12-06-weekly-calendar]]

Team-restricted native users receive a separate calendar-only mode under explicit gates; the existing general mobile endpoint guard remains unchanged. Team calendar data is not stored in the offline snapshot. [[Sessions/2026-12-06-weekly-calendar]]

Application tracking uses a private record keyed by application with independent version and current application-version checks. Audit stores no raw tracking values. Next action remains an explicit note until a separately created follow-up exists. [[Sessions/2026-12-06-case-tracking-details]]

Team-restricted mobile tracking uses separate guarded APIs and a limited online team workspace; it does not broaden general mobile access. Backgrounded team drafts stay in memory, hidden until access is rechecked; process death is not durable recovery. [[Sessions/2026-12-06-case-tracking-details]]

Case-linked follow-ups reuse existing task creation and reminder mechanisms; recurring successors preserve the case ID. Separate duplicate moves are blocked until a coordinated case-and-task migration can preserve linkage and recovery. [[Sessions/2026-12-06-case-followups]]

Team case follow-up actions remain separately default-off and recheck current team, case binding and versions. Ambiguous writes freeze the native editor; existing case/task duplicate split guards remain until coordinated recovery exists. [[Sessions/2026-12-06-case-followups]]

Coordinated case/task movement retains locks on every post-audit partial failure; pending recurrence and inconsistent history fail closed. Recurrence-journal relocation history and a pending audit support explicit operator reconciliation. No automatic lock takeover is permitted. [[Sessions/2026-12-06-case-followups]]

Reusable communication templates are private, manager-maintained, versioned and separately gated. Creating or using a template never proves delivery or consent. [[Sessions/2026-12-06-communication-templates]]

Manual copying is explicitly labeled as neither sending nor delivery. Lead discovery fails closed when communication preference checks are unavailable or contact is restricted. [[Sessions/2026-12-06-communication-templates]]

External handoff requires a user action and explicit international phone number for WhatsApp/SMS; preparing or opening does not record delivery or prove consent. [[Sessions/2026-12-06-communication-templates]]

Partner directory selection snapshots editable institution/destination text on application creation; it never silently rewrites historical applications. Entry requirements are staff-maintained, not independently verified. [[Sessions/2026-12-06-partner-directory]]

Partner name searches require at least three characters, and active-only discovery is preserved independently of search. Full-text query/index acceptance is a release gate. [[Sessions/2026-12-06-partner-directory]]

Application checklists snapshot selected existing document categories. Changes to a reusable template do not change existing applications; application and template changes are versioned and audited. Malformed scan and expiry dates cannot produce a ready status. [[Sessions/2026-12-06-reusable-checklists]]

Document follow-up creation is explicitly staff-triggered and internal only. The checklist version/category are part of the task's durable retry intent; an exact retry may reconcile even if the document later becomes ready. [[Sessions/2026-12-06-document-followups]]

Inactivity review is explicitly based on recorded CRM activity from a manager-selected coverage date, not a claim about external interactions or the lead record update time. Missing/malformed evidence and open tasks fail closed; tasks are internal only. [[Sessions/2026-12-06-inactivity-review]]

A generated inactivity task cannot be moved independently between duplicate enquiries because its evidence belongs to the original enquiry. Resolve it before duplicate work; coordinated evidence transfer remains unimplemented. [[Sessions/2026-12-06-inactivity-review]]

For CRM-NEXT-ACTION-01, the staged classifier distinguishes overdue open work from stale past dates, and uses explicit expiring manager exceptions. Missing and malformed legacy records are separate outcomes. Policy enforcement is not connected or enabled; see [[Sessions/2026-12-06-next-action]].

Next-action checks are staged under enquiry locks before writes, with unassigned intake still permitted and completed offline retries acknowledged. Enforcement stays off until every action-removing and reopening path has been checked. [[Sessions/2026-12-06-next-action]]

Initial assignment under experimental next-action enforcement creates an audited deterministic follow-up only when no other valid action exists. Unknown or partial writes retain locks for reconciliation rather than retrying blindly. [[Sessions/2026-12-06-next-action]]

Stale follow-up repair targets the current enquiry owner and refuses valid active delegation; uncertain mutation or audit retains locks for targeted reconciliation. [[Sessions/2026-12-06-next-action]]

Overdue preview is explicitly a live paginated view; it does not represent a sent digest or prove complete coverage. Scheduled delivery requires separate consent, retry and current-eligibility validation. [[Sessions/2026-12-07-overdue-digest]]

Digest email uses a generic workspace link, separate digest consent plus existing reminder consent, a deterministic local-day identity and send-time current-task/suppression checks. It does not include applicant or follow-up details. [[Sessions/2026-12-07-overdue-digest]]

Staff timezone is an account display preference, defaulting to Asia/Karachi; UTC storage, existing scheduling inputs and office-time worker policies do not change. Screen conversion must be explicit and staged. [[Sessions/2026-12-07-staff-timezone]]

Staff timezone propagation is request/account-scoped, never a mutable process-global value. Mobile preference saves clear the old encrypted workspace before submitting; the next successful workspace refresh saves the current session preference. Legacy snapshots and invalid values fall back to Karachi. A preference changed on another device is reflected on a successful standard workspace refresh and encrypted-cache update. Restricted team-only sessions instead check their own timezone on foreground; unavailable services preserve the previous preference and access revocation signs the session out. [[Sessions/2026-12-07-staff-timezone]]

Display converted booking confirmation in the account zone while preserving Karachi booking input. Saved offline views format the same instant using the stored session zone; legacy sessions fall back to Karachi. Finance month labels and explicitly defined reporting/grouping boundaries are calendar periods, not converted instants. [[Sessions/2026-12-07-staff-timezone]]

Lost reason reporting excludes free-text details, counts missing/invalid qualification separately, rechecks selected enquiry stage/scope, and labels limits: first 500 lost enquiries among at most 10,000 scanned scoped enquiries. Counts are not a transactional snapshot and can change while the report runs. [[Sessions/2026-12-07-lost-reasons]]

Team-only native lost-reason access requires its own gate in addition to the report, qualification and team-calendar gates. Team scope is revalidated on the server; hiding the menu alone is not authorization. [[Sessions/2026-12-07-lost-reasons]]

Intake filtering matches the authoritative stored education profile value and does not normalize history or infer intake from applications. To avoid silently incomplete pages it rejects more than 1,000 matching profiles. Combined tag filtering requires a ready tag index. Bulk updates recheck the current intake and tag under the enquiry and staff locks before mutation. The shared staff lock can delay other cooperating staff/profile changes while scanning; target load and lock behavior require acceptance. [[Sessions/2026-12-07-intake-filter]]

Expanded views use canonical allowlisted filters and a versioned deterministic identity while retaining legacy IDs. The old mobile API hides expanded records; a new client blocks saving extra filters when the server cannot support them. A maximum of 45 expanded views per user reserves capacity alongside legacy combinations. Actual query permissions remain enforced when applying a view. [[Sessions/2026-12-07-expanded-saved-views]]

Saved enquiry views fail closed on invalid stored stage/priority or malformed filters; web rejects a counselor applying a manager-only owner filter instead of silently dropping it. [[Sessions/2026-12-07-expanded-saved-views]]


## EspoCRM migration — 2026-12-07

Espo source values remain private; mappings require explicit review, and no automatic production import or source deletion is performed. CSV lead fields do not guarantee related activities or attachments.

Duplicate checks are advisory and fail closed on query errors; no target records are written.

Do not silently guess status mappings or counselor assignments. Preserve source fields and stop on ambiguous writes.

User requested preserving all source status options and creating counselor accounts for original lead assignments. Verified source staff emails are required; do not guess addresses.

Username accounts use reserved non-deliverable identifiers; password recovery requires administrator handling or verified real email.

Distinct source leads sharing contact details remain separate. Source consent flags are preserved but do not yet configure communication restrictions; prevent outbound use until reviewed.

Migration records are create-only; modified target leads are reported during reconciliation, not overwritten. The source-scoped target lock does not block other CRM writers.

Journal intent binds source data and mapped values. Inspecting an absent target is not proof a delayed write cannot arrive.

Recheck owner scope and create under existing lead and staff-access locks; retain them after uncertain outcomes for operator reconciliation.

Only a definitive HTTP 409 can be treated as a busy lock; never automatically retry timeouts or ambiguous writes.

Compare a fresh Espo export before cutover and do not infer that unchanged source data or automatic delta migration exists.

User requests descriptive branch names without the agent name, and only necessary branch isolation.

A pending lock belongs to an import run only when its stored key and opaque owner match the journal; inspection never removes locks or treats absence as proof of no delayed write.

A bounded live scan is advisory, not transactional; retain per-write live checks and coordinate writers.

Loading metadata recovery does not publish or change the article until the user saves; a changed session hides the draft until the editor is reopened.

Automatic metadata recovery writes only selected fields and preserves stored body/media; existing unreviewed drafts block autosave.

Visual editor recovery uses the existing private article draft and HTML review path, preserving protected markup and rejecting another body draft rather than silently replacing it. Structural-operation form recovery remains a separate unfinished requirement.

New visual drafts retain block changes with the recovery HTML. Older clients cannot silently replace a draft containing these changes; users must review or discard it. Legacy recovery drafts remain readable.

A structural form is kept with the private visual draft without applying it to the article. Clients that do not carry the form and unrelated HTML replacements must not silently discard it; explicit draft cancellation uses the checked revision.

Detailed lead exports are separately opted into and limited to global management because they contain saved source details. A bounded live scan rejects excess records or bytes; it does not claim a consistent snapshot or include linked records.

Espo source fields use distinct prefixed CSV columns and a bounded union across source headers. Invalid legacy source rows remain in the JSON field and are marked unavailable; export never silently treats them as fully expanded.

Offline follow-up creation uses the saved lead version and server-issued submission ID. A changed lead or uncertain write requires explicit review rather than silently creating a task under a different assignment; the existing audited task identity provides retry deduplication.

Communication review treats an absent preference as unknown and malformed values as needing review. A do-not-contact restriction overrides a recorded permission in the review; no status implies marketing consent.

Document request history records an explicit staff action without initiating or asserting customer delivery. Idempotent event IDs, current lead scope and existing locks protect retries; team-restricted access follows existing activity policy.

Document replacements retain previous files. An explicit linear link supersedes the earlier record for checklist readiness; individually moving a linked version is refused to preserve its chain. The private chain collection and coordinated writer/client rollout are prerequisites for enabling.

Ghost featured normalization accepts only boolean or numeric 0/1 values. Existing imported posts are not overwritten; source checksum compatibility is preserved, and historical reconciliation needs review.

Historical Ghost featured discrepancies are reported for editorial review; the comparison never writes Appwrite and does not infer that staff edits should be overwritten.

Featured ordering is separately gated and scans at most 10,000 published records, failing closed rather than silently omitting articles; a verified index is needed for larger collections or lower request cost. Ghost and chronological feeds retain their ordering.

Availability is explicitly selected rather than inferred from an empty calendar. Weekly windows are informational until booking integration is implemented; no leave or overnight support yet.

Displaying counselor hours does not imply an appointment slot is free or prevent outside-hours bookings. Existing server-side appointment conflict checks remain authoritative.

Counselor availability enforcement is separately opt-in and fails closed for missing or invalid schedules; previously completed idempotent bookings and non-time edits remain available. No override or leave model exists yet.

Overnight availability is represented by an end earlier than the start; equal start/end is invalid. A separate gate and client capability protect old clients from silently overwriting overnight hours.

Days off are inclusive local dates with no private reason stored. Disabling leave editing does not bypass stored dates during enabled booking enforcement; malformed stored dates fail closed.

Availability overrides require a current global manager and a nonempty reason. Overrides are only for known outside-hours/day-off slots, are audited, and never bypass appointment conflicts, missing or invalid schedules.

Detailed Espo reconciliation reports contain ordinals, generated IDs and changed-field names, never raw source values, and must be created outside the repository without overwriting an existing file. Inventory claims are review hints, not proof of deletion.

Offline lead edits apply through the shared online mutation, including closure, custom-field and next-action rules. Stable submission audit and lead markers distinguish acknowledged or uncertain writes; stale changes require review.

Recorded communication permission is a review filter, not marketing consent or permission to send. Keep this status out of saved views until client compatibility can be guaranteed; bulk edits recheck it under existing locks. [[Sessions/2026-12-08-permission-filter]]

Mobile bulk lead changes stop when an item has an uncertain outcome or the manager loses access, and report remaining items as not attempted. [[Sessions/2026-12-08-mobile-bulk-leads]]

Routing specialties apply conjunctively; missing values never satisfy a configured restriction, and no eligible counselor leaves the enquiry unassigned. Team reference matching does not infer a separate branch. [[Sessions/2026-12-08-routing-specialties]]

When branch routing is enabled, branch comes only from the enquiry's active team directory record. Existing branch restrictions cannot be cleared by older clients or bypassed by disabling branch matching. [[Sessions/2026-12-08-routing-specialties]]

A saved communication-preference record takes precedence over the original intake language even if its language is empty. Original intake data is not treated as marketing consent. [[Sessions/2026-12-08-intake-language]]

Espo apply requires a separate matching current export before opening the target or journal. A file comparison cannot prove source freshness or stop concurrent source changes. [[Sessions/2026-12-08-espo-source-guard]]

A cooperative import pause is checked only between fully handled records and is not a substitute for uncertain-write or crash reconciliation. It applies only to runs started with the explicit option. [[Sessions/2026-12-08-espo-source-guard]]

Permission-filter views use a separate namespace and explicit mobile capability to prevent old releases from silently dropping the filter; activation requires mixed-version acceptance. [[Sessions/2026-12-08-permission-filter]]

Reserve an offline manual enquiry token before draft storage to prevent reuse. If the subsequent draft write fails, require an online refresh instead of risking duplicate submission. [[Sessions/2026-12-09-offline-manual-enquiry]]

When availability-aware routing is enabled, missing or invalid schedules and leave exclude a counselor; do not silently treat missing availability as available. [[Sessions/2026-12-09-routing-availability]]

Consultation summaries are requested explicitly and disclose bounded scans; team counts are scoped by current lead team. [[Sessions/2026-12-09-consultation-summary]]

Consultation summary export rescans current scoped data and rejects truncation rather than exporting partial totals. [[Sessions/2026-12-09-consultation-summary]]

Personal consultation history is restricted to currently assigned enquiries; historical credit does not grant access after reassignment. [[Sessions/2026-12-09-personal-consultations]]

Offline manual enquiries freeze before transfer and retry the same ID; uncertain storage/network outcomes are reviewed instead of generating a replacement. [[Sessions/2026-12-09-offline-manual-queue]]

CSV review is explicitly non-mutating; a reviewed mapping is not approval or a substitute for target preflight, coordination and recovery. [[Sessions/2026-12-09-csv-review]]

CSV target preflight reuses the create-only importer assessment instead of separate duplicate rules. Its bounded live scan is advisory, and no result authorizes a later write.

CSV job inputs use a private external service-owned directory with immutable input hashes. Staging never starts an importer; interrupted jobs are not automatically retried.

A worker uses a durable local single-worker lock and existing source/lead/staff target locks; ambiguous writes retain locks for supervised reconciliation. Replaying a previously started job is refused.

CSV execution requires explicit approval from the job creator and a fresh preflight. Atomic, hash-bound request markers are mandatory; started jobs are never automatically retried.

Never delete requested or started job evidence through the CRM. Unrequested deletion shares an exclusive per-job operation lock with request publication and requires explicit creator confirmation.

Recovery inspection reports journal/target evidence without asserting worker stoppage or releasing locks. A shared local worker lock may belong to another job.

Recovery reports must not equate matching records or lock state with a stopped worker or exhausted network requests. Lock release and retries remain supervised.

Completed-job retirement requires creator confirmation, current admin access, complete journal, no retained source lock and an all-matched unchanged live comparison. It preserves audit evidence and fails closed on interrupted deletion.

Retention lock ownership tokens bind recovery to the saved intent. Explicit human confirmation of stopped operations and requests is required because lock state alone cannot establish quiescence; legacy/changed evidence fails closed.

Confirmed-write recovery never retries an import or deletes a foreign lock. Because Appwrite lock deletion lacks compare-and-delete, an operator must verify stopped requests and exclusive maintenance independently; ambiguous responses require stopping and inspecting the audit.

Unconfirmed write recovery requires a separate acknowledgement beyond stopped/drained and exclusive-maintenance attestations. An absent target record is not proof that a delayed request cannot still finish.

Current-stage age is the elapsed time since the latest consistent completed stage-change audit, never inferred from lead record updates. Audit timestamps may precede saves; the report is live, reference-ordered and limited to 10,000 browsable records.

Cohort denominator is unmarked enquiries in a UTC creation month, including closed enquiries; numerator is the exact current Converted stage. This is not proof of enrollment or a historical conversion rate. Current source and current team may change; live scans are not snapshots.

Application cohort denominators use unmarked current enquiries by UTC creation month. Each enquiry counts once if it has any current case and once if it has a current education case marked Enrolled. Invalid case type/stage makes enrolled state unknown unless another valid enrolled case exists; unknowns are excluded from that rate. These are not historical milestones or verified enrollment.

Document readiness uses only applied checklist categories and the existing scanned, expiry and supersession rules. No applied checklist is unknown, not complete. Documents are shared by enquiry across cases; page CSV includes case references and institutions and is audited.

Campaign intake uses an optional per-enquiry choice and current-page labels only; aggregate reporting and any cross-page attribution remain separate work. See [[Sessions/2026-12-09-intake-attribution]].

Historical activity pages revalidate current access instead of relying on earlier page authorization, and explicitly disclose that live changes can move records between pages. [[Sessions/2026-12-09-activity-history]]

Lost-reason CSV requests re-run and reject incomplete or changed live scans rather than export an apparently complete stale result. [[Sessions/2026-12-09-lost-reason-export]]

CSV job clients clear previous confirmations and evidence after uncertain actions; a new status read is required before another request. This does not establish that any worker or network request has stopped. [[Sessions/2026-12-09-csv-job-safety]]

CSV staging uses a stable client-known job identity only with a coordinated default-off capability. A partial private directory is preserved for operator review rather than assumed safe to overwrite. [[Sessions/2026-12-09-csv-stage-recovery]]

CSV staging persists only opaque IDs locally before sending; forgetting a reference does not remove the private job, and server ownership checks remain mandatory. [[Sessions/2026-12-09-csv-stage-recovery]]

A retained CSV staging intent takes precedence over a manifest and is shown as uncertain; it never authorizes a retry, deletion or inference that a writer stopped. [[Sessions/2026-12-09-csv-stage-recovery]]

Deleted unrequested CSV job IDs remain reserved rather than being recycled. An incomplete or contradictory deletion remains uncertain; retention of reservation metadata needs a separate safe policy. [[Sessions/2026-12-09-csv-stage-recovery]]

Interrupted private CSV deletion must require explicit supervision, evidence checks and independently established writer quiescence; automated cleanup is not authorized. [[Sessions/2026-12-09-csv-deletion-recovery]]

Ghost featured reconciliation requires explicit review and current article authorization/version checks; the comparison report itself performs no writes. [[Sessions/2026-12-08-ghost-featured]]

Unfinished visual link addresses must be resolved or explicitly cleared before saving or changing article structure; the private draft does not apply them automatically. [[Sessions/2026-12-08-visual-recovery]]

Interrupted CSV staging may only be resolved when the full immutable job matches its retained intent and an operator independently confirms all writers and requests are stopped under exclusive maintenance. [[Sessions/2026-12-09-csv-stage-recovery]]

Monthly finance sharing discloses full-month private expense details and requires explicit confirmation; export uses the existing owner-only audited services. Unconfirmed budget writes must not be blindly retried. [[Sessions/2026-12-09-mobile-finance-readiness]]

Finance reads revalidate current ownership before returning and the mobile screen requires online access revalidation after backgrounding while preserving drafts. [[Sessions/2026-12-09-finance-access-continuity]]

Finance device drafts are explicit, encrypted, owner-bound and never submitted automatically; an uncertain attempt preserves its exact submission ID and details. [[Sessions/2026-12-10-finance-device-draft]]

Filtered expense export is recalculated and audited on the server; search terms are not written to audit records and the UI identifies the live re-read. [[Sessions/2026-12-10-finance-filtered-export]]

- Expense status recovery does not treat an absent record as proof of a failed submission; only a freshly rechecked matching or voided record permits explicit local draft clearing.

Approved video URLs are normalized to a strict YouTube-nocookie or Vimeo player address; arbitrary iframe HTML and playback parameters are rejected. Existing Ghost public output keeps its prior sanitization.

Native video operations use a separate default-off capability; older clients continue treating video markup as protected. Unfinished forms follow existing private visual recovery safeguards.

Offline enquiry detail is opt-in, minimized, read-only and limited to five snapshots; access changes cannot be verified offline. Expiry limits display, not guaranteed physical deletion. [[Sessions/2026-12-10-offline-enquiry-snapshot]]

Offline expense preparation requires an explicit fresh owner-authorized online read and consumes the blank form before storing a draft. A lost preparation is recreated online rather than risking submission ID reuse. [[Sessions/2026-12-10-mobile-finance-offline-preparation]]

Multiple device expense drafts use an atomic two-bank array with independent submission IDs; the old single-item representation is retained when only one draft remains. Older clients cannot read a multi-draft array and require a tested rollback procedure. [[Sessions/2026-12-10-mobile-finance-draft-queue]]

UI alignment uses the repository logo and existing ProConsulting pink, blue and navy. Optional offline Finance summaries remain available inside an explicit disclosure; access checks and workflows are unchanged. [[Sessions/2026-12-10-finance-ui-alignment]]

## Expiry review scope

Query counselor-owned enquiry IDs before document metadata to avoid exposing other staff's private document pagination. Fail closed above 5,000 owned enquiries, exclude superseded versions and use a visible limited state when safe pagination cannot continue. Actual Appwrite query compatibility and load remain release gates. [[Sessions/2026-12-10-document-expiry-review]]

Expiry team review uses current team membership and active-team checks with an owned/team enquiry ID scan before document queries. Native team presentation is read-only until separately scoped review actions are implemented. [[Sessions/2026-12-10-document-expiry-review]]

Native team expiry edits reuse the existing scoped review mutation and require an unchanged expiry, version and current replacement chain; metadata changes do not assert that file contents were reviewed. [[Sessions/2026-12-10-document-expiry-review]]

Document-expiry pagination uses an authenticated encrypted, one-hour cursor bound to the staff identity, role and team; this avoids exposing hidden record identifiers while allowing empty pages to advance. Scope remains revalidated on every request, and rotation of the session secret invalidates old cursors. [[Sessions/2026-12-10-document-expiry-review]]

Team expiry preview uses the existing private document storage and an isolated native cache copy, with fresh page revalidation before the system viewer. It is separately default-off; external viewer copies cannot be remotely revoked. [[Sessions/2026-12-10-document-expiry-review]]

Native duplicate contact-field comparison requires its own default-off flag in addition to the existing mobile and shared duplicate review gates, and reuses current global-manager and lead/version checks. It leaves original submissions untouched. [[Sessions/2026-12-11-duplicate-field-comparison]]

Duplicate contact reconciliation prepares an editable shared-profile suggestion only after rechecking the two enquiry versions and current profile. It requires a separate reasoned save and does not overwrite original submissions. [[Sessions/2026-12-11-duplicate-field-comparison]]

Duplicate contact drafts permit per-field choices from both enquiries; each chosen value and both compared versions are rechecked before draft preparation, and the existing shared-contact save remains separately versioned and reasoned. [[Sessions/2026-12-11-duplicate-field-comparison]]

Web duplicate-contact draft links carry identifiers, versions and choices only; the server re-fetches and checks actual values and management access. Saving remains a separate versioned shared-profile action. [[Sessions/2026-12-11-duplicate-field-comparison]]

Duplicate-derived profile saves carry the compared enquiry version and lock both enquiries in sorted order before the staff/contact locks. A separate default-off guard and server capability protect coordinated new clients; ordinary shared-contact editing remains distinct. [[Sessions/2026-12-11-duplicate-field-comparison]]

Assignment timestamps represent the server time recorded by coordinated owner writers; unknown historical values stay unknown. Existing first-response escalation timing is unchanged. [[Sessions/2026-12-11-assignment-timestamp]]

An owner mismatch is not conclusive evidence of an interrupted handoff: delegated tasks are reported separately and all inspection counts are bounded, live and non-atomic. [[Sessions/2026-12-11-handoff-reconciliation]]

Handoff linked-record repairs require a deliberately selected plan and independent quiescence; an owner mismatch alone never authorizes a change. [[Sessions/2026-12-11-handoff-reconciliation]]

Handoff repair activities are global-manager timeline evidence and explicitly identify a supervised system action; the operator identity is not authenticated by the server key. [[Sessions/2026-12-11-handoff-reconciliation]]

A server-key operator declaration is not an authenticated human identity; resolution activities and private journals mark it as unverified. [[Sessions/2026-12-11-handoff-reconciliation]]

A booked appointment handoff repair requires an active eligible assignee, pinned slot and complete conflict-free bounded calendar scan; uncertain or excessive scans fail closed. [[Sessions/2026-12-11-handoff-reconciliation]]

A missing or contradictory resolution audit is not recreated during resumption. Server-key operator declarations remain unverified human attribution. [[Sessions/2026-12-11-handoff-reconciliation]]

A reviewed prior handoff state cannot prove no write occurred because the original audit did not capture a complete before image. The staged closure records this explicitly. [[Sessions/2026-12-11-handoff-reconciliation]]

For the mobile offline agenda, optional meeting location requires both a new-client request and a default-off server gate. It uses the current scoped appointment snapshot and existing encrypted storage; old clients keep the previous projection. Do not treat it as enabled or deployed until release acceptance. [[Sessions/2026-12-15-offline-agenda-location]]

The optional Finance expense preview stores only the fields needed for a brief read-only review, limits access to one hour and requires explicit confirmation. It preserves recorded currency and does not imply that expiration deletes the stored bytes. [[Sessions/2026-12-15-offline-finance-expenses]]

## 15 December 2026 · Mobile dashboard review

The opening identifies ProConsulting once. Use the unaltered pink and blue logo on white, with a small settle and automatic exit. The preview takes about 570 ms, or 270 ms without motion. Native should use existing startup time and avoid a second logo screen. Keep the compact white mark in the Today masthead, a separate title and date and no location line.

Show meaningful progress only for unresolved tab reads. Keep navigation reachable, allow an immediate ready view and retry only the requested read. The latest permitted selection wins. The [preview](Design/Mobile-dashboard-preview.html) includes manual replay and timing controls outside the phone for review only. See [[Design/Mobile Dashboard Execution#First impression and tab loading]].

The user asked that later plans replace earlier directions. Keep the route and testing detail in [[Design/Mobile Dashboard Execution]] and the next action in [[Session Wall]]. Earlier guide paths keep links only. Retain evidence and unresolved dependencies in [[History/Checkpoint reference]].

### Native implementation approved · 15 December

The user requested actual mobile source. Keep the short original-colour logo on white, a small white mark in the home masthead, a separate day line, three appearance modes and no city subtitle. Use the shared components that exist in `src/ui`. A pending write must show review on both task lists across reconnect and restart. Never remove an open task on local save alone. The approved implementation leaves the public site, Ghost, live import and release channels untouched.

## Consent-controlled checklist email · 15 December 2026

Logging a request and setting an internal reminder remain separate from contacting the customer. A customer email is a fixed-template, staff-approved action under a current application. An expiring, server-signed preview and a single predecessor-bound private job prevent unreviewed substitutions and duplicate submissions. Timing changes to contact preference, document state or scope invalidate delivery. Only explicit email permission and an email contact channel are eligible. Use Resend for provider delivery. Keep browser and mobile capability flags off until private target and provider acceptance. See [[06 Deployment]].

## Calendar, deadlines and escalation · 16 December 2026

Show cross-midnight meetings on every overlapping office day, with the exact end excluded. Warn only about simultaneous booked appointments for the same counselor on this page. Confirm conflicts on the server. Keep calendar, inbox and task changes separate. An unconfirmed write requires a read before any subsequent attempt. Never clear application details to start a reminder edit.

## Management review · 16 December 2026

Only explicitly personalised message templates substitute approved fields. Existing text keeps its literal meaning. Missing data prevents external handoff. Deadline reports keep a consistent elapsed-time reference for up to a day while live access and task changes still apply. Incomplete scans suppress rates and unsafe export actions.

## 16 December · Review without touching production

Use one isolated local service for connected Android and CRM tests, with the real client and route code. Keep the phone demo independent and the connected Wi-Fi launcher explicitly labelled. No sample staff login belongs in the shipped client or production router. Keep a new review request private, preserve explicit publisher authority and split preview from saving. Use the same Karachi calendar at every default Finance boundary, independent of device and server time zones. Historical currency remains attached to its original record. [[01 Architecture]] · [[06 Deployment]].

## 17 December · Recheck access before returning records

A manager can lose access while a workspace request is still running. The full read now costs one additional staff lookup so the service can reject a result prepared for a different account or role. The additive viewer fields also let the client identify a late response after a switch. Server authorisation remains mandatory. Keep saved views separate from pending submissions and expense drafts when testing removal. [[01 Architecture#Staff identity on workspace reads · 17 December]]

## 17 December · Keep pending work separate

Revoking access must cover and remove saved views without losing an unconfirmed write. Preserve the account-bound queue and reconcile the existing operation before creating another record. Keep controlled response failures in the loopback test helper. These controls have no production route or CRM configuration. See [[Changes/2026-12-17#Android recovery and shared CRM]].
