---
tags: [session, continuation, active]
---
# Session wall

Generated from `session-state.json` by `npm run session:status`. Edit that structured record, then regenerate this note. Human decisions and detailed history belong in [[Sessions/2026-12-12-payment-references]].

## Resume here

**Session:** 2026-12-12-payment-references

**Active feature:** FIN-PAYMENT-REFERENCES-01

**State:** in_progress

**Objective:** Provide owner-only customer payment reference and status tracking across web and mobile.

A user saying **continue** means resume this feature's next unfinished acceptance check. Do not start unrelated modules or repeat completed infrastructure work. Verify current files and drift before trusting the checkpoint.

## In scope

- Private owner-only payment reference storage and status changes
- Lead-scoped web and native workflows with explicit reconciliation

## Out of scope

- Payment collection, accounting integration, deployment and migration

## Acceptance checks

| ID | Check | Status | Evidence or exact gap |
| --- | --- | --- | --- |
| PAYMENT-SERVICE | Provide owner-only scoped payment records with versioned changes, audit and recovery. | pending | Separately gated owner review can compare an owner-supplied device fingerprint against exact current payment evidence and records it in a separate idempotent owner-only activity. The comparison does not authenticate a device, verify writer drain or clear a marker. Synthetic create/update, mismatch, lost-ack, compatibility and API checks plus full web verification pass; target and distributed-lock acceptance remain pending. |
| PAYMENT-CLIENTS | Connect owner-only web and mobile workflows. | pending | Native 08c12d7 and 3997cff are local only. Capability-gated review sends the fingerprint only with explicit owner review and permits an entered audit ID when discovery is limited. Native typecheck, lint, 480 tests and Android/iOS exports pass. Device, independent quiescence and safe disposition remain pending. |
| PAYMENT-RELEASE | Verify private target schema, authorization, device and rollout. | pending | No target schema, deployment or device checks. |

## Exact next actions

1. Design and verify a supervised disposition that authenticates the operator and independently establishes writer quiescence. A matching owner-supplied fingerprint is not device authentication and cannot clear a marker or release a lock.
   Files: `app/admin/payment-reference.server.ts`, `scripts/payment-reconcile.mjs`, `tests/payment-reconcile.test.mjs`, `/Users/fidaali/Proconsulting-App/src/payment-attempt.ts`

2. Verify the disabled review gates, role isolation, actual Appwrite locking and failure/restart behavior in a disposable target and on a device; resume the W1 synthetic browser baseline when browser access is available.
   Files: `tests/payment-reference.test.mjs`, `scripts/appwrite-schema.mjs`

3. Await Hermes verified maintenance and recovery evidence before Espo import; retain original journal and locks.
   Files: `context-vault/Sessions/2026-12-12-espo-reconcile-reliability.md`

## Known risks and unfinished work

- Appointment/case reminder adapters remain separately gated; external provider delivery is not configured.
- Crash-left cycle/lead locks fail closed; recovery requires stopping their owners before targeted operator removal. No expiry takeover.
- Task creation/change audit acknowledgments can be ambiguous; inspect recorded task ID/current version before retrying to avoid duplicate work.
- Reminder inbox scans 25 stored records per page; task lists still cap at 100. Escalation remains a follow-up source feature; recurrence and snooze are locally accepted, release remains gated.
- Runtime health is stale after three minutes without a recorded cycle; a long cycle or delayed clock can also cause stale status. No external alerting provider is configured.
- VPS deployment, Nginx/TLS/PM2 reboot smoke checks and production worker activation remain unperformed.
- Application ownership transfer is multi-record and not transactional; an interrupted handoff can leave metadata ahead of the lead owner. Existing current-lead scope checks hide records from the wrong counselor; retry/reconciliation still needs feature acceptance.
- Scheduling writes share one calendar lock. Partial handoffs may need operator retry, and moved slots remain reserved on the target calendar while the lead remains with its prior owner.
- DOC-01 requires three additive Appwrite attributes and a trusted configured ClamAV daemon. Actual daemon acceptance and target-host smoke checks are pending.
- Legacy files have no scan marker and require a scanned replacement before download or review. Uncertain uploads require the targeted operator procedure.
- TEAM-01 release requires additive staff schema and actual Appwrite session revocation verification. Ambiguous profile or final lead assignment writes retain locks and require targeted recovery.
- REPORT-01 counts describe a bounded live scan rather than a database snapshot. Export above 10,000 records requires a future bounded export workflow.
- CRM-02 manual entry and contact search require additive lead fields and indexes before rollout. Older phone values that cannot be normalized remain searchable by name or email.
- Consultation release requires the private Appwrite collection and index smoke checks.
- Finance application rollout remains pending despite the live base CRM. Mobile Finance is not in the published OTA.
- Encrypted cold-start read-only mobile cache and compatible offline OTA are implemented; physical-device acceptance and offline edits remain pending.
- Native follow-up writes clear saved offline workspace before submitting. A cache-clear failure prevents the write; uncertain results require detail reload and potentially audit reconciliation.
- Escalation settings directory uses the first 100 active staff. Global managers only; elapsed hours are not business-hour SLA. Unknown staff-setting writes require targeted lock reconciliation; schema and activation remain deferred.
- Task classification/date schema remains unapplied. General/Normal are display defaults; historical completion dates are not backfilled. Classification unknown-write/audit locks require operator reconciliation. Native cache drops unrecognized future metadata types.
- Delegation release requires additive binding fields and coordinated API/native/worker acceptance; legacy downloaded information cannot be retroactively erased. Candidate roster is first 100 active staff plus eligible lead owner; unknown delegation writes retain locks for targeted reconciliation.
- Task advance reminder offsets require optional task/notice attributes and coordinated API/worker/native acceptance before enabling. Advance delivery is in-app only; native settings require online detail access.
- Appointment timing rollout requires additive appointment/notice fields and matched API/worker/native versions. Enabled default is one day and one hour; bounded catch-up may create two configured notices before start. One-day notices remain in-app only. Unknown settings writes/audit failures retain locks for targeted reconciliation.
- Case review rollout requires additive offset/reviewer fields and matched API/worker/native versions. Reviewer must be explicitly nominated active global management; restricted team reviewer source is staged behind separate default-off gates and requires route/rendered acceptance. Invalid assignment/deadline hides settings while application view remains available. Unknown writes/audit failures retain reconciliation locks.
- MOB-39 creates queued work only from an online-loaded enquiry form. Saved-enquiry cold-offline creation is separate MOB-40. Queue holds five immutable notes, is not a backup, and requires matching identity API plus sign-in for legacy sessions; sync is explicit foreground-only. Native source remains local without a remote; handset and publication gates are deferred.
- CRM-04 contact_profiles schema is source-only and CRM_CONTACT_MASTER_ENABLED stays default-off. Shared corrections do not propagate to original enquiries/search keys/consent/outbound recipients. Ambiguous audit/write retains anchor/staff/contact locks requiring targeted reconciliation.
- MOB-44 target scanner/owner API, physical device and OTA acceptance remain pending; uncertain receipt attachment requires targeted lock reconciliation.
- Note corrections cap 100 revisions, scan ten batches and cannot detect deletion of an entire tail of revisions. Target performance, physical-device and deployment acceptance remain pending.
- CRM-09 pipeline runs 12 scoped stage queries per load, capped at 25 per column. Target performance remains unverified.
- CRM-10 stays default-off until synthetic target role/race acceptance and coordinated release; uncertain writes retain locks for reconciliation.
- CRM-11 remains default-off until target synthetic scope, concurrency, report and recovery checks. Uncertain transfer or audit retains both lead locks and staff lock. Full merge remains unfinished.
- CRM-12 stays default-off until synthetic target role, concurrency, reminder and recovery checks pass. Uncertain writes retain both lead locks and staff lock. Full duplicate merge remains unfinished.
- CRM-13 remains default-off pending target synthetic release checks. An uncertain transfer retains the global calendar lock plus both enquiry and staff locks until targeted reconciliation. Full duplicate merge remains unfinished.
- CRM-14 stays default-off pending document review-version schema and target synthetic access/scanning/recovery checks. Uncertain moves retain both enquiry and staff locks; legacy unscanned downloads remain blocked. Full merge remains unfinished.
- CRM-15 is default-off pending target synthetic scope, cycle, query and recovery checks. Uncertain repoints retain three enquiry locks and staff lock. Full duplicate merge remains unfinished.
- CRM-16 remains default-off pending target access and partial-write recovery checks. A partial write can leave mixed date versions; both enquiry and staff locks require targeted reconciliation. Full merge remains unfinished.
- CRM-17 remains default-off pending target synthetic access, stale-write and recovery checks. Priority is selectable; contact details, stage and attribution remain historical. Full duplicate merge remains unfinished.
- MOB-45 is default-off pending matching server/native release, target and device acceptance. Native can review and archive only when dependencies are resolved; linked-work transfers and full merge remain unfinished. Uncertain archive requires reconciliation.
- MOB-46 is default-off and requires matching server/native versions and target/device acceptance. An uncertain task move needs administrator reconciliation; other linked-work transfers and full merge remain unfinished.
- MOB-47 requires matching server/native versions, mobile flags plus relevant shared feature flags and target/device acceptance. Partial date outcomes require administrator reconciliation; full merge remains unfinished.
- MOB-48 requires matching server/native releases, mobile and per-kind shared flags and target/device checks. Uncertain moves need administrator reconciliation; appointment moves may retain the global calendar lock. Full automatic merge remains unfinished.
- CRM-18 readiness reflects configured controls, not target schema or permission verification. Individual reconciliation remains explicit; no automatic bulk merge. Target/device/deployment acceptance remains pending.
- CORE-02 compares currently stored original submission fields on retry. Out-of-band edits to those fields can cause a conservative conflict; submission IDs remain opaque and case-sensitive. Target and production rollout remain unverified.
- REMIND-11 is default-off and source locally accepted. Optional lead marker/index are unapplied. Elapsed-minute delay is not a working-hours SLA; existing manual tasks do not suppress generation, and partial states require targeted reconciliation.
- REMIND-12 policy is not connected; the 400-day limit can yield indeterminate results for sparse schedules. The 758ms cold synthetic batch is not target workload verification. Settings, worker, web/native inbox and release remain pending.
- REMIND-12 adds optional firstResponsePolicy staff schema in source only. The default-off settings service has no user interface or worker consumer; do not apply or activate until feature acceptance.
- REMIND-12 worker/inbox source staged but not accepted: 25-item stage page uses in-memory cursor, notification policy hash requires additive schema, and stale-scope/concurrency/worker failure tests remain incomplete. 400-day limit can suppress old sparse cases. Mobile mapping and release are pending.
- REMIND-12 worker now resets its cursor when a cycle throws, avoiding persistent invalid-cursor retries. Synthetic tests cover 26-item paging and stale-scope checks but not real Appwrite cursor/index behavior or deterministic concurrent mutation interleavings.
- REMIND-12 indeterminate working-hours evaluation now degrades worker health and emits a non-applicant-specific status; old sparse schedules still need an exact bounded-progress solution.
- REMIND-12 resumable slices are unconnected; persisted progress must be validated and bound to lead/version/recipient/policy, with safe retry, restart, access and schema handling before use.
- REMIND-12 now stages private first_response_progress records for long schedules. Ambiguous or delayed progress writes, restart and target access/load require explicit checks; a late write may cause repeated calculation. Old 400-day direct evaluation is only bypassed after bound progress is accepted. No schema or activation has occurred.
- REMIND-12 ambiguous progress writes now retain both lead and staff locks; recovery requires stopping writers, ensuring the remote request cannot complete late, inspecting the bound progress and releasing only verified locks. Target procedure and restart behavior remain unverified.
- REMIND-12 progress records are retained when a lead version or manager policy changes; old records are not automatically cleaned. Separate-process restart and delayed-write behavior were tested against a synthetic local HTTP server, not target Appwrite.
- REMIND-12 worker now limits each lead/manager computation to a 30-day slice, but 25 leads multiplied by the active manager roster can still create long cold cycles; synthetic 25-slice/five-zone benchmark took 2087ms without HTTP overhead. Progress retention policy is undecided; no automatic deletion. Local browser use is disabled in Work settings.
- First-response worker selects eligible configured recipients from a cycle-start roster and rereads each under the staff lock; policies newly enabled after that snapshot are picked up in a later cycle. The full active-staff roster and up to 25 enquiry candidates are still scanned, so target load remains unverified.
- CRM-19 no-first-contact is stage-based (New and Attempting contact), not evidence of a logged conversation. Browser use is disabled in Work settings; native/device and target Appwrite multi-stage query acceptance remain pending.
- CRM-20 reference search requires explicit ref: prefix and exact case-sensitive document ID. Native rejects older servers lacking explicit capability. Target Appwrite query and visual/device checks remain pending.
- CRM-21 contact attempts are explicit timeline records only: they do not update stage, first-response metrics or escalation and do not send messages. Feature flag defaults off; rendered native/device, target access and coordinated release remain pending.
- CRM-21 contact outcomes still do not update a first-connected projection. Any integration with first-response views requires scoped, retry-safe event/projection writes and explicit legacy unknown semantics; do not infer connected status from absent historical records. Native static render used stubs, not device or interactive verification.
- CRM-21 first-connected projection is default-off and records the first successful contact logged after enablement; absent values remain historically unknown. Event/projection uncertainty retains lead/staff locks. Stage-based discovery and reports do not yet consume the projection; optional schema and target recovery remain unverified.
- Projection-enabled pre-contact discovery relies on two empty-or-null Appwrite queries and new indexes, which have not been verified or applied on the target. Missing markers remain historically unknown. Reports count recorded evidence, not an actual contact rate or historical first-response time.
- CRM-22 monthly intake uses UTC creation months and current source values within the bounded ID-ordered scan; above 10,000 results are incomplete. Invalid and future creation timestamps are excluded. Target, visual/device and coordinated release are pending; restricted mobile managers use web.
- CRM-22 CSV exports aggregated top 20 current-source groups plus a distinct remainder group per month; no raw applicant data. Export rejects scans over 10,000. Native export and target/visual/device acceptance remain pending.
- CRM-22 native shares aggregate CSV as text through the operating system; recipient apps may not save a CSV file and the share action itself cannot be revoked after it opens. No native file attachment or device acceptance yet.
- CRM-23 workload counts current lead owners, not historical counselor activity or task counts. Converted, lost, not eligible and archived are excluded; unknown stages are separately counted. Top 20 assignees are named with others aggregated; at most 10,000 ID-ordered leads are scanned. Native restricted managers remain web-only. Target, visual/device and release remain pending.
- CRM-23 drill-down is a live paged query that can change after the bounded report scan; count and list can differ after reassignment or concurrent updates. Invalid owner IDs cannot be opened; unassigned drill-down is not implemented. Target owner/stage/team query and index acceptance remains pending.
- CRM-23 unassigned means owner is empty or null; malformed whitespace owner is shown as an unavailable assignee instead. The empty-or-null OR query requires target Appwrite/index verification before release.
- CRM-24 counts stored open task records by current task owner, including records whose lead may be unavailable; it is not historical attribution. At most 10,000 ID-ordered tasks and 20 named owners are shown. Team-restricted managers are denied. Target status/cursor/index and load, visual/device and release remain pending.
- CRM-24 drill-down lists current open tasks by owner in due-date order; it is live rather than a snapshot, does not filter individual deadline buckets, and orphaned tasks may not open. Target owner/status/sort and unassigned OR query/index acceptance is pending.
- CRM-24 filtered owner lists scan up to 10,000 open tasks for the owner on each load, ordered by ID, and classify using fresh server time; counts may differ from the earlier global summary or change between pages. A truncated scan is disclosed. Target query/index/load and native device remain unverified.
- CRM-25 measures the lead document update timestamp, not last contact or activity: linked notes, calls and tasks may change independently. Lists are live and can change between pages. Target update-time/stage/team query/index, mobile device and coordinated release remain pending.
- CMS-04 offline route validator checks consistency only; it does not verify production traffic, aliases, encoded-path equivalence or actual redirect behavior. Untagged content, exported page, media and staging acceptance remain unresolved. Public Ghost remains active.
- CMS-04 dry-run media inventory now includes feature images plus sanitized inline images, but does not establish remote availability, rights, all linked resources or visual equivalence. A separate private dry-run report was created without replacing the prior apply report; no public provider was changed.
- CMS-04 candidate link inventory comes from sanitized anchor HTML and is not exhaustive. Query strings and fragments are omitted from saved targets, with their presence flagged; unmatched targets need manual review and may be non-blog pages. Source origins and actual routes remain unverified.
- CMS-04 HEAD availability check returned successful image content-type headers for 30 references on 2026-12-03, without following redirects or inspecting bytes. Query-bearing links may expire; rights, file size, content and future availability remain unverified.
- CMS-04 bounded GET signature check found matching declared type signatures for 30/30 referenced images on 2026-12-03, but does not fully decode or malware-scan images, determine rights or guarantee future URL availability. No image bytes were saved or migrated.
- CMS-04 current link review on 2026-12-03 returned HEAD 200 for 11 of 12 distinct candidate targets and HEAD/GET 404 for one. No redirects were followed, page bodies inspected or historical behavior established; the private indexed report identifies the candidate for review.
- CMS-04 private link issue report binds to the exact inventory and identifies the current 404 in two source posts; no exact planned destination path matched. The digest protects against accidental stale inventories, not tampering, and no redirect was inferred.
- CMS-MOB-01 article overview is metadata-only: native full body, creation, editing, media and publication remain unimplemented. Content-only workspace returns no CRM data; device/visual, target and coordinated releases remain pending. Ghost remains the public provider.
- CMS-MOB-01 native article reading is online only and simplifies rich layout; unsupported embeds or non-HTTPS media are not rendered, images load only on user action, and output is bounded to 1,000 blocks/200,000 characters/5,000 text runs with truncation warning. Native creation/editing/publication, device and release remain pending.
- Native visual formatting clears a collapsed selection. Android/iOS selection events and toolbar focus need interactive acceptance; formatting may require reselecting if the platform collapses selection on blur.
- Visual editor component interactions use the deprecated react-test-renderer with synthetic React Native controls; they do not verify real native focus, dialogs or device lifecycle. Other editors have not received equivalent reconnect confirmation checks.
- Six native article confirmation workflows have synthetic reconnect coverage; real native modal behavior and end-to-end device interaction remain unverified. React test renderer emits a deprecation warning.
- CMS-MOB-01 article status/section filters remain default-off; Appwrite equality, update-time/ID ordering, indexes and pagination need target verification. Counts are live, not snapshots.
- CMS-MOB-01 title search requires the unapplied posts title full-text index and target tests for tokenization, combined filters, ordering, pagination and role revocation. Results are live; this is not substring or body search.
- Formatted-table row moves/deletion only support canonical parsed tables and require at least one body row; inserted formatted-table rows can have empty cells but cannot include tabs or newlines; unsupported inline markup remains protected. Target access/recovery and device acceptance are pending.
- Native author filtering matches trimmed input against stored names; target case/collation and combined query/index behavior are unverified, and historical names are not normalized.
- Web article discovery is default-off; target full-text/author index and combined-query behavior, browser interaction and release are unverified. Counts and pages are live, not snapshots.
- Article duplication is default-off and copies validated tags, image alt/caption and type/length-validated social fields from extra metadata; unknown tag shapes require manual review; it rejects source HTML requiring sanitization. Uncertain writes retain post:new, source post and staff access locks for operator reconciliation. Target/browser/device and coordinated release remain pending.
- Article tag management is default-off. New tags are public; imported entries are preserved, malformed shapes require review, and uncertain writes retain post/staff locks. Target concurrency, browser/device and release remain pending.
- Featured article setting is default-off and editorial only: default-off Appwrite listings label explicitly featured posts on their existing chronological page; no cross-page promotion exists. Existing imported featured status is unknown, not automatically false. Uncertain writes retain post/staff locks; target/browser/device and release are pending.
- Image description editing and Appwrite public captions remain default-off; captions render as plain text. Target access, restore, concurrency, browser/device and release acceptance remain pending; Ghost output remains unchanged.
- Revision editorial metadata restore is default-off and requires matching web/native acknowledgement. Missing fields are restored as absent; malformed snapshots are rejected. Target compatibility, browser/device and release remain pending.
- Social metadata editing and Appwrite public tags are default-off. Revision restore keeps current social fields unless the separately gated and acknowledged social restore mode is enabled; target imported metadata, HTTPS URLs, browser/device and release acceptance remain pending. Ghost output unchanged.
- Social revision restore is default-off and requires matched client acknowledgement; combined editorial/social modes pass synthetic checks; target/browser/device behavior remains unverified.
- Canonical editing and Appwrite output remain default-off. External HTTPS destinations require editorial SEO review; imported invalid overrides fall back. Revision restore retains current canonical unless the separately gated and acknowledged canonical mode is enabled. Target/browser/device and release acceptance remain pending.
- Canonical revision restore is default-off and requires matched client acknowledgement. Historical invalid URLs may remain stored but are not emitted publicly; target SEO/browser/device and release acceptance remain pending.
- Web main and metadata-form draft safeguards have synthetic coverage but require browser acceptance; unload warnings are browser-controlled and do not autosave.
- Default-off web autosave supports existing articles only and waits three seconds; closing sooner may lose edits. Discard clears the current payload but retains a version marker; backups may retain prior data. Retention, native recovery, target and browser acceptance remain open. Unconfirmed writes retain post/staff locks for reconciliation.
- Native recovery autosave covers article HTML only, is online-only and waits three seconds; other recovered metadata must be copied manually. Retention, target and physical-device acceptance remain open; mobile source has no remote.
- Recovery draft retention remains indefinite until explicitly discarded; no automatic expiry is configured. Backups can retain discarded content.
- Bulk article archive is staged default-off and is not transactional. An unconfirmed item stops the batch and may retain post/staff locks requiring reconciliation. Browser, target and physical-device acceptance remain pending.
- Web source sanitization acknowledgement and raw revision preservation are implemented locally; actual browser acceptance and release remain pending.
- CRM-CUSTOM-01 is default-off and source-only. New-stage requirements never block intake; duplicate restoration intentionally bypasses requirements as a recovery action and signals missing values. Additive schema, browser/device and target acceptance remain pending; uncertain writes may retain locks.
- CRM-COMM-02 is default-off and source-only. Its staff-recorded permission and restriction fields do not establish marketing consent or automatically block outbound communication; no provider activation occurred. Additive schema and target/browser/device acceptance remain pending.
- CRM-EDU-01 is default-off and source-only. Education profile data is not automatically copied from intake or merged between duplicate enquiries; archived duplicate profiles remain read-only. Additive schema, target/browser/device acceptance and production rollout remain pending.
- MOB-OFFLINE-01 remains staged: real Router and physical-device acceptance, target schema and release remain pending. Resume those gates when authorized; no completion claimed.
- Tag filtering scans all active memberships for a tag, materializes matches and holds staffAccessLock throughout; high-cardinality tags may delay staff mutations or time out. Query/index compatibility, load and lock recovery require target acceptance before enabling.
- CRM-TAGS-FILTER-01 remains staged and default-off; target query/load, coordinated writers, browser/device and release remain pending.
- Manual enquiry drafts require an online-issued form before offline editing. Autosave is debounced 350 ms and background/unmount flush is best effort; a sudden kill may lose the latest edits. Device storage is not a backup. An already uncertain submission remains immutable until resolved or explicitly discarded.
- MOB-MANUAL-DRAFT-01 remains staged; real Router/device/process-death and target acceptance remain pending.
- CAL-INVITE-01 remains default-off: native viewer behavior and calendar import, especially iOS Quick Look, require physical-device acceptance; downloaded or external copies can persist. Target/browser and coordinated release remain pending.
- CAL-ATTENDEES-01 is an unconnected validation helper only; no attendee data is stored or displayed. Schema, access, retries and both clients remain to be implemented.
- CAL-ATTENDEES-01 existing-booking edit is default-off; booking-time entry, connected web/API tests and target/browser/device acceptance remain. Uncertain writes retain locks until targeted audit reconciliation; attendee values must stay out of audit.
- CAL-ATTENDEES-01 booking and editing source are staged with default-off gates. Target schema capacity, actual browser/device and concurrency/recovery acceptance remain pending. A retained lock after uncertain writes requires targeted reconciliation.
- CAL-WEEK-01 shows only the signed-in staff member’s appointments starting in the chosen Karachi week; cross-boundary carry-over and team-wide views are not included. Pages scan 25, cap at 500 and can be sparse after scope rechecks; target index/performance and browser/device acceptance remain pending.
- CAL-WEEK-01 overlap and global-manager source is staged, default-off. Team-restricted managers remain unsupported; manager rows show counselor references. New query indexes are source-only and actual multi-range query compatibility, pagination under mutation, target load, browser/device and release remain unverified.
- CAL-WEEK-01 team-scoped web source uses team queue limited to 500 enquiries and cursor pages by appointment ID. It can report incomplete results after access changes; other existing team queue callers may not yet display that signal. Team-restricted native login/workspace remains unsupported because mobileStaff currently rejects it; do not relax that shared guard.
- CAL-WEEK-01 native restricted managers have a calendar-only, online-only session, not a full CRM workspace. Team screen unmounts in background and is not cached. Full native session/router/account-switch, target multi-range/index and device acceptance remain pending; all three gates stay off.
- CASE-DETAILS-01 source is default-off with a new unapplied private collection. Restricted team managers cannot use tracking yet; the web editor has no unsaved-navigation guard. A next action is only a note and creates no reminder. Ambiguous writes or audit completion retain locks for targeted reconciliation.
- CASE-DETAILS-01 now stages restricted-team tracking on web and isolated native team workspace. Native team case drafts stay in memory while backgrounded and are hidden pending fresh scope verification; process death is not durable recovery. Team discovery caps at 500 enquiries. The optional collection and five required team-native gates remain unapplied/off; target and real browser/device/router acceptance are pending.
- CASE-TASK-01 is default-off with unapplied optional task caseId/indexes. Separate duplicate case/task moves are deliberately blocked for linked work, including closed tasks; a coordinated recovery-capable move is unfinished. Existing application moves scan up to 1,000 lead tasks and fail closed above that. Team-native linked task lifecycle, offline creation, target query/worker, browser/device and release remain pending.
- Team case task lifecycle requires the new default-off mobile action gate plus existing team calendar/case gates and matching API/native versions. Ambiguous writes require audit/lock reconciliation; foreground draft checks are synthetic, not device-accepted.
- Coordinated application/task moves cap linked tasks at 100 and source scan at 1,000; pending recurrence or inconsistent chains require manual review. Partial moves retain both lead and staff locks; documented operator reconciliation is not yet exercised end to end.
- Message templates are service-only behind a default-off flag; schema/index unprovisioned. Web/native, current lead restrictions and explicit handoff are not implemented. Unknown write or final audit retains staff and template locks for targeted reconciliation.
- Manual handoff exposes the selected destination and message to the chosen external app; sending/delivery are not recorded. Phone handoff requires an explicit country code; platform URI behavior is not device-verified.
- Partner directory source and active index remain unprovisioned and default off. Requirements are unverified staff notes. Application selection snapshots text rather than linking historical applications; target cursor/index, operator recovery and physical-device acceptance remain pending.
- Reusable checklist templates support the existing fixed document categories and match service/destination exactly ignoring case. Optional schema is unprovisioned and default off. Unconfirmed writes retain locks. Actual target, scanner and physical-device acceptance remain pending.
- Document follow-up source requires checklist and case-follow-up gates plus separate default-off web/mobile flags. Exact retry preserves an existing task if a document later becomes ready; ambiguous intents/tasks retain locks and require reconciliation. No message or consent is generated.
- Inactive review measures recorded CRM activity only after a manager-chosen coverage date, skips open or pending-recurring tasks, and cannot observe external contact. Worker pages five leads per cycle with an in-memory cursor; restarts and uncoordinated activity writers can delay or stale tasks. Independent duplicate moves of generated inactivity tasks are blocked. Optional policy schema and all gates remain off; target queries, worker health/recovery, real browser/device and release remain unverified.
- CRM-NEXT-ACTION-01 is default-off and not release-ready. Common paths, duplicate moves/restores and recurrence have synthetic coverage; a complete direct-writer/worker and concurrency audit, legacy remediation, actual target query/locks, browser/device and release acceptance remain open. Delegated assignee state can change after evaluation.
- CRM-NEXT-ACTION-01 initial assignment/follow-up is source-staged, not transactional. Partial writes retain enquiry/staff locks (and calendar lock where held), and operator reconciliation is required; target crash, delayed-write, worker and device acceptance remain open. Existing first-contact intent deliberately blocks automatic replacement.
- CRM-NEXT-ACTION-01 claim with an initial task now finalizes its audit; audit failure retains lead/staff locks even after the assignment saved. Synthetic lost-ack coverage does not prove delayed target writes or cross-process recovery.
- CRM-NEXT-ACTION-01 manager review scans ten live enquiries per page and up to 1,000 linked records per collection, so it is not a snapshot or proof of readiness. Oversized histories are flagged for administrator review; detailed resolution remains incomplete. Target cursor/index/load and device/browser acceptance remain open.
- Next-action scans now query only Open tasks and Booked appointments; combined lead/status/$id query and index behavior are unverified on target Appwrite. A 1,000-active-record limit still requires administrator review.
- CRM-NEXT-ACTION-01 staged common lead/task/appointment edits now hold the staff-access lock under experimental enforcement; complete writer/worker lock audit, distributed behavior and target acceptance remain open.
- Synthetic review role-change test and pending staff-revocation checks pass; actual target cross-process access changes and lock behavior remain unverified.
- Experimental enforcement now creates a retry-stable initial nextFollowUp date for counselor-created manual enquiries; it is not a task or reminder by itself. When first-contact automation is enabled, its existing pending worker may create a task. A delayed retry may return an already-overdue date. Target and worker acceptance remain open.
- Experimental counselor manual creation now writes an initial task and lead under enquiry/staff locks; this is not transactional. Uncertain audit or partial writes require operator reconciliation. Worker and target delayed-write/device acceptance remain open.
- Manual creation pending intents now bind the original input and policy; pre-existing pending intents created before this source checkpoint may require administrator reconciliation. Target delayed-write and actual worker acceptance remain unverified.
- Manual-entry retry now verifies a pending initial task before completing its audit; missing or mismatched tasks retain locks for reconciliation. Target delayed-write and real recovery remain unverified.
- A truncated next-action scan may accept a verified valid action or exception, but cannot establish absence or invalid-only state and still requires administrator review. Target query/index and actual distributed lock behavior remain unverified.
- Web/native now display incomplete next-action scans and configured policy state. A bounded review is not proof of readiness; target queries, writer races, recovery and browser/device acceptance remain open.
- Next-action task/appointment lead-status indexes are defined in source only; target index creation, cursor compatibility and load are unverified.
- Under staged next-action enforcement, uncertain ordinary lead, task and appointment writes retain locks for administrator reconciliation; some definite failures may also conservatively retain locks. Synthetic production-lock checks do not prove target delayed-write behavior.
- Ordinary non-handoff lead updates now release locks after a definite rejected write but retain them after an uncertain write or post-save audit failure. Handoffs and closures may conservatively retain locks on definite failures after partial linked changes. Target delayed-write recovery remains unverified.
- Enquiry-scoped follow-up review is available with next-action guidance independently of delegation; restricted team managers remain excluded by the existing task-review service. Appointment-specific remediation and target/device acceptance remain open.
- Web enquiry booked-appointment review is scoped and paged; stale assignment details are hidden and require administrator reconciliation. Restricted team managers are not supported by this page. Target cursor/index and browser/device acceptance remain open.
- Team-restricted managers can now review their active team enquiry booked appointments on web; stale assignment details remain hidden with no direct reconciliation. Team follow-up remediation, target cursor/index and actual browser/device checks remain open.
- Team-restricted enquiry follow-up review now stages web pagination and complete/cancel actions; reschedule/snooze parity, dedicated web action tests, target cursor and real browser/device checks remain open. Stale assignments are hidden for administrator review.
- Team enquiry follow-up web review now supports complete, cancel, reschedule and snooze using existing validation; synthetic authenticated action checks pass. Real browser/device and target query/race acceptance remain open.
- Global managers can stage a stale booked-appointment reassignment to the current owner after version and calendar-conflict checks. Unknown writes/audits retain lead, staff and calendar locks for reconciliation. Dedicated web action, native support, target and browser/device acceptance remain open.
- Stale appointment repair is staged on native and web for global managers; uncertain writes retain enquiry/staff/calendar locks. Native synthetic draft freeze, API versions and production-mode lock tests pass; actual device/background, target and cross-process recovery remain open.
- Daily digest scans at most 1,000 candidate tasks per recipient, expires at the Asia/Karachi date boundary, and emails only a generic workspace link. Delivery is staged/off; retention, target query/locks and real provider acceptance remain open.
- Staff timezone is currently applied only to the overdue digest preview. Other staff screens may show Karachi or device time, and scheduling/digest office-time rules remain unchanged. New native sessions are needed to receive the capability flag.
- STAFF-TIMEZONE-01 source is staged; target/browser/device and real account-switch/storage acceptance remain pending.
- REPORT-LOST-REASONS-01 is default-off and requires qualification plus report flags. Counts scan up to 10,000 scoped enquiries and fetch profiles for at most 500 currently lost records; they are not transactional. Target access/load and browser/device rollout remain pending; team-only native report access is gated and staged.
- REPORT-LOST-REASONS-01 staged; target/load, actual browser/device and deployment acceptance remain pending.
- CRM-INTAKE-FILTER-01 is default-off, holds the shared staff-access lock during its bounded scan, refuses over 1,000 global matching profiles, and can combine with a ready tag index; filtered web bulk edits recheck current intake/tag before mutation. Source index needs target provisioning and load/collation testing.
- CRM-INTAKE-FILTER-01 staged; target index/collation/load, authenticated Android and deployment acceptance remain pending.
- CRM-SAVED-VIEWS-02 is default-off and needs an optional lead_views attribute. Expanded views are hidden from legacy clients; 45 expanded views per staff account are supported. Turning the gate off temporarily hides expanded views. Target schema, browser/device and release remain pending.
- EspoCRM lead migration is a new urgent user priority. No verified Espo importer or actual export was found in this repository. Lead CSV alone may not include related notes, activities, attachments or user mappings; migration and cutover are not yet performed.
- All four exported email/phone opt-out and invalid flags were blank; blank is not proof of consent. Imported source flags are display-only until communication restrictions are explicitly handled.
- Visual recovery includes structural forms but not text entered in a formatting-link input before selecting the action. Older HTML-only drafts require the separately enabled source editor; existing unreviewed drafts and uncertain writes halt autosave.
- Detailed lead CSV is a live bounded scan, not a snapshot or complete relational backup; it excludes linked records/files. Web cap 20 MB, mobile share-text cap 5 MB, both 10,000 records; target query and actual share remain unverified.
- Detailed export expands valid Espo source columns while retaining the original details JSON; malformed source rows are marked unavailable. Union limited to 256 fields and 32 KB of headers; output remains subject to the existing byte cap.
- Offline follow-up creation queues up to five non-recurring items per account and uses the saved enquiry version. Conflicts and lost-access outcomes require review; unconfirmed requests may require operator reconciliation. Actual Router, target and physical-device acceptance remain pending.
- Communication review scans up to 200 scoped records and returns at most 25 matches per request while holding the shared staff lock. Target cursor/ID queries, production contention, real device and release acceptance remain unverified; recorded permission is not marketing consent.
- Manual document request logs do not send messages or prove delivery. History scans 100 activity records per page; Appwrite ordering/index and retained-lock recovery are unverified on target. Team-restricted managers follow existing private activity restrictions.
- Document version chains require private target schema and coordinated writers; older clients may display superseded files without identifying them. Linked documents cannot be moved individually.
- Optional featured ordering scans published metadata per listing request, fails above 10,000 articles, and requires target Appwrite compatibility/load validation; ordering can shift across requests as posts change.
- Optional availability enforcement and manager overrides require coordinated gates and clients. Overrides cannot bypass missing/invalid schedules or overlapping appointments; ambiguous writes may retain locks for reconciliation. Changes require private staff schema and compatible clients.
- Espo detailed reconciliation and target claim inventory are live reads rather than a snapshot; target pagination, report handling and migration release remain unverified. No leads imported.
- Offline lead stage/priority edits remain default-off until additive schema, coordinated server/native release and target/device acceptance. Ambiguous multi-record closure or audit writes retain locks for targeted reconciliation.
- CRM-PERMISSION-FILTER-01 is connected but default-off; scans release staff-access lock between batches. Target cursor/index, per-batch load, browser/device and release remain unverified.
- Communication-permission filtering is default-off: cursor/index and per-batch load need target checks; counts are live, web intake-filtered bulk remains blocked, and permission is not saved in views. Recorded permission is not marketing consent.
- Mobile bulk enquiry changes are default-off; target access, partial-write recovery and device acceptance remain pending. The counselor selector uses the existing bounded staff list; ambiguous batches require individual review.
- Counselor specialties and branch routing remain default-off; target staff schema, active-team branch data, worker/client coordination and load are unverified. Language may be absent at intake. Existing branch restrictions fail closed if branch routing is disabled; uncertain settings writes retain the staff lock.
- Optional intake language is stored in original lead details and only initializes preferences when no saved preference exists. Real browser and target worker acceptance remain pending; no historical data was changed.
- Espo apply requires separate matching source exports but cannot prove freshness or freeze Espo. The user authorized export/import, while Chrome access is disabled in Work settings. Target, concurrent public intake, deployed status support and recovery must be verified before any live writes.
- User accepted the reviewed Espo snapshot; it may omit later source changes. Live CRM lacks eleven Espo status options: 4,990 imported source rows use them and edits on the old version may reset status. Source remains intact. Create-only import can stop partially and requires journal/lock reconciliation on uncertainty.
- The user explicitly resumed the previously paused Espo process. Do not start a second importer; a missing process or uncertain write requires journal/lock reconciliation.
- CSV deletion recovery remains default-off pending actual crash and coordinated writer acceptance; operator must independently verify quiescence and exclusive maintenance.
- Unfinished link recovery uses the existing delayed online autosave, supports at most ten addresses and needs actual old-client, device and target validation.
- Expense status inspection is default-off and read-only; absent does not prove an earlier request cannot still arrive. Physical-device and target acceptance pending.
- Finance draft inspection route corrected after direct HTTP acceptance detected a POST handler in the loader; authenticated target and phone remain unverified.
- Automatic Finance refresh is source-only; background and network interruption on a physical phone remain unverified.
- An incomplete expense confirmation is treated as uncertain and keeps the original device draft; authenticated target and phone receipt verification remain pending.
- Budget review is a live read, not proof of mutation outcome or quiescence; uncertain server locks still require targeted operator recovery.
- Optional offline Finance summary is available to the same locally authenticated owner for up to one hour; access revocation cannot be checked while offline. Physical device and secure-storage deletion remain unverified.
- Saved annual Finance aggregates are visible to the locally authenticated owner for up to one hour; revocation cannot be checked offline. Physical storage and logout cleanup are unverified.
- Personal destination summary scans up to 5,000 candidate consultations, marks partial if more exist and rechecks current ownership under the staff lock. Target database and lock duration are unverified; results are a live view, not historical ownership.
- Approved video embeds contact external YouTube/Vimeo hosts in Appwrite-backed article views. Browser playback, CSP, consent policy, target and physical-device acceptance are unverified. Ghost public rendering keeps prior iframe stripping.
- Personal summary export performs two bounded live scans and current-owner checks; it refuses detected changes or incomplete results, but is not an atomic snapshot. Target load and staff-lock duration remain unverified.
- Offline enquiry snapshot display expires within one hour or session expiry, but encrypted bytes can persist until explicit deletion or best-effort cleanup. Access reassignment cannot be checked offline. Physical device and target checks remain pending.
- Web expense recovery is in-memory only: leaving, reloading or losing the page may lose original values and requires administrator investigation. An absent status cannot rule out a late write; retained locks need reconciliation. Browser and target acceptance remain pending.
- Prepared mobile finance form is blank and owner-bound, expires within one hour or session expiry, and requires an available restored owner session. It is consumed before a blank draft is stored; interruption between these steps requires a new online preparation. Encrypted preparation bytes may persist until consumed or replaced. Target, process-death and device checks are pending.
- A single finance device draft retains the legacy storage shape; multiple drafts use a new array shape. Older clients cannot read that queue and require the updated client; do not roll back while multiple drafts exist without recovery. Real secure-storage interruption, downgrade, target and phone checks remain pending.
- UI visual review used synthetic previews only; the narrow Android capture was obscured by the Expo development menu. Actual physical-device, authenticated browser and target acceptance are pending. Team case-review source work is incomplete and must not be treated as deployed.
- Assigned first-contact escalation uses creation-time working hours and a bounded shared scan. Unknown historical contact is not proof of no contact. Optional notification owner field and target and multiprocess race acceptance remain pending; synthetic long-schedule checks pass.
- Unread summary scans up to 100 stored notices using per-record current-scope reads; target cost is unverified. Counts are live, capped and may include changing results; stale notices consume capacity.
- Personal timezone refresh runs only on online Today/More with no protected draft; skipped refresh retries on a later eligible transition. Offline workspace may retain the prior timezone until refreshed.
- Document expiry review requires version-chain and expiry/owner query support; counselors over 5,000 owned enquiries fail closed. Team web and native expiry metadata updates are staged behind separate gates; actual target and cross-process acceptance remain pending; live results can change, malformed expiries are omitted, and target query/load cost is unverified.
- Team document preview is default-off. A device viewer may retain a copy independently; the app can only remove its own temporary copy. Scope is rechecked before opening but access changes cannot revoke material already opened.
- Mobile duplicate contact-field comparison is separately default-off and exposes contact details to current global managers; target and native device privacy acceptance are pending. Historical enquiries remain unchanged; automatic merge remains unfinished.
- Duplicate-derived profile save protection requires CRM_DUPLICATE_CONTACT_GUARD_ENABLED and coordinated new web/API/native versions. Older staged clients or already-open old web forms can omit the guard; do not activate them as protected workflows.
- Assignment timestamp requires additive optional schema and coordinated updated owner writers. If old writers run while the flag is disabled, stored timestamps may become stale; reconcile before re-enabling. Historical dates remain unknown, and first-response reminder timing is unchanged.
- Updated assignment writers clear an existing date when changing owner while the flag is off, but older binaries and external writes may still leave stale dates; reconcile before re-enabling.
- Mobile Today visual hierarchy was updated using the mobile-app-ui-design skill; phone, large text and narrow-screen visual acceptance remain pending. Native commit 7d25c2d is local only.
- Duplicate stage decisions are separately gated. Only same-owner/team non-closed, non-converted enquiries qualify; actual target policy-gate and concurrency acceptance remain pending. Uncertain writes retain locks and require targeted reconciliation.
- Duplicate tag copying is separately gated and preserves source tags. Tag-set or index write uncertainty retains both lead and staff locks; pending audit/index recovery and target concurrency need acceptance before activation.
- Duplicate tag copy now requires an explicit selected array; older staged clients that omit it are rejected. Coordinated CRM/native release is required.
- Duplicate education reconciliation is separately gated. Selected blank or unknown source values can replace retained values after an explicit warning. Uncertain profile/audit writes retain both enquiry and staff locks; target and recovery acceptance remain pending.
- Duplicate immigration reconciliation is separately gated. Selected blank source values can replace retained values after an explicit warning. Uncertain profile/audit writes retain both enquiry and staff locks; target and recovery acceptance remain pending.
- Follow-up date filtering is default off. It uses UTC string comparisons and a 24-hour cutoff token; target indexes, legacy timestamp formatting, real-device navigation and concurrent updates require acceptance. Pages are live, not a snapshot, and offline filtering applies only to saved records.
- Follow-up type/priority filtering uses target OR/null queries for legacy General/Normal defaults; classification attributes and appropriate indexes must exist and be verified. Filtered pages are live and can shift under concurrent edits; target and phone acceptance remain pending.
- Manager follow-up owner filtering is separately gated and rechecks current management under the staff lock. Paged staff selection includes inactive staff; staff records removed from the directory cannot be selected from it. Target cursor behavior remains unverified. Empty/null unassigned queries, target performance and device behavior remain unverified.
- Appointment service classification is available only after booking; existing records remain unclassified. Optional schema and both feature gates remain unapplied; uncertain mutations can retain locks for supervised reconciliation.
- Offline appointment service choices depend on an unexpired cached account-scoped workspace and are rechecked online before booking. Legacy snapshots do not offer choices. Actual device and target acceptance remain open.
- Appointment service list display is scoped and gated. It is not a server-side service filter or aggregate report; actual target, browser and device acceptance remains open.
- Payment web/native source is default-off and unreleased. Private status history is source-staged; actual schema, target behavior and uncertain-write recovery remain unverified. No payment collection or provider reconciliation.
- Payment inspection reads bounded live evidence only; absent records or matching values do not prove final outcomes. It never writes or releases locks, and a 100-activity scan may be incomplete.
- Mobile retains one account- and lead-bound minimal payment attempt marker until a confirmed write; no owner-facing supervised marker disposition exists yet. Feature gates, secure storage behavior on real devices, target and recovery remain unverified.
- Payment recovery queue lists at most 25 pending histories and 25 pending audits per live page; entries may overlap or move between pages. It performs no mutation or lock release. New history state and activity event indexes remain unapplied.
- Payment reconciliation only confirms an already-visible exact-version write; it requires independently drained writers and exclusive maintenance, uses a declared but unauthenticated operator, and never releases locks. Missing records and interrupted reconciliation need a separate procedure.

## Verification

- **passed**: `npm run typecheck` (2026-12-14T11:44:00.375Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-0epuz4/typecheck.log`
- **passed**: `npm run test` (2026-12-14T11:45:00.433Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-0epuz4/test.log`
- **passed**: `npm run build` (2026-12-14T11:45:08.767Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-0epuz4/build.log`

Source inventory matches verified checkpoint: **yes**. Passing general checks does not automatically complete feature acceptance.

## External state

- **database**: proconsulting
- **ghostImportedPosts**: 30
- **ghostImportedPages**: 1
- **postPublicationState**: draft
- **blogProvider**: Ghost unchanged
- **productionDeployment**: Operator confirmed base CRM is live. On 20 November public HTTPS login, redirect and anonymous workspace checks passed. Finance routes returned 404; exact deployed revision and authenticated acceptance remain unverified.
- **workerOnVPS**: not started
- **ownerPassword**: owner must set via Appwrite Console
- **gitBranch**: crm-workspace
- **integratedUpstream**: origin/main through 0397d6d; TOEFL and service-location pages preserved
- **githubCheckpoint**: f907ed3 CRM-04 web/API source pushed on crm-workspace; native227db73 local only (no remote). No main merge or deployment/publication.
- **mainMergePolicy**: Tested features may be merged after exact release candidate review and creation of a prior-main rollback reference. No integration was performed in REPORT-01.
- **rollbackReference**: rollback/main-2026-10-29-407977c preserves the existing main baseline for release recovery
- **scheduleIndex**: posts schedule(status,publishedAt) available; live due query passed read-only with zero due posts
- **publishingWorker**: Dedicated opt-in runner added; not activated on VPS
- **browserTestData**: Synthetic phone-width CRM preview stopped after acceptance.
- **mediaSchema**: Private media collection/attributes/index provisioned; published defaults false (live default check passed)
- **mediaStorage**: Private bucket config and real disposable file/metadata round trip verified; synthetic resources removed
- **nginx**: Existing working Nginx routing reported by operator. Active CRM host, upstream and certificate await confirmation.
- **reminderSchema**: Notification source/version/due fields, unread=false default and private worker_health collection provisioned
- **reminderStorageCheck**: Private synthetic notification/health CRUD, indexed queries and anonymous denial passed; both records removed
- **reminderWorker**: Due-task-only runner verified locally, including actual synthetic CLI and SIGTERM idle exit; never activated on VPS
- **caseSchema**: Read-only cases setup preview completed; no schema changes applied
- **appointmentSchema**: Existing private collection and owner/lead query shapes verified read-only
- **appointmentWorkflow**: CAL-01 locally accepted including synthetic browser checks
- **documentSchema**: All three optional document attributes verified on target. Actual production scanner and activation pending.
- **documentStorage**: Disposable 20 MB Appwrite chunk upload, byte comparison and anonymous denial passed. Synthetic file removed.
- **documentScanner**: Synthetic Unix socket verdicts verified. Actual ClamAV daemon and target host smoke checks pending.
- **staffSchema**: Read-only Appwrite check found revocationPending and role_active absent. No schema changes applied.
- **staffAccess**: Synthetic role, handoff and revocation acceptance passed. Live Appwrite session revocation and VPS rollout pending.
- **reportQuery**: Read-only Appwrite report projection and ordering accepted with an empty synthetic owner filter.
- **reporting**: Synthetic report and CSV acceptance passed. VPS rollout pending.
- **leadContactSchema**: Both additive fields and indexes applied and verified. Built candidate intake smoke passed with synthetic cleanup. Historical backfill not run.
- **crm02ManualEntry**: Manual entry and contact search accepted locally. Broader CRM-02 work remains open.
- **consultationSchema**: Private consultation collection and indexes provisioned. Lead dependency query accepted with setup key. Production consultation workflow remains pending.
- **mobileBuilds**: EAS finished Android build 8d2da134-c48d-4f05-bc92-6062b132bd25 and iOS simulator build fa48dddc-d3e2-47ba-abad-2f4fd0b85b91. Local artifacts verified.
- **nativeMobile**: Native source and both bundles verified locally. CRM TLS hostname mismatch confirmed. VPS API rollout and OTA release pending.
- **nativeLeadEditing**: Implemented in both source trees. No VPS or OTA release.
- **auditRollout**: Appwrite leads schema provisioned. No VPS app deployment or OTA publication.
- **vpsHandoff**: Operator reports an existing VPS checkout named main and working Nginx routing. Hermes handoff starts with in-place verification. Deployed revision and CRM-specific acceptance await confirmation.
- **contactGroupSchema**: Optional field and index provisioned and verified available on target Appwrite. Synthetic link/query/unlink passed and both rows were removed. VPS application rollout remains pending.
- **duplicateSchema**: Duplicate fields and index provisioned. Target Appwrite storage smoke and cleanup verified. VPS app and runtime key acceptance pending.
- **leadViewsSchema**: Private lead_views collection and leads priority index provisioned. Synthetic storage and query smoke passed. VPS runtime acceptance pending.
- **routingSchema**: Four optional routing fields and rotation index provisioned. No other staff schema changed. Runtime release pending.
- **intakeRouting**: Queue schema provisioned; isolated worker and target query accepted. Worker activation, audit actor configuration and VPS runtime key verification pending.
- **teamScopeSchema**: Private team directory, optional staff manager scope, and optional indexed leads team field available. Aggregate scan returned no active teams, visible lead rows, or active managers. No real staff scope or enquiry assignments changed.
- **teamDirectoryAdmin**: Local administration workflow verified with synthetic staff. Target directory verified read-only. No production team or staff changes.
- **teamQueueRelease**: Read-only target query compatibility verified. No schema or data changes and no VPS rollout.
- **teamTaskEdits**: Synthetic service and built-app Chrome acceptance passed. No production records or schema changed.
- **appointmentReminders**: Opt-in source verified. VPS worker activation remains pending.
- **caseReminders**: Verified opt-in source and target deadline query. Worker not activated on VPS.
- **resendOutbox**: Private schema available. Provider fake-tested only. No credentials configured or worker activation performed.
- **staffReminderEmail**: Source and optional outbox link ready. Both production flags remain disabled; no Resend delivery attempted.
- **resendEvents**: Private ledger and indexes available; callback not registered or enabled. No sends attempted.
- **staffEmailPreference**: Optional reminderEmail attribute available on private target staff collection. No staff profile writes.
- **resendPilot**: Appwrite metadata preflight passed. Public CRM edge fails the TLS hostname check and returns 301 in place of the template’s 308. Live pilot pending.
- **contactProfile**: Local synthetic profile acceptance passed. Browser and VPS acceptance pending.
- **duplicateReview**: Synthetic acceptance passed. VPS and browser acceptance pending. No schema changes.
- **duplicateMergePlan**: Synthetic acceptance passed for read-only planning. No runtime deployment or data migration.
- **offlineAndroidBuild**: Finished f3605d77-c7c0-4ae6-8a5d-507d256f6d11. APK downloaded and package/native integration verified.
- **offlineSearch**: Mobile commit 0fdd6f9 implements saved lead/task search. Typecheck, lint, five tests and Android export passed. Not in queued APK and not OTA published. Mobile checkout still has no remote.
- **offlineCacheControls**: Native cache clear control and account-switch cleanup implemented. Missing/invalid session expiry rejected. Mobile typecheck, lint, five tests and Android export passed. Local mobile commit pending OTA and device acceptance.
- **offlineRecovery**: Foreground retry and expiry label implemented in native source. Typecheck, lint, six tests and Android export passed. APK still queued, OTA and device checks pending.
- **offlineIntegrity**: Unicode chunk integrity, failed-write cleanup, concurrent cache clear and post-edit cache invalidation verified synthetically. Mobile typecheck, lint, six tests and Android export passed. APK queued and device acceptance pending.
- **mobileFollowUpTriage**: All/overdue/next-24-hours filters and due sorting work locally on loaded or cached tasks. Mobile typecheck, lint, seven tests and Android export passed. Native build queued and OTA/device checks pending.
- **mobileLeadTriage**: Local stage/priority filters, urgent-first sort and reset implemented. Typecheck, lint, eight tests and Android export passed. Queue unchanged; OTA/device checks pending.
- **offlineOTA**: Android preview group 034fb32c-4bf8-4232-9aa5-1855d0dc6bbe published from mobile 82f27cb; update endpoint returned matching runtime 1.0.3 and update ID.
- **officeExpenses**: Private schema provisioned and synthetic storage verified with cleanup. No real expense entries. VPS release pending.
- **mobileFinance**: Native finance screen implemented locally. Server rollout required before mobile publication. Sign-in role field added; owners must sign in again.
- **expenseVoids**: Optional schema verified private. Web browser acceptance passed locally. No real expense records modified and no VPS application deployment.
- **expenseExport**: Implemented and verified locally. Initial full-suite mobile API process stalled, standalone test and repeated full suite passed. No VPS deployment.
- **financeDeployment**: Explicitly deferred by user on 21 November. Last probe: base edge passes, finance and finance-year return 404. No live changes performed.
- **officeBudget**: Private expense_budgets schema provisioned. Synthetic storage verified and cleaned. No real budget changes and no VPS application release.
- **expensePaymentDetails**: Target payment attributes provisioned and verified on 19 November. No production expense entries changed.
- **expenseReceipts**: Optional receipt metadata provisioned and schema verified. Actual scanner and VPS app rollout pending. No production receipt uploads attempted.
- **financeReadiness**: Read-only target preflight passed for expenses, budgets, activities, locks and receipt bucket. No expense rows read or written. Actual VPS scanner untested.
- **nativeConsultations**: Implemented and verified locally; mobile commits include cb1ad78 plus background draft retention checkpoint. Mobile checkout has no remote. No VPS deployment or OTA publication.
- **nativeConsultationReports**: Implemented locally and committed in mobile 345623b; no mobile Git remote, VPS rollout, OTA publication or physical-device acceptance.
- **nativeFollowUpActions**: Implemented and locally committed in mobile 0090df8; no mobile remote, production API rollout, OTA or device acceptance. Existing tasks schema reused.
- **nativeFollowUpCreation**: Shared web/native creation verified locally; mobile commit b57a0c8 has no remote. No provisioning, VPS rollout, OTA or physical-device acceptance. Synthetic built web preview stopped.
- **nativeApplications**: Locally accepted API and component workflow; mobile checkpoint a5bd16c is local only. No VPS/OTA or physical-device acceptance.
- **nativeAppointments**: Locally accepted API and component workflow. Mobile commit 86fa4ef is local only (no remote). No VPS, OTA or device acceptance; existing schema reused.
- **nativeRescheduling**: Mobile d773f7e local only, CRM changes locally verified. No remote for mobile, VPS deployment, OTA or physical-device acceptance.
- **blogStudioAuthoring**: Locally verified with a synthetic publisher and in-memory storage. No VPS release or provider cutover. Native publishing UI remains separate.
- **nativeBooking**: Mobile commit 6193625 on mobile-staff is local only. Matching API verified on crm-workspace. No VPS release, OTA publication or physical-device acceptance.
- **offlineAgenda**: Local acceptance passed. Mobile aa25bfe has no configured remote. No live query, VPS release, OTA or physical-device acceptance.
- **nativeReminders**: Mobile commit `59a0399` is local to `mobile-staff`, which has no configured remote. The CRM API must reach the VPS before publishing a compatible mobile update. Physical-phone verification, VPS rollout and OTA publication are pending.
- **nativeLeadActivity**: Mobile commit `7914a0a` is local to `mobile-staff`, which has no remote. VPS rollout, OTA publication and physical-phone checks remain pending.
- **nativeLeadNotes**: Mobile commit 29add60 is local. VPS deployment, OTA publication and physical-phone testing remain pending.
- **nativeApplicationCreation**: Mobile commit d740660 is local and the checkout has no remote. VPS rollout, OTA publication and physical-phone acceptance remain pending.
- **nativeApplicationEditing**: Mobile commit 7b5d315 is local. Roll out the CRM before publishing the compatible update. Physical-phone verification is pending.
- **nativeDocumentChecklist**: Mobile commit 94100b2 is local. VPS deployment, OTA publication and physical-phone testing remain pending.
- **nativeApplicationSearch**: Mobile commit 835216e is local. VPS rollout, OTA publication and physical-phone testing remain pending.
- **nativeApplicationDeadlines**: Mobile commit 5221988 is local. VPS rollout, OTA publication and physical-phone testing remain pending.
- **nativeApplicationLeadLink**: Mobile commit e4b7684 is local. Navigation reuses the current API. Mobile publication and physical-phone testing are pending.
- **nativeLeadApplications**: Mobile commit 76d6882 is local. VPS rollout, mobile publication and physical-device checks are pending.
- **nativeLeadAppointments**: Mobile commit b8eabd6 is local. VPS rollout, mobile publication and physical-device checks remain pending.
- **nativeAppointmentLead**: Mobile 711863e is local. Publication and handset checks pending.
- **nativeContactProfile**: Mobile e084307 is local. Server rollout, mobile publication and physical-device testing pending.
- **nativeEnquiry**: Mobile 8fe84ef is local. Server rollout, mobile publication and physical-phone testing pending.
- **nativeTaskHistory**: Mobile d603368 is local. VPS rollout, publication and handset checks pending.
- **nativeLeadFollowUps**: Mobile 0a17043 is local. Rollout, publication and handset checks pending.
- **nativeHistoryPosition**: Mobile 23f2411 is local. Publication and physical-device checks pending.
- **offlineApplicationDeadlines**: Mobile 187fcab is local. VPS rollout, publication and physical-phone acceptance pending.
- **offlineDeadlineLifecycle**: Mobile bd85c67 is local. Publication and physical-device checks pending.
- **offlineApplications**: Mobile e3a9e50 is local. Rollout, publication and physical-phone acceptance pending.
- **mobileRedesign**: Mobile 99778a6 committed locally on mobile-staff (no remote). Eleven top-level file routes, persistent shared owner and guarded push/replacement transitions verified: 20 mobile tests, real Expo Router synthetic interactions and both exports passed. Runtime 1.0.4 unchanged; Android device acceptance pending. No OTA, APK or VPS publication.
- **mobileDailyWork**: Phase 2 local acceptance complete through mobile dfd8192 (local only, no remote). 21 mobile tests, both exports, dedicated Today and lead-discovery Router browser checks passed. No native tooling, OTA or VPS release; phase 1 native acceptance deferred.
- **mobileLeadWorkspace**: Local phase 3 acceptance passed for source 3de3ee2; evidence doc committed as dad4483 in mobile checkout (no remote). Native acceptance deferred, no OTA or deployment.
- **mobileTimeControls**: Phase 4 local acceptance passed for source 435648f; mobile evidence doc 2cc1a2d is local with no remote. Application clearing/reschedule/task round trips verified synthetically; native acceptance and publication deferred.
- **mobileAccountUpdates**: Mobile f13c444 local on mobile-staff (no remote). Account/update screen, 24 tests, both exports and mocked update/restart guard checks passed. Runtime 1.0.4 unchanged; no OTA publication, native tooling or real handset delivery.
- **mobileOfflineAccountReview**: Mobile d1131cd local (no remote) fixes persisted cache status and verifies account identity. 24 tests, both exports and mocked update/busy/cache checks passed. Real native delivery remains deferred; no tooling or publication.
- **mobileOfflineAccountRecovery**: Mobile e673e4f locally committed. Typecheck/lint, 24 tests, both exports and actual Router synthetic recovery checks passed. No OTA/native tooling/deployment.
- **mobileRoleWorkflows**: Mobile role source 53c5fcc plus 0847690 cross-form protection checkpoint locally committed. Typecheck/lint, 24 tests, both exports, rendered role/recovery and account regression passed. No native installation, OTA or VPS deployment. Mobile has no remote.
- **nativeManualEnquiries**: MOB-34 mobile ffee025 source locally accepted with shared server/client/rendered tests and mobile bundles. No schema or infrastructure change, VPS deployment, native tooling or OTA. Mobile source local only; server needs deployment before new client release.
- **nativeSavedViews**: Source and synthetic acceptance passed; no rollout or schema change. Mobile source local only; matching server endpoints required before publication. Mobile checkpoint 546d9ba; CRM typecheck, 193 tests and build passed.
- **nativeAssignment**: Source locally accepted; shared/API 38 tests, mobile 27 tests and exports, synthetic Router accepted. No rollout; directory shares existing 100-active-staff cap. Mobile commit e787069 local only; final CRM typecheck, 193 tests and build passed.
- **nativeOwnerFiltering**: Mobile ba013e5 local; server/client/rendered acceptance and both platform exports passed. No deployment/OTA/schema change.
- **nativeContactEnquiries**: Mobile d73b853 local only. CRM typecheck, 193 tests/build; mobile typecheck/lint, 28 tests/both exports and rendered workflow accepted. No rollout.
- **followUpSnooze**: Mobile c202beb local only. Shared source/API/rendered acceptance passed; CRM typecheck, 194 tests and build passed; mobile typecheck/lint, 28 tests and both exports passed. No rollout.
- **followUpRecurrence**: REMIND-03 locally accepted; mobile 999c90b local only (no remote). CRM typecheck, 208 tests/build; mobile typecheck/lint, 28 tests/both exports, rendered flows passed. Optional schema unapplied, flag default-off, no deployment/worker/OTA/device acceptance.
- **taskEscalation**: REMIND-04 locally accepted; native 0bba8fb local only (no remote). CRM typecheck, 217 tests/build; native typecheck/lint, 28 tests/both exports and rendered flows passed. Optional fields unapplied and flag default-off; no worker/VPS/device/OTA release.
- **taskDetails**: REMIND-05 locally accepted; native 99f1e6b local only (no remote). Optional task fields unapplied, CRM_TASK_DETAILS_ENABLED default-off. CRM typecheck, 223 tests/build; native typecheck/lint, 28 tests/both exports and rendered workflows passed. No deployment/worker/device/APK/OTA.
- **taskDelegation**: REMIND-06 locally accepted; mobile 05c0659 local only/no remote. Optional task binding fields unapplied; flag default-off. CRM typecheck/tests/build and native typecheck/lint, 28 tests/both exports plus rendered workflows passed. No infrastructure/provider/device/publication changes.
- **taskReminderOffsets**: REMIND-07 source locally accepted. Optional task/notification attributes unapplied; CRM_TASK_REMINDER_OFFSETS_ENABLED default-off. CRM typecheck/247 tests/build and native typecheck/lint/28 tests/both exports plus rendered flows passed. Native 22b6cbe local only. No release/worker/provider/device/publication actions.
- **appointmentReminderOffsets**: REMIND-08 locally accepted; native eb98bc0 local only/no remote. Optional appointments reminder field unapplied; CRM_APPOINTMENT_REMINDER_OFFSETS_ENABLED default-off. CRM typecheck/256 tests/build and native checks/28 tests/both exports plus rendered flows passed. No schema, deployment, worker, provider, device or publication changes.
- **caseReminderDraft**: REMIND-09 source locally accepted; native 11a3160 local only/no remote. Optional case fields unapplied and CRM_CASE_REMINDER_OFFSETS_ENABLED default-off. CRM general checks and native checks/29 tests/both exports plus rendered flows pass. No schema, worker, provider, device, deployment or publication actions.
- **reminderNavigation**: REMIND-10 locally accepted: web task/escalation links use existing enabled scoped task workspace; legacy fallback intact; restricted managers retain existing403. 264 CRM tests/typecheck/build and rendered routing pass. No new schema, native changes or release.
- **offlineNotePrerequisites**: MOB-39 connected source locally accepted in native 99c8c01 (local only/no remote), extending 3710370 primitives. Stable identity API source already on feature branch. CRM typecheck/264 tests/build; native typecheck/lint/35 tests/both exports plus actual Router synthetic workflows pass. No schema, VPS, device or APK/OTA publication.
- **savedEnquiryOfflineNotes**: Native e493050 committed locally with no remote; connected source/API/cache/storage tests pass. Final dedicated UI lifecycle acceptance remains pending. No APK/OTA, device or VPS action.
- **nativeDocumentReview**: Native cb1a0b5 local only/no remote: review source accepted with 41 tests/exports and rendered lifecycle coverage. CRM matching API on feature branch; no deployment, device or publication.
- **nativeDocumentUpload**: Native f0c10b4 local only/no remote: upload source accepted; 44 tests/typecheck/lint/exports and Router mocks pass. Version/runtime1.0.5, Android6/iOS6 source configuration only, no APK/OTA/device/VPS action.
- **nativeDependencies**: Native3457bdf local only: clean install/audit0, SDK58 compatibility, 46 tests/typecheck/lint/both exports and Router regression passed. Expo58.1.0, React Native0.88.1, runtime1.0.5 source; no release.
- **androidPreviewAuthorization**: User explicitly authorized Android Studio/SDK/emulator and native live preview on1December; same Wi-Fi confirmed. Homebrew installation is in progress, not yet verified installed. Production deployment/OTA publication remain deferred.
- **livePreview**: Metro71973 LAN8081 live with Android bundle served; QR shared. Emulator39114 is live. Specific ADB UI permission question is pending; no native app-screen or phone render acceptance yet.
- **androidTooling**: Installed and verified: Studio2026.2.2.11/JBR25.0.4.1, SDK command tools22, platform tools37.0.3, emulator37.3.10, API36/build tools36/image ARM64r7. Isolated Pixel7 ProConsulting_API_36 booted with HVF; adb ready and boot_completed1; SDK58 Expo Go installed. Shell setup appended without replacing existing content.
- **emulatorControl**: User explicitly authorized ADB capture/input only for ProConsulting emulator-5554. Native blank sign-in and keyboard/Back locally accepted; authenticated/device feature acceptance remains pending.
- **contactMaster**: CRM-04 locally accepted source only. Private contact_profiles unapplied; default-off feature gate. No production/device/OTA action.
- **nativeDocumentPreview**: MOB-43 locally accepted with actual synthetic Android image/panel return cleanup. Native5c838d7 local only; production/iOS/phone remain unverified.
- **counselorSelfClaim**: Source locally accepted, default-off; mobile commit 69ba18e local only. Read-only random-identifier target basic and nested query accepted. No synthetic target data, deployment, device or OTA action.
- **duplicateConsultationTransfer**: Source locally accepted; capability default-off. No target synthetic-data test, deployment or customer record change.
- **duplicateApplicationTransfer**: Source locally accepted; default-off. No target synthetic-data testing, deployment or customer record changes.
- **duplicateAppointmentTransfer**: Source locally accepted; default-off. No target synthetic test, deployment or customer record changes.
- **duplicateDocumentTransfer**: Local source acceptance passed; default-off. No target schema, file storage or production changes.
- **duplicateReferenceTransfer**: Source locally accepted; default-off. No target synthetic data, deployment or customer record changes.
- **duplicateFollowUpDate**: Source locally accepted; default-off. No target synthetic testing or production changes.
- **duplicateFieldReview**: Source locally accepted; default-off. No target synthetic-data tests or production changes.
- **nativeDuplicateReview**: Local source accepted: native commit 354c75e has no remote; API on CRM branch. No target synthetic acceptance, deployment, device or OTA publication.
- **nativeDuplicateTaskMove**: Locally accepted source; native commit 154e1d5 local only, no remote. No target synthetic test, deployment, device or OTA publication.
- **nativeDuplicateFieldDecisions**: Source locally accepted; native 8ee20ae local only, no remote. No target synthetic data, deployment, device or OTA publication.
- **nativeDuplicateLinkedMoves**: Locally accepted source; native d1f61c5 local only, no remote. No target synthetic testing, deployment, physical-device or OTA publication.
- **guidedDuplicateMerge**: Source locally accepted; native 81243f2 local only. Full synthetic ordered workflow passed. No target, device, production or OTA action.
- **publicIntakeRetryIntegrity**: Source locally accepted. No target or production data changes or deployment.
- **firstContactAutomation**: Locally accepted: 75 focused tests, built synthetic worker and full verifier pass. Optional schema not applied; no worker activation, backfill or production release.
- **firstResponseEscalation**: Settings directory now pages eligible management rather than silently truncating; synthetic pagination and general verifier pass. Visual/device, target schema/load, retention and activation remain pending.
- **firstContactDiscovery**: Synthetic signed-in web filter/save HTML passed; native capability guard 2d2fcc4 local only. Visual/device and target multi-stage query/release remain pending.
- **referenceSearch**: Web and native source staged; native c82bca4 local only. Synthetic scope/API and web HTTP checks pass; no target query, deployment, OTA or device acceptance.
- **structuredContact**: Projection-enabled pre-contact filtering and scoped recorded/unknown/invalid report source staged. Native 45c5976 local only; synthetic tests and general checks pass. No target schema, deployment, OTA or device action.
- **leadQualification**: Source locally verified; optional collection and flags remain unapplied/default-off. No target, browser, device, deployment or OTA acceptance.
- **immigrationProfile**: Source locally verified; collection and flags remain unapplied/default-off. No target, browser, device, deployment or OTA acceptance.
- **serviceDestinationFilters**: Source locally verified; optional indexes unapplied and flag default-off. Target query collation and index compatibility unverified; no deployment or OTA.
- **sourceDateFilters**: Source locally verified; source index unapplied and flag default-off. Target query/index and source collation unverified; no deployment or OTA.
- **leadCollaboration**: Locally verified web/native paged multi-recipient handoffs; both flags default-off. Target cursor query, real browser/device and release remain unverified.
- **bulkFollowUps**: Locally verified source; flags default-off. Target, browser, device, worker, deployment and OTA acceptance remain unverified.
- **teamLeadFilter**: Locally verified source; web and mobile flags default-off. Existing team index and directory require target verification; no deployment or OTA.
- **offlineFollowUp**: Source implemented; CRM general checks and native typecheck/lint/130 tests passed. Native aa287ac local only. WorkspaceRoute and guard verified together with a simulated Expo removal hook; real Router/device, target schema, deployment and OTA remain pending.
- **tagFiltering**: Default-off web/native filtering stages per-batch locks, epoch and final scope rechecks. Production-mode synthetic retained-lock and 1,000-match checks pass; CRM verifier passes. Native 17760c8 local only. Target schema/load, coordinated writers, browser/device and release remain unverified.
- **manualEnquiryDraft**: Native source staged locally through aa85fdd; typecheck/lint/139 tests and CRM verifier pass. Synthetic guard, background/unmount and pending-marker checks pass. First form requires online access; no actual Router/device, target, APK, OTA or deployment acceptance.
- **calendarInvites**: Scoped web and native calendar file source staged; synthetic service/API and native checks pass. Native 8004cb0 local only. Both flags default-off; target/browser/device import, deployment and OTA unverified. No automatic invitation or provider sync.
- **appointmentAttendees**: Web/native attendee booking and editing staged with default-off flags and unapplied schema. Synthetic service, web creation, mobile API and native retry interaction checks pass; CRM verifier and native typecheck/lint/143 tests pass. Native 59a5e93 local only. No target/browser/device, deployment or OTA acceptance.
- **weeklyCalendar**: Web and isolated native team calendar staged behind three default-off gates. Synthetic auth/team-scope/API and native component tests pass; CRM verifier and native typecheck/lint/145 tests pass. Native 60a32cb local only. Full native router/device, target schema/query, deployment and OTA remain unverified.
- **caseTrackingDetails**: Team web/native tracking and web draft guard staged. Synthetic scope/race, web guard/API and native draft/background checks pass; CRM verifier and native typecheck/lint/149 tests pass. Native 522f7e1 local only; collection unapplied and all flags default-off. No target, browser/device, deployment or OTA acceptance.
- **caseFollowUps**: Source staged; synthetic operator forward reconciliation covers four interruption boundaries and recurring recovery; actual operator, Appwrite target, worker, browser/device, deployment and OTA acceptance remain pending. Gates default off.
- **messageTemplates**: Connected source staged; synthetic web/mobile authenticated handoff, restrictions, scope race, no-store and retained-lock checks plus CRM verifier pass. Native aa13b88 local only. Actual browser/device, external-app, target schema and deployment acceptance pending; gates off.
- **partnerDirectory**: Web/native directory, application snapshots and name search staged. CRM verifier and native typecheck/lint/157 tests pass; native 11dfb15 local only. Actual target full-text/cursor queries, browser/device and deployment remain pending; flags off.
- **reusableChecklists**: Connected source staged; synthetic scope, races, manager web, audit recovery, native background and CRM/native general checks pass. Native fa29fd0 local only; target schema, scanner, device and deployment pending; gates off.
- **documentFollowUps**: Connected source staged; synthetic status/reassignment races, exact retry, lost task acknowledgement and interrupted-audit checks plus CRM verifier pass. Native 2d6b776 local only; target lock recovery, worker, browser/device and release pending.
- **inactivityReview**: Connected source staged; isolated built-worker synthetic restart, actor/owner/closure race, degraded health and simulated lock recovery checks plus CRM verifier pass. Native 7178fea local only. Target activity completeness/index/coordination, worker, browser/device and deployment pending; gates off.
- **nextActionRepairBackground**: Native e9c678a is local only; simulated background draft preservation and current manager/counselor access checks pass. Target, device and release acceptance remain pending.
- **nextActionOwnerValidation**: Restricted-manager owners are flagged for review and rejected under experimental enforcement in source; target schema and real distributed acceptance remain pending.
- **nextActionWebRepair**: Web repair preserves drafts and freezes changed or unconfirmed saves in synthetic component checks; actual browser and target acceptance remain pending.
- **nextActionMobileTaskReview**: Native 3e9c969 is local only. With both next-action flags on and delegation off, scoped mobile enquiry history warns when the current page hides stale task assignments; target/device and release acceptance remain pending.
- **nextActionTaskRepair**: Staged web/native global-manager repair has synthetic web draft, native background and recurring completion coverage; native 209d2b7 local only. Target query, recovery, browser/device, deployment and OTA remain unverified.
- **nextActionPendingCreation**: Appointment and follow-up pending-creation recovery is staged and synthetically tested; enforcement remains off, target delayed-write and operator recovery remain unverified.
- **nextActionStaffRouting**: Under staged enforcement staff access cannot become team-restricted while holding enquiries. Routing skips revocation-pending counselors and rechecks access for settings. Actual target and distributed behavior remain unverified.
- **nextActionCheckpoint**: CRM-NEXT-ACTION-01 remains staged with acceptance incomplete, enforcement disabled, and writer audit/target/browser/device checks pending; see Sessions/2026-12-06-next-action.
- **overdueDigestPreview**: Web/native preview source staged behind CRM_OVERDUE_DIGEST_ENABLED and CRM_MOBILE_OVERDUE_DIGEST_ENABLED. Native 764cb6e local only. Index unprovisioned; no scheduled digest, Resend delivery, deployment, OTA or device action.
- **overdueDigestDelivery**: Daily digest source, web/native consent and synthetic paging/shutdown/failure isolation checks staged. Native 57b6aeb local only; schema, target, provider, device, OTA and deployment remain unverified.
- **overdueDigestWorker**: Actual email-worker entry point passed isolated synthetic marker/outbox lost-ack restart and opt-out-before-retry checks. Schema unprovisioned; no real provider, target, device or deployment action.
- **overdueDigestCheckpoint**: REMIND-DIGEST-01 remains staged and disabled; target, provider, browser/device and retention acceptance remain pending. See Sessions/2026-12-07-overdue-digest.
- **staffTimezone**: Native next-action, assignment-repair and duplicate follow-up timestamps use account zone; native 58b928f local only. Target, browser/device and rollout remain pending.
- **androidPreview**: User requested ADB testing. ProConsulting_API_36 emulator and local Expo Metro preview started; native sign-in rendered with two native inputs and no WebViews. Synthetic input cleared. No authenticated workflow or physical-device acceptance performed.
- **espoMigration**: Private mapping reconstructed using recorded original procedure; all journal sequences and mapped-payload fingerprints validated offline. Fresh read-only target inspection: 5433 rows, 4611 confirmed, one pending confirmed and matching, import/lead locks owned by stopped run, staff lock absent. Target quiescence, backup/restore and deployment remain unverified; no lock or lead changed. A fresh full read-only reconciliation failed with an unspecified error; a subsequent 100-record read succeeded. Current full totals remain unverified.
- **nativeMetadataRecovery**: Native d125c93 is local only; server capability is default-off. Target, device, deployment and OTA remain unverified.
- **nativeVisualRecovery**: Text, formatting and structural form recovery staged and locally tested, default-off. Target, device, deployment and OTA remain pending. Native commit f3b710f is local with no remote.
- **detailedLeadExport**: Web/mobile source staged default-off, including separate Espo source columns and original JSON. Target, browser/device, deployment and OTA remain pending. Mobile wording commit 42de8f8 is local with no remote.
- **offlineFollowUpCreation**: Native and API source staged default-off; target, real Router/device, deployment and OTA acceptance remain pending. Native commit b3cfc1e is local with no remote.
- **communicationReview**: Web/native source staged default-off; target, browser/device, deployment and OTA remain pending. Native commit bb12314 is local with no remote.
- **documentRequestHistory**: Web/native manual log and history staged default-off; target, browser/device, deployment and OTA remain pending. Native commit 2a9729c is local with no remote.
- **documentVersions**: Source staged and default off; 20 focused CRM tests, native typecheck/lint/222 tests and CRM verifier passed. Native 5bc6212 local only; target schema, deployment and device checks pending.
- **teamQueueDisclosure**: Source only; no production deployment or target acceptance.
- **ghostFeatured**: Source-only import improvement; previous imports are skipped and require reviewed reconciliation. Ghost remains the public provider until migration acceptance.
- **counselorAvailability**: Weekly, overnight, days-off and reasoned manager overrides staged behind default-off gates; native e8c41fa local only. Synthetic web/API/native, native typecheck/lint/228 tests and CRM verifier pass; target, real-client and deployment acceptance pending.
- **espoReconciliation**: Private detailed report and bounded source-claim inventory source tested; no live target access or writes in this session. Import and target acceptance remain pending.
- **offlineLeadEdits**: Source locally verified; native commit 0bb507c local only. CRM verifier and native typecheck/lint/238 tests passed. Target schema, Router/device, deployment and OTA remain pending.
- **permissionFilter**: Connected source with per-batch access locks, final selection revalidation and live-result labels; native 9f5490d local only. CRM verifier and native typecheck/lint pass. Target, browser/device, deployment and OTA pending.
- **mobileBulkLeads**: Connected source locally verified; CRM verifier passed and native f2a12ba local only. No target, device, deployment or OTA acceptance.
- **routingSpecialties**: Web/native specialties and active-team branch matching locally tested; native 2cf0859 local only. No target schema, worker, device, deployment or OTA action.
- **intakeLanguage**: Four public forms and initial routing fallback locally verified; no target, deployment or historical backfill.
- **teamCaseReview**: Source staged, default off; native commits 10de21b and 9c9309e local only. Target, browser/device, deployment and OTA acceptance pending.
- **offlineEnquiryCleanup**: Native source 24ae3c2 local only; cleanup runs only when valid signed-in account reads snapshots. Device, deployment and OTA pending.
- **assignedFirstContact**: Default-off connected web/native source staged; mobile commits 0b16728 and 98bec64 local only. Optional notification owner field unprovisioned; real browser/device, multiprocess, target and activation pending.
- **reminderSummary**: Locally accepted source behind default-off flags; native commits 0801742 and 11e5eff local. Target load, browser/device and release pending.
- **gitPush**: Fresh fetch confirmed remote crm-workspace at c9304e8; earlier SSH push disconnected after updating that ref. Later commits remained local at checkpoint.
- **personalTimezoneRefresh**: Native commits 111a6f1 and c532226 local only; safe-screen refresh staged. Full workspace, device, target, deployment and OTA pending.
- **dashboardFollowupBounds**: Source stages honest first-page counts; native b060f5b local only. Target, browser/device and release pending.
- **documentExpiryReview**: Default-off web/native expiry review and team metadata updates staged; native 8e5594c local only. Target schema/query, browser/device, real multiprocess races and release pending.
- **assignedTiming**: Source staged and default off; existing notices retained, progress isolated. Target and deployment unverified.
- **financeUi**: Synthetic narrow and large-text Android layouts reviewed; web preview synthetic. No production deployment or OTA.
- **handoffReconciliation**: Default-off web/native inspection and supervised linked-record/appointment/audit review source staged; no target, lock, deployment or recovery action.
- **mobileFinanceDesign**: Local source only; no authenticated phone, OTA, deployment or lead import action.
- **offlineAppointmentDraft**: Connected source with short-lived offline preparation, default-off flags. No authenticated target, physical device, OTA or deployment verification.
- **mobileTemplateSettings**: Default-off source only; no target, device, deployment, OTA or message delivery.
- **mobilePartnerSettings**: Default-off source only; no target, device, deployment or OTA verification.
- **mobileChecklistSettings**: Default-off source only; no target, device, deployment or OTA verification.
- **managerSettingsReturn**: Source-only mobile changes; no actual device, target or release acceptance.
- **mobileAppointmentNotes**: Default-off source only; no target, device, deployment or OTA verification.
- **appointmentService**: Web and native source staged behind default-off gates; mobile 76fba54 remains local. Target schema, rendered browser, device and deployment acceptance pending.
- **paymentReferences**: Owner review and device-fingerprint comparison source staged behind default-off gates. No target, lock, marker or production operation; target, device, retention and release acceptance pending.

[[Feature Ledger]] · [[03 Implementation Status]] · [[05 Maintenance]]
