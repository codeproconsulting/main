---
tags: [session, continuation, active]
---
# Session wall

Generated from `session-state.json` by `npm run session:status`. Edit that structured record, then regenerate this note. Human decisions and detailed history belong in [[Sessions/2026-12-03-cms-mobile]].

## Resume here

**Session:** 2026-12-03-cms-mobile

**Active feature:** CMS-MOB-01

**State:** in_progress

**Objective:** Build a native mobile blog studio using shared CMS authorization and workflows.

A user saying **continue** means resume this feature's next unfinished acceptance check. Do not start unrelated modules or repeat completed infrastructure work. Verify current files and drift before trusting the checkpoint.

## In scope

- Content-role mobile workspace
- Native article library and preview
- Native authoring and publication workflows

## Out of scope

- Ghost public provider cutover
- Deployment, OTA and device acceptance

## Acceptance checks

| ID | Check | Status | Evidence or exact gap |
| --- | --- | --- | --- |
| ACCESS | Content-only and CMS staff can use mobile content without CRM data exposure | passed | Synthetic mobile API tests verify editor content-only workspace returns no CRM leads/tasks, CMS roles can read metadata and counselor/manager roles are denied. Reads refresh active staff role and do not return article body or private metadata. Explicit body reads require the same current content role and return sanitized native blocks, never raw private metadata. |
| LIBRARY | Staff can find and preview articles in a native library | pending | Native paginated article metadata and bounded sanitized reading are implemented; synthetic parser, role, transport and render checks passed. Native visual/device and target acceptance remain pending; mobile source is local only. Default-off server-backed status and section filters added, including pagination and capability detection. Synthetic API, role, validation and native interaction checks passed; mobile b5970bb is local. Target query/index and device acceptance remain pending. Default-off bounded full-text title search now combines with filters; source declares title index and synthetic API/role/transport/interaction checks pass. Mobile 4bf8907 local only; target index and semantics remain unverified. Exact stored-author filtering now combines with title/status/section; synthetic API and mobile interaction checks pass. Source-only author index is unapplied; mobile 2190264 is local. Web inventory now stages paginated title/status/section/author discovery behind a separate default-off flag, with synthetic role/query and static render checks. Target and browser acceptance remain pending. |
| AUTHOR | Authorized staff can safely create and edit content with version and publication controls | pending | Staged, default-off native workflows cover draft creation, metadata, sanitized HTML source, supported visual blocks including formatted and nested list text, simple/ formatted tables, first-party image insertion and editing, private media upload/visibility, revisions and publication. Focused server/API suite passed 58 tests; CRM session verifier passed typecheck/tests/build; mobile typecheck/lint and 63 tests passed. Mobile checkpoint f10f75c is local only. Unsupported structures remain protected; approved embed policy, connected editor lifecycle, target and device acceptance remain open. No deployment or OTA publication. Mobile afb0ddd records collapsed selections and displays selection length; typecheck, lint and 63 existing tests passed. Interactive selection/toolbar behavior remains untested. Mobile c8682b7 adds component interaction checks for selection, reviewed save, access loss/restoration and stale deletion confirmation; 67 mobile tests, typecheck and lint passed. The first lint run failed due to a render-time ref update; corrected and reran. Mobile 6b0eeb3 invalidates stale confirmations after reconnect for HTML, append, publication, cover, history and media visibility; six synthetic interactive scenarios passed. Mobile typecheck, lint and 73 tests passed. Formatted-table row move/delete and accessible row controls staged; 59 focused CMS tests, 75 mobile tests and mobile typecheck/lint passed. Mobile 940d4e9 local only. Formatted-table row insertion preserves existing markup and validates cells/limits; 61 focused CMS tests and 76 mobile tests plus typecheck/lint passed. Mobile f6eb5c6 local only. Empty canonical formatted-table cells now project editable runs and row insertion accepts blanks; 62 focused CMS tests, 76 mobile tests and typecheck/lint passed. Mobile 39d24e9 local only. Empty inline bold, italic and link wrappers now remain editable in supported blocks, lists and tables, with simple wrapper removal/link changes; 64 focused CMS tests and CRM typecheck/tests/build passed. Web/native draft duplication is staged default-off with version, permission, sanitizer and uncertain-write protections; 67 focused CMS/API checks and 77 mobile tests passed. Mobile 3d6ff92 local only. Duplication now retains bounded validated tags and image captions; synthetic CMS/API suite passed 67 tests and mobile 77 tests plus typecheck/lint passed. Mobile d18ebd3 local only. Web/native tag add/remove staged default-off with metadata preservation, version/access and audit checks; 70 focused CMS/API tests and 79 mobile tests passed. Mobile b13e977 local only. Web/native featured editorial setting staged default-off; 73 focused CMS/API tests and 80 mobile tests passed. Public placement and historical featured reconciliation are not implemented. Mobile 71d8926 local only. Appwrite-backed public featured labels now staged separately default-off in both blog listings; 39 synthetic blog/workspace tests and CRM typecheck/tests/build passed. Ghost behavior and chronology unchanged. Web/native feature-image descriptions and separately gated Appwrite captions staged; both restore paths and cover-caption replacement covered. Focused suite 92 tests, mobile 81 tests and CRM verifier passed. Mobile 4591b52 local only. Revision restore now stages opt-in tags/featured preview and explicit acknowledgement with unrelated metadata preservation; 79 focused CMS/API/content tests and 82 mobile tests passed. Mobile f01e808 local only. Web/native social metadata and Appwrite-only social tags staged default-off; 98 focused CMS/API/blog tests, 83 mobile tests and verifier passed. Social revision restore remains open. Mobile 772cf18 local only. Social revision restore now stages preview and separate acknowledgement; 83 focused CMS/API/content tests, 84 mobile tests and verifier passed. Mobile 7fb43e0 local only. Draft duplication now preserves bounded social fields; combined editorial/social revision acknowledgements pass synthetic tests. Focused suite 83 tests, mobile 84 tests and CRM verifier passed. Mobile fca33a0 local only. Web/native canonical editing and separately gated Appwrite output staged; 105 focused CMS/API/blog tests, 85 mobile tests and CRM verifier passed. Canonical revision restore remains open. Mobile 05bab51 local only. Canonical revision restore now stages preview and separate acknowledgement; combined modes pass synthetic tests. Focused CMS/API/content suite 89 tests, mobile 86 tests and verifier passed. Mobile 230d697 local only. Web editor now warns before leaving unsaved main-form changes; two synthetic navigation/unload checks passed. Browser acceptance and in-flight edits remain open. Web editor enters read-only mode during POST save and resumes after failure; three synthetic guard tests pass. Separate metadata form edits and browser acceptance remain open. Separate canonical, social, image-description, tag and duplicate form drafts now block navigation and competing edits; uncertain results retain the active draft. Five synthetic guard tests pass; browser acceptance remains pending. Web preview preparation now blocks saves and competing forms until sanitizer success or failure; seven synthetic guard/lifecycle checks and full verifier pass. Browser acceptance and autosave remain open. Web editor blocks retry after uncertain save and retains text for copying; eight focused guard/lifecycle tests and full verifier pass. Autosave and browser acceptance remain open. Private per-actor article recovery storage service and schema are staged default-off; three synthetic tests cover access, stale versions and uncertain writes, and the full verifier passes. No route, autosave client, retention, target or browser acceptance yet. Private recovery endpoint is staged with same-origin writes, bounded input, authentication, no-store and synthetic coverage; four focused tests and full verifier pass. Editor integration and retention remain open. Web recovery review shows escaped draft content, rejects stale/current-work replacement and sanitizes before explicit loading. Nine synthetic UI/guard checks and full verifier pass; autosave and browser acceptance remain open. Default-off web autosave stages debounced private snapshots, unreviewed-draft blocking, revision conflicts and fail-closed uncertain writes; 11 focused synthetic checks and full verifier pass. Stale-draft discard, native recovery and browser/target acceptance remain open. Web recovery discard now clears the payload using a monotonic version marker, preventing stale writers; uncertain discard halts autosave. Twelve focused synthetic checks and full verifier pass. Retention, native recovery and browser/target acceptance remain open. Native private recovery review and versioned discard staged behind separate default-off capability; mobile typecheck/lint and 88 tests, focused API/role tests and full CRM verifier pass. Native commit 57d9a61 local only. Native restoration/autosave and target/device acceptance remain open. Native reviewed recovery HTML can enter the body editor after rechecking article and recovery revisions; metadata remains manual. Native typecheck/lint and 89 tests plus 13 focused interactions pass; CRM verifier passes. Native 38c730b is local only; autosave and device/target acceptance remain open. Native body editor stages online private recovery autosave with existing-draft review, revision checks and fail-closed uncertainty; server preserves web recovery metadata. Five focused service tests, mobile API checks, mobile typecheck/lint/92 tests and CRM verifier pass. Native 7b5a201 local only; retention and device/target acceptance remain open. Synthetic concurrent web/native save and discard races enforce a single winning revision. Recovery review now shows last-saved time; eight focused service tests, native typecheck/lint/92 tests and CRM verifier pass. Native 6c67d3c local only; retention policy and target/device acceptance remain open. Default-off web bulk archive stages up to 20 versioned selections with publisher checks, per-item results and stop-on-uncertain semantics; 93 focused CMS/web checks and full verifier pass. Mobile, browser and target acceptance remain open. Native bulk archive stages current-page selection, explicit confirmation, partial results and stale-confirmation protection; focused API/CMS tests, mobile typecheck/lint/95 tests and full CRM verifier pass. Native 9bd9381 local only; browser/target/device acceptance remain open. Web saves now require explicit review when stored source changes under sanitization and retain the original stored source in the revision; focused CMS/editor tests and full typecheck/tests/build pass. Browser acceptance remains pending. |

## Exact next actions

1. Stop incremental editor polish; audit the approved ledger for the largest incomplete source workflow and implement it in a connected batch, while keeping deferred device and deployment gates explicit.
   Files: `context-vault/Feature Ledger.md`, `docs/CRM-CMS-APPWRITE-IMPLEMENTATION-PLAN.md`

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
- Case review rollout requires additive offset/reviewer fields and matched API/worker/native versions. Reviewer must be explicitly nominated active global management; restricted reviewer support remains unimplemented. Invalid assignment/deadline hides settings while application view remains available. Unknown writes/audit failures retain reconciliation locks.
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

## Verification

- **passed**: `npm run typecheck` (2026-12-05T06:28:33.467Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-ROF3oN/typecheck.log`
- **passed**: `npm run test` (2026-12-05T06:28:53.857Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-ROF3oN/test.log`
- **passed**: `npm run build` (2026-12-05T06:28:59.479Z); local log: `/var/folders/ct/12b1tyv511q0_9fdpx56ssyw0000gn/T/proconsulting-session-checks-ROF3oN/build.log`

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
- **gitBranch**: codex/crm-workspace
- **integratedUpstream**: origin/main through 0397d6d; TOEFL and service-location pages preserved
- **githubCheckpoint**: f907ed3 CRM-04 web/API source pushed on codex/crm-workspace; native227db73 local only (no remote). No main merge or deployment/publication.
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
- **nativeBooking**: Mobile commit 6193625 on codex/mobile-staff is local only. Matching API verified on codex/crm-workspace. No VPS release, OTA publication or physical-device acceptance.
- **offlineAgenda**: Local acceptance passed. Mobile aa25bfe has no configured remote. No live query, VPS release, OTA or physical-device acceptance.
- **nativeReminders**: Mobile commit `59a0399` is local to `codex/mobile-staff`, which has no configured remote. The CRM API must reach the VPS before publishing a compatible mobile update. Physical-phone verification, VPS rollout and OTA publication are pending.
- **nativeLeadActivity**: Mobile commit `7914a0a` is local to `codex/mobile-staff`, which has no remote. VPS rollout, OTA publication and physical-phone checks remain pending.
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
- **mobileRedesign**: Mobile 99778a6 committed locally on codex/mobile-staff (no remote). Eleven top-level file routes, persistent shared owner and guarded push/replacement transitions verified: 20 mobile tests, real Expo Router synthetic interactions and both exports passed. Runtime 1.0.4 unchanged; Android device acceptance pending. No OTA, APK or VPS publication.
- **mobileDailyWork**: Phase 2 local acceptance complete through mobile dfd8192 (local only, no remote). 21 mobile tests, both exports, dedicated Today and lead-discovery Router browser checks passed. No native tooling, OTA or VPS release; phase 1 native acceptance deferred.
- **mobileLeadWorkspace**: Local phase 3 acceptance passed for source 3de3ee2; evidence doc committed as dad4483 in mobile checkout (no remote). Native acceptance deferred, no OTA or deployment.
- **mobileTimeControls**: Phase 4 local acceptance passed for source 435648f; mobile evidence doc 2cc1a2d is local with no remote. Application clearing/reschedule/task round trips verified synthetically; native acceptance and publication deferred.
- **mobileAccountUpdates**: Mobile f13c444 local on codex/mobile-staff (no remote). Account/update screen, 24 tests, both exports and mocked update/restart guard checks passed. Runtime 1.0.4 unchanged; no OTA publication, native tooling or real handset delivery.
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

[[Feature Ledger]] · [[03 Implementation Status]] · [[05 Maintenance]]
