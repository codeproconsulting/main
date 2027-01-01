---
tags: [architecture, crm, appwrite]
updated: 2027-01-01
---
# Architecture

## 1 January 2027 · Mac importer and optional status report

The Mac owns the immutable baseline, ordered exports, reviewed mapping and journal chain. A batch binds its destination and the source prefix to every earlier receipt. The importer checks operator stops and time limits before new work and immediately before recording intent. After intent it must verify the result or preserve evidence for supervised recovery.

The [read-only comparison](../docs/ESPO-CATCHUP.md#read-only-migration-report) can write a separate aggregate report. CSV review reads that private file through the server and Staff API. There is no call from a dashboard to the importer. The new-arrivals bridge remains separate. Neither report is needed to serve the frozen reader. See [[06 Deployment#Serving CRM and isolated reader]].

## 31 December · One application export and a separate verification tool

The serving CRM can be built independently of its old Git directory. An administrator exports only ten application roots. The isolated builder accepts the exact reviewed revision, compares the Git listing and a content manifest of path, size and SHA-256, applies one pinned patch, remeasures the source and compiles without runtime secrets. The reader combines the original lead with its ordered corrections. Current answers and superseded wording are distinct. Invalid history requires review. The list and restricted manager views exclude response details. Dates entered in the web task form are office time.

The [compiled acceptance check](../scripts/check-espo-reader.mjs) uses a synthetic database, ephemeral loopback process and the built web routes and Staff API. The [builder](../scripts/stage-espo-reader.sh) compares all build bytes before and after the test. An independently retained digest allows the administrator to check the exact tested output later. Release approval, data recovery and the [Mac import](../docs/ESPO-CATCHUP.md) have separate responsibilities. See [[06 Deployment#Serving CRM and isolated reader]].

## 30 December · Numbered Espo responses

The release tool matches one exact serving revision to a tested application manifest. Only the ten build roots are materialised into new scratch. The two older inputs produce the same application. They retain their existing lists and expose numbered responses through lead detail and the Staff API. The newer base adds the list count. See [[06 Deployment#30 December · Focused Espo release]].

The web and Staff lead lists share a count-only projection in `response-coverage.server.ts`. After the existing task check, one bounded lookup rechecks at most 25 visible import IDs against scope, owner, version, stage, reminder and source identity. The server returns current and earlier counts and whether there is no visible date. Reorder the page locally, retain web selection by ID and fetch the authorised detail separately. No list answer text or background sync. See [[Sessions/2026-12-30-espo-catchup]].

The [read-only snapshot](../docs/ESPO-CATCHUP.md#refresh-from-a-read-only-espo-account) reuses the prior header, scans all fields twice and verifies every new or changed lead against its detail. Input review precedes network access. A matching population can yield a new protected CSV. The CRM comparison and writes remain separate.

[[Sessions/2026-12-30-espo-catchup]] keeps the original lead snapshot in `details.espo`. A versioned series of ordered source changes in `details.espoUpdates` reconstructs the latest full row. Web and the Staff detail API use the same projection for numbered fields and their earlier wording. A scoped comparison and locked writer run separately from both clients and from the new-arrival reader. The source-to-target comparison uses stable source IDs and content, including corrections with an unchanged modification timestamp. The catch-up journal binds input and destination to expected business fields before and after a write. Completed receipts set the earliest valid revision and prevent replay after a rollback.

[[Sessions/2026-12-30-studio-review]] · Content-only staff use bounded, role-checked status queues on the CRM overview and the Staff `article-desk` resource. Library, history and visibility use shared permissions. Revision detail compares an allowlist against the current version. Only the staff web preview receives sanitised source. Restoration re-reads current access, state and the snapshot under locks. Public Ghost delivery remains separate.

## 30 December · Delivery report

[[Sessions/2026-12-30-delivery-report]] uses one read-only service for web and native. The report reads separate counts, one filtered page and, where needed, bounded provider reference lookups across the queue and event collections. A unique outbox match is required before joining a signed event. The occurrence time orders each history. The independent event index lists the latest received records. Delivery, suppression and complaint are distinct. An incomplete lookup leaves the history unknown. No worker is started.

## 30 December · First-tab reporting and the office ledger

[[Sessions/2026-12-30-ceo-dashboard]] uses the same server calculation for CRM Overview and Staff Today. The executive report accepts today or month in Pakistan office time. It counts all, newly created and currently unassigned leads. Assignment is a current count across stages. Recorded follow-ups, notes and edits use the lead activity actor. Consultations use the credited counsellor and meeting date. A partial source cannot silently report zero. The current owner also gets a separate monthly cash summary. No cash is requested or returned for ordinary administrators.

Opening cash equals earlier active PKR receipts from the CEO less earlier active PKR expenses. Add valid transfers in the selected month and subtract its active expenses through today or the historical month end. A negative result is a shortfall. A spending target never contributes to cash. Both clients read the same register and preserve the original entry when voiding with a reason.

[[Sessions/2026-12-29-marketing-cpl|Campaign costs]] live on existing expense records. A platform allocation changes attribution only. Updating the breakdown does not create a second expense. [[Sessions/2026-12-29-settings-review|Settings review]] keeps one draft and compares it with the current definition before committing.

29 December · [[Sessions/2026-12-29-cohort-readiness]] uses one UTC creation window for current-stage and application counts. The readiness report loads a bounded application page and rechecks access, checklists, scans and superseded documents. The server compares current aggregates against the selected version before issuing a file.

29 December · [[Sessions/2026-12-29-workload-return]] shares assignment pages, stable update cutoffs and recorded stage evidence across web and Staff. Web reconstructs an allowlisted return URL. Staff retains transient selectors and reloads each page online. The current assignment and historical consultation credit remain independent.

29 December · [[Sessions/2026-12-29-operational-reports|Operational reports]] use one UTC creation window across connection, intake and current loss reports. The server scopes every scan, rechecks access around downloads and compares a digest of the displayed aggregate. Staff checks scope, row totals and the returned digest again before invoking Share.

29 December · [[Sessions/2026-12-29-consultation-return]] uses one consultation results view per client. The web loaders preserve separate management and personal policies. Local links rebuild the filter, original group and cursor or page. The lead history read may include one verified session from a different page. Dedicated CSV routes reuse the existing audited exports. Staff rechecks the list and any open summary when returning and keeps report state in memory.

## Application queue and agenda · 29 December

[[Sessions/2026-12-28-application-deadlines]] shares the scope and deadline query between the CRM route and the opted-in Staff endpoint. The server applies assignment, stage and time constraints before page selection, checks current parent access, then exposes a small case summary. Restricted teams use an independent cursor. The time anchor stabilizes the window for an hour. It never freezes permissions or record state.

The Staff workspace keeps list position in memory. A confirmed create or progress change invalidates the old agenda and requests a read when it is opened. Linked tasks use the existing task refresh path. Tracking has a separate case version and tracking version. The API returns only the case reference and relevant display fields alongside tracking or linked tasks. Older requests retain their existing pagination contract.

## Appointment agenda · 28 December

[[Sessions/2026-12-28-appointment-agenda]] adds a time window and access scope to a bounded list shared by CRM and Staff API. The list retains a cutoff for paging, while every detail and booking revalidates access. Enquiry selection is a private search followed by a current record read. A separate slot change or outcome has its own guarded write. Staff refreshes the agenda after confirmed writes and leaves current filters and drafts intact.

## Personal overdue preview · 28 December

[[Sessions/2026-12-28-overdue-preview]] uses the current scoped task read for web and Staff. Each 25-candidate page is checked against active staff, current assignment and open enquiry before returning rows. The CRM rebuilds the permitted return parameters, while Staff keeps a transient page and selection in the originating reminder route. A fresh read replaces the old page on return. Email delivery remains independent.

## Older unread reminders · 28 December

[[Sessions/2026-12-28-reminder-inbox]] uses the existing recipient query and current-source validation for each search. The count and search use the same maximum of four 25-record pages. The search skips read entries and stops at the first page with a current unread reminder. Web rebuilds a local inbox URL. Staff receives an optional page pointer and reopens the list under current permissions. A list response from an older server starts a bounded client scan. Selecting a notice and acknowledging it remain independent.

## Follow-up navigation · 28 December

[[Sessions/2026-12-28-follow-up-return]] uses a parsed queue scope, a local CRM destination and a row identifier. Staff, role and team changes remount the layout. Browser Back uses an in-memory control position. Labelled return links load a fresh queue and focus the control or a change notice. Historical, team and per-enquiry lists retain their own pagination. The ordinary due parser remains strict. Expired returns can renew a window.

Staff keeps the selected page and date as part of its workspace. A confirmed change refreshes Tasks and Today together after leaving the outer editor. An unsuccessful read withholds stale rows and offers a read-only retry. A failed or uncertain save still needs a task check.

## Follow-up totals · 26 December

Staff discovers the feature through `taskTotalsAvailable` and reads `GET /admin/mobile/v1/follow-up-totals`. The server validates the selection and rechecks access before returning totals. The shared cutoff fixes the time boundary across requests. Assignments and task status can still change between reads.

[[Sessions/2026-12-26-follow-up-totals]] shares the queue's type, priority, owner and date logic. Global managers receive Appwrite counts. Personal counts run bounded, ID-ordered task queries and check current parent assignments or delegated access in batches. Only counts and selection metadata reach clients. Overdue includes the cutoff. The next 24 hours excludes it and includes the end. The dashboard opens a filtered page with the same clock. Counts are independent of the manual enquiry reminder windows.

## Manual enquiry dates · 26 December

[[Sessions/2026-12-26-enquiry-reminders|Enquiry reminders]] shares a service across Overview, Follow-ups, lead detail and Staff. A manual date lives on the enquiry. An assigned task keeps its own identity, owner and deadline. The service splits open enquiries at a single UTC cutoff and Pakistan midnight. It asks for three scoped totals and reads details only for the selected 25-row page. An inaccessible or unavailable summary never substitutes zero.

The edit service serializes an enquiry change and rechecks staff access, lead version, previous instant and next-action coverage. It records the request, changes the lead and confirms history. A lost acknowledgement requires exact readback. An unresolved outcome keeps the affected enquiry protected. Clients do not send notifications or queue a retry.

## CRM browser readiness

[[Changes/2026-12-26]] · In the local CRM, the server renders the workspace before its navigation handlers are active. After the first client effect initializes the menu, the shell exposes `data-workspace-ready`. The lead results section separately reports `aria-busy` while the router submits or loads. A changed field alone can belong to an outgoing page. The preview now measures the settled results and checks the selected view after navigation. These signals describe the browser only. They do not authorize writes or indicate deployment health.

## Independent website and dashboard releases

[[Sessions/2026-12-23-push-deploy]] · The project shares a repository and has separate public and staff release branches. After opt-in, GitHub verifies each candidate. The selected HTTPS receiver authenticates the signed job, checks the corresponding branch tip and pins the delivery policy. A restricted account builds an allowlisted archive. Systemd supervises an isolated PM2 runtime on the inactive slot. Nginx switches only that service after a local probe. A failed external check restores the old route. The release journal and assets are outside the running checkout.

The public branch protects its local application records using an external directory and an exclusive writer lock. Its optional local owner session is independent of Staff. The dashboard branch keeps the application API and role checks. No native binary, data migration, new worker or Ghost cutover is part of these pushes. See [[06 Deployment]].

## New enquiry checks

[[Sessions/2026-12-22-enquiry-review]] · The web resource and Staff endpoint share input validation and two exact, scoped queries. The read carries no write. Create checks the decision again under the existing creation and staff access locks. The original reference resolves retries before contact matching. Creation can add an initial task, then the lead, optional first education profile and completion activity. These writes are individually recoverable, not atomic.

The browser posts to `/admin/manual-enquiry` and Staff posts to `/admin/mobile/v1/manual-enquiry`. Review and creation share a 32 KiB JSON limit. A separate route keeps a read request away from the older creation endpoint. A changed review will stop a new write. Matching does not prevent simultaneous submissions with different references.

## Private enquiry views · 22 December

Both clients use `lead-views.server.ts` to resolve the current staff member’s saved criteria. A detailed response adds optional names, visibility checks and an edit revision. Existing clients keep their response shape. Names only change the label. Opening a detailed view checks its current revision before applying the filters to a fresh scoped query. A free-text search stays separate from the saved criteria. See [[Sessions/2026-12-22-private-views]].

## Scheduling from the current lead page

[[Sessions/2026-12-22-selected-follow-ups]] shares the guarded page and selection check with the manager edit flow. The server validates PKT input, optional offsets, current owner, scope and version, then uses the existing task writer with a stable submission per batch and lead. One bounded read returns the earliest known open task for visible, eligible leads. A second projection on task pages supplies an online enquiry label only when assignment and lead access agree. The manual reminder stays independent.

## Returning to enquiries · 22 December

The signed-in CRM layout keeps one role and team scoped selection of filters and a row position in memory. Returning reads the page again. Web and Staff use the same scoped page reader. A bulk edit validates visible IDs once, then rechecks the actor, version and applicable filters at each record. No writes run to restore the list. See [[Sessions/2026-12-22-lead-continuity]].

## Direct lead sheet · 21 December

[[Sessions/2026-12-21-lead-sheet]] covers new enquiries without Espo IDs. A shared parser identifies seven exact labels, canonicalises column order and builds deterministic contact identities in a separate namespace. Review binds choices to the uploaded bytes. The existing private job, import lock, access checks, create-only worker and reconciliation path handle approved batches. Lead details contain the originals. An empty education record suggests values without saving. No additional collection is needed.

## Espo arrival bridge · 21 December

The isolated one-shot reader checks two complete Espo identity scans against the immutable historical mapping and Appwrite provenance. Only new identities enter a bounded create-only plan. Existing CSV locks, fresh contact and owner checks, private journal and read-back apply. Web and Staff receive the allowlisted summary only. See [[Changes/2026-12-21#Espo bridge checkpoint]].

## Follow-ups and Staff restart · 21 December

**Locally verified source.** The mobile lead detail response now groups numbered Espo fields under `profile.importedFollowUps`. It retains the original enquiry fields. Staff can also derive the sequence from original fields returned by an earlier server. A read-only entry supplies context for a call. The internal outcome goes to `lead-note` as a tagged activity. A scheduled action uses the existing task service, with its own due time, status and submission identity. The lead view reads activity and paged task history independently.

The sibling Staff checkout separates sign-in recovery in device secure storage from its offline workspace. Clearing stale workspace data before a write can leave sign-in intact. With no usable snapshot, startup needs an authorized server read before displaying private data. The older online-only path cannot use an offline snapshot. Explicit removal attempts to clear both stores. A cold Android preview restart and failure tests passed. Signed physical continuity remains open. See [[07 Data and Permissions#Staff follow-up access · 21 December]] and [[Changes/2026-12-21]].

Native controls and CRM groups preserve icon alignment by moving complete actions onto another row. Selectors present one current value. The server maps the two Converted spellings at presentation and query boundaries. Web appointment, case and follow-up edits parse local form values as Pakistan office time, retaining explicit timestamps.

## Staff delivery · 17 December 2026

The light sign-in on Android and the CRM uses the existing full-colour logo. The signed app renders locally and authenticates online. An older server without identity metadata uses a limited online path. The mobile release query uses a staff bearer. The fixed browser installer uses a separate cookie session, a fixed return path and a fresh authorization check for the bytes. A public approval containing the digest and signer is part of the server build. The APK and matching manifest live outside the repository. A missing release disables the offer. See [[07 Data and Permissions]] and [[Changes/2026-12-17#Signed Staff and light sign-in]].

## Push delivery topology

```mermaid
flowchart LR
  Visitor[Website visitor] --> Edge[Nginx on the VPS]
  Staff[Staff and signed app] --> Edge
  Edge -->|proconsulting.uk| Web[Website from main]
  Edge -->|crm.proconsulting.uk| CRM[Staff surface from crm-production]
  Web -->|local website forms| Data[Shared private website storage]
  Web -->|existing public blogs| Ghost[Ghost CMS]
  CRM -->|staff auth and private records| AW[Self-hosted Appwrite]
  Actions[Verified GitHub job] -->|signed HTTPS| Edge
  Edge -->|exact delivery location| Controller[Per-service controller]
  Controller -->|prepare candidate| Builds[Isolated build and standby PM2 slot]
  Controller -->|switch verified service only| Edge
```

Both Node applications use one repository. The reviewed website and CRM builds differ. Before adoption, verify the actual live upstreams. The installer expects 3000 and 3001 as the original website and CRM ports. After opt-in Nginx selects one of 3110 and 3111 for the website or 3120 and 3121 for the dashboard, independently. Only the verified service switches. The old processes and original checkouts remain available for fallback. The CRM root redirects to `/admin`.

## Request paths

Public release on `main` → website form actions → private shared website file and approved integrations. If the live host has a different intake, leave its routing intact and reconcile the implementation first. No automatic migration to or from Appwrite occurs.

Staff browser → `/admin/login` → server creates Appwrite session → signed, host-only HttpOnly cookie → each protected loader/action verifies account and active staff profile → central operation/record policy → private Appwrite documents.

CRM development also contains a public Appwrite intake adapter with validation, rate limiting and idempotency. Its optional public content adapter defaults to Ghost. The CRM publication workflow writes sanitized HTML and metadata to private Appwrite storage. Publishing a CRM build does not switch the public form, move existing records, distribute a mobile update or change the blog provider.

## Security boundaries

- Dashboard mutations require same-origin requests; staff cookies are not shared across subdomains.
- API keys remain server-only and bypass Appwrite record permissions, so every handler must apply the central policy.
- Collections are private with no public grants. Client-side hiding is not authorization.
- Counselors access assigned leads. Content roles do not access CRM records. Managers currently have organization-wide access; team scoping is planned.
- Staff and local website owner pages omit the public marketing tags. Release probes check their private caching policy and reject unexpected Google or Meta tracking scripts.
- Run one application process per slot. Only one slot normally receives new requests. Allow old requests to drain. Validate cross-process record locks and existing worker compatibility on the target. Delivery does not install or start workers.

See [[04 Decisions]], [[06 Deployment]], and [[07 Data and Permissions]].

## Editorial media and HTTPS deployment increment

MEDIA-01 now uses a server service for upload/visibility policy, bounded multipart parsing, stable file/metadata IDs and recoverable audit intents. The bucket and metadata remain private; only publisher-approved images stream from the public application route with no-store. The website must receive that accepted route build before its URLs work; CRM-only startup leaves the existing public release intact. See `docs/EDITORIAL-MEDIA.md`.

The day-one Nginx path has separate certificate-only HTTP bootstrap and final HTTPS vhosts. React Router `/admin.data` and `/__manifest` forwarding are required alongside staff routes/assets. Startup instructions explicitly select only the CRM process and preserve the public website/Appwrite edge. Actual VPS routing/TLS validation remains an operations gate.

## REMIND-01 due-task delivery

The opt-in reminder process is now independent of publishing and unaccepted case/calendar features. It queries paginated due open tasks, takes a cycle lock and the same per-lead lock as assignment/task changes, rechecks current state/active assignee and creates a deterministic private notification. The document write is durable in-app delivery; there is no external-send side effect. The inbox rechecks current task generation/lead owner, so stored stale reminders remain hidden. Complete/Cancel/Reschedule update task versions under that shared lock.

Private worker health and Workspace setup show cycle/last-success/error state, with stale detection after three minutes. Safe shutdown finishes the current task and stops between tasks; forced crashes retain fail-closed locks requiring operator recovery. See `docs/IN-APP-REMINDERS.md`. No worker has been activated on the VPS.

## CASE-01 acceptance — 7 November 2026

CASE-01 locally accepted: both service forms require appropriate identifying fields/destination and an active CRM assignee; stage choices match service and existing service is fixed. Keyed forms refresh saved values on navigation/version change; missing records return 404. Focused tests cover permissions, stale forms, independent records, audit failures, ambiguous writes, paginated handoff and interrupted-transfer retry. Actual built-app browser exercised both service creations, deadline normalization/display, independent list states, fixed service and second-tab stale rejection. Existing private cases schema checked read-only. Production rollout and case-reminder adapter remain separate gates. See `docs/APPLICATION-WORKFLOWS.md` and `tests/manual/CASE-01-browser.md`.

## CAL-01 appointment acceptance

Appointments and lead handoffs acquire the lead lock, then the shared calendar lock. This protects current assignment and reserves overlapping slots consistently across different leads. Current lead ownership still controls counselor visibility.

## DOC-01 private documents

The staff route validates a bounded request and checks the lead before sending bytes to a trusted local ClamAV socket. A clean verdict and a second scope check under the shared lead lock precede private Appwrite storage and metadata. The download route authorizes against current lead ownership and records an audit intent before streaming an attachment. Upload intent IDs tie metadata and stored files together for reconciliation.

## TEAM-01 staff access

Staff edits use the shared staff access lock. Lead reassignment acquires the lead lock, staff access lock, then the calendar lock. The acting staff role and target eligibility are checked inside the protected handoff. Inactive profiles are denied on each new CRM request while Appwrite session revocation is attempted.

## REPORT-01 operational reports

The report reads private lead projections in stable ID order and aggregates them server-side. CSV uses the same pagination with a separate field allowlist, checks the staff session again, then records the audit before returning an attachment.

## CRM-02 manual entry and contact search

Public intake and staff entry write normalized email and phone keys. Scoped lead queries use the indexed keys for exact contact lookup and retain the name full-text search. The new search form submits terms in the request body and list results project only the displayed lead fields.

## Consultation tracking

Completed consultations use a private collection keyed by enquiry, credited staff member and destination. Lead history checks current enquiry scope. The management report filters by counselor and normalized destination and projects only the names needed for enquiry links.

## MOB-01 mobile staff workspace

The Expo/React Native app lives in the sibling `Proconsulting-App` folder. Its native browser view loads the responsive CRM over HTTPS, retaining server-managed authentication and feature permissions. The mobile shell adds navigation and a browser handoff for downloads. The CRM exposes its sign-out control at phone widths.

## Native staff workspace

The sibling Expo app renders staff sign-in, leads and open follow-ups with React Native views. It calls the versioned JSON resource under `/admin/mobile/v1/` on the CRM origin. Appwrite staff identity and the same role and record scope used by the dashboard are checked on each snapshot. The native session bearer is encrypted and expires after at most eight hours. The mobile app holds it in memory. The dashboard continues to use its browser session cookie and supports the full CRM and CMS. See [[Sessions/2026-11-11-05]].

The native lead resource also reads and updates stage and priority. It uses the web dashboard's lead mutation service with the existing version check, authorization, closure reason and audit. Native writes preserve assignment and follow-up values. See [[Sessions/2026-11-11-06]].

Staff follow-ups, applications and appointments now page through scoped records. Related lead checks deduplicate IDs within a page and limit concurrent reads. The native follow-up endpoint serves subsequent pages independently. Public enquiry intake bounds the body as bytes arrive.

Native lead search and pagination reuse the web dashboard query with a POST body for contact search terms. See [[Sessions/2026-11-15-01]].

## Matching enquiry review — 2026-11-15

Lead detail now reads matching enquiries by normalized email or phone through the existing server-side Appwrite boundary. Matching does not establish a canonical contact or merge records.

## Confirmed contact links

Confirmed contact groups are manager-only. An optional group ID links separate enquiries; case, assignment and follow-up relationships keep their original enquiry IDs.

## Duplicate enquiry decisions

Duplicate resolution archives an enquiry with a retained-enquiry reference and previous stage. The decision is audited; both records stay intact.

## Saved lead views

Saved lead filters use a private Appwrite collection keyed by staff and filter combination. Opening a view runs the existing scoped lead search.

## Bulk lead changes

Bulk stage and priority changes call the existing lead mutation for each selected enquiry. They preserve the assignee and next follow-up.

## Bulk counselor handoff

Bulk assignment reuses the single enquiry transfer under lead, staff access and calendar locks. The manager filter adds an indexed owner condition to the scoped lead query.

## Counselor routing

Manager-triggered routing evaluates candidates under the lead and staff-access locks. The lead write records rotation metadata with the new owner. The normal handoff transfers linked work.

## Automatic intake routing

Public intake marks opted-in new records for the separate worker. Assignment uses the existing locked handoff policy; updates clear the marker when an enquiry is assigned or leaves New.

Branch and team authorization boundaries and current call paths are mapped in [[Sessions/2026-11-16-02]].

## Team-scoped lead workspace

The first restricted-manager slice joins staff to an active private team directory record and reads enquiries by indexed teamId. Web lead routes opt in; other workspace surfaces deny restricted managers by default.

## Team classification tooling

Team classification tools scan private directory, staff and enquiry metadata for aggregate counts. A reviewed manifest fills empty lead team references under existing locks.

## Team directory administration

The Team & access route maintains the directory and configures manager scope under the shared staff-access lock.

## Team linked work queues

Restricted linked queues first resolve current team enquiry IDs, then query linked records and recheck each visible parent. Summary fields are projected.

## Team follow-up edits

Follow-up updates use the parent lead lock and staff-access lock for team managers, then recheck live membership and parent scope before mutation.

## Team application edits

Scoped application writes acquire the parent lead and staff-access locks and recheck current scope, ownership and version.

## Team appointment edits

Team appointment edits reuse existing calendar rules under lead, staff access and calendar locks.

## Team aggregate reports

Aggregate scans filter and verify every page by current team and refresh the staff session before releasing restricted totals.

## Team CSV export

Team CSV reuses the verified paginated scan and confirms current scope before and after the audit.

## Team consultation reads

Team consultation reports reuse the current parent enquiry queue and recheck team when resolving customer names.

## Team consultation recording

Consultation recording shares the existing lead and staff-access locks. The team-manager path rechecks live actor, directory, parent and counselor scope.

## Team document checklist

Team document lists use a restricted metadata projection and verify current parent team again after pagination.

## Team private downloads

The download route audits access and refreshes current team and parent before opening the private storage stream.

## Team document reviews

Team document review reuses the lead and staff-access locks and rechecks current team before writes.

## Team document uploads

Team uploads reuse private storage, scan, audit and recovery. Membership is rechecked under the lead and staff-access locks after scanning.

## Appointment reminders

The reminder worker can scan the next hour of booked appointments and reuse private notification storage.

## Case deadline reminders

The reminder worker can scan active case deadlines over the next 24 hours.

## Resend outbox

Resend email requests use a private Appwrite outbox and separate opt-in worker.

## Staff reminder email

In-app reminders can enqueue generic staff email. The outbox sender holds the lead and staff locks while checking the current source and verified Auth address.

## Resend delivery events

The website accepts signed Resend events and stores a private ledger. The email worker reads bounce and complaint suppression.

## Email delivery operations

The CRM email delivery page reads private outbox and event storage through projected server queries.

## Staff email preferences

Workspace setup changes only the signed-in staff member’s preference under the shared staff access lock. The email worker checks it before queueing and again under that lock before transport.

## Staff email pilot

The integrated local pilot connects the reminder producer, outbox, provider adapter, website callback and admin counts through one simulated Appwrite store.

## Linked contact profiles

Confirmed contact profiles are read-only views anchored to a linked enquiry. Group membership comes from the current contact group on that enquiry.

## Duplicate enquiry review

The duplicate review page uses the same dependency checks as the archive action. The action repeats those checks with both enquiries and staff access locked.

## Duplicate merge planning

The duplicate review can load an on-demand comparison of both enquiries. It reads aggregate dependency counts and assignment differences through the same global CRM role gate as archive review.

## Duplicate follow-up transfer

Duplicate review can move one open task under both enquiry locks and the staff access lock. Both enquiry versions and the task version are checked again before the write.

## Office expenses

Office expenses use a shared server service for the web route and mobile API. The private expenses collection stores an immutable record with a recorder ID. Both paths enforce active owner access.

## Expense void corrections

An owner can void an expense with one document update under expense and staff-access locks. Original amount and description remain in the register. Totals exclude voided entries.

## Monthly expense export

The monthly expense CSV uses the existing private month read and shared CSV escaping. A fresh owner check and an audit entry precede the download response.

## Monthly office budget

Monthly office budgets are private records keyed by month. Spending uses the existing expense report and excludes voided rows. The owner writes with an expected version under budget and staff locks.

## Expense payment details

Expenses optionally store payee, payment method and reference on the same immutable entry. Web, native and CSV use the shared validated service.

## Expense search and filtering

Web and native Finance filter the already owner-authorized monthly response locally. Search combines description, payee and reference with category, method and active/voided filters. Filtered active subtotals exclude voids.

## Expense receipts

Expense receipt attachments reuse private document storage and the existing ClamAV scan service. Receipt metadata lives on the expense. File upload and metadata writes share expense/staff locks with void operations.

## Repeated office expenses

Copy as new expense creates a client-side draft from an already owner-authorized monthly row. Saving uses the existing validated idempotent expense creation path.

## Yearly office spending

Yearly Finance reads twelve bounded monthly reports in batches of three and returns aggregate spending, budget balances, entry counts and category totals. Current owner access is rechecked before response and export.

## Native consultations — 21 November

The native lead editor now includes an online consultation panel. GET/POST `/admin/mobile/v1/consultations` adapts bounded JSON to the existing `leadConsultations`/`recordConsultation` service, preserving shared web/native scope, validation and idempotency. No additional storage or native module.

## Native consultation reports — 21 November

The native workspace report tab reads GET `/admin/mobile/v1/consultation-report` through the existing `consultationReport` service. Destination, counselor and inclusive date-range filters match web reporting; pages remain bounded at 25 records. There is no separate native report database or aggregate scan.

## Native follow-up lifecycle — 21 November

GET/PATCH `/admin/mobile/v1/follow-up?id=...` supplies current task details and adapts bounded JSON to the existing `changeTask` mutation used by web. Reads verify current task and lead ownership. Native task details remain separate from encrypted read-only workspace snapshots.

## Retry-safe follow-up creation — 21 November

Shared createTask now uses actor/lead/form-derived task and audit IDs under lead and staff-access locks. The immutable creation request lives in the existing activities record; retry compares normalized title/date to that request and returns the current task without resetting later lifecycle changes. No extra collection or schema field.

## Native applications — 22 November

Native applications use existing cases storage with scoped list/detail and a limited progress update preserving other fields.

## Native appointments — 22 November

Native appointment tracking exposes existing scoped appointment records through list/detail resources. Outcome PATCH reuses saveAppointment in an outcome-only path, preserving current times/title/location/notes under lead, staff-access and calendar locks. Existing web scheduling callers retain their behavior.

## Native appointment rescheduling — 22 November

The native appointment PATCH accepts an explicit reschedule action. Both clients use the same calendar lock, timezone parser, overlap check and audit workflow. The API rechecks staff and lead access before writing the new interval.

## Blog Studio authoring — 22 November

Blog Studio renders unsaved article previews through the authenticated HTML sanitizer. The visual editor inserts semantic HTML into the existing post body. The media selector loads published records on demand. The authoring and public delivery paths remain independent.

## Native appointment booking — 23 November

The native staff workspace now has an online booking form on assigned enquiries. Its POST uses the existing CRM bearer session and the shared calendar lock. A stable submission ID links the private appointment and its creation audit. Replaying a completed request returns the current appointment, including subsequent changes.

## Offline mobile agenda — 23 November

On an opted-in mobile workspace refresh, the API supplies a bounded personal calendar summary alongside leads and tasks. React Native reads the summary from the same encrypted snapshot for online or offline viewing. Calendar writes and workspace refresh share a request guard.

## Native personal reminder inbox — 23 November

The native staff inbox shares the web reminder service for paging and read acknowledgements. It resolves reminder dates from current task, appointment and application records. The mobile workspace opens the corresponding native detail screen.

## Native lead activity — 23 November

Web lead details and the mobile read API share a server projection of the conversation timeline. The native lead editor requests activity on demand and discards history when hidden or backgrounded.

## Native internal notes

Web and native note writes share the lead and staff access locks.

## Native application creation

Native lead details can create an application and open the confirmed case. The CRM shares validation with its web form.

## Native application detail editing

The mobile application PATCH action extends the existing versioned progress write with optional detail fields.

## Application document checklist

Web and native screens share document-category summarization. The mobile application loads the checklist for its linked enquiry on demand.

## Native application search

The mobile application list uses the shared scoped case queue for filtered and unfiltered requests.

## Native application deadline filters

The scoped application list can filter by pending deadline as well as text and stage.

## Application-to-lead navigation

The mobile application opens its linked lead through the existing online lead endpoint.

## Lead applications

Native lead details open an application list scoped by lead ID before pagination.

## Lead appointments

Lead details open a scoped appointment list. The mobile API shares lead-list scoping across cases and appointments.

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

Primary navigation uses Today, Leads, Tasks and More inside the existing Expo Router workspace entry. The workspace retains list state through navigation.

## Mobile draft navigation protection — 28 November 2026

The mobile workspace now owns a mounted-draft registry shared by lead, task, application, appointment and Finance screens. It stores dirty/busy flags and navigation callbacks, never field values. Native confirmation is separate from the pure guard policy. Parent lead exits and classification saves check nested creation/note drafts before remounting. Session/access cleanup retains priority over unsaved work. Drafts remain memory-only; this does not implement offline edits. The existing Expo Router entry still hosts the workspace; route extraction remains planned. [[Sessions/2026-11-28-05]]

## Routed mobile workspace — 28 November 2026 continuation

Top-level mobile destinations now use file routes in the installed Expo Router. `NativeWorkspace` owns authenticated state above a `Navigator`, so route replacement preserves sessions, saved workspace and parent lead/task search/list state. `WorkspaceRoute` supplies the rendered screen and binds SDK 58 removal prevention to the draft registry. The registry exposes a primitive aggregate protection snapshot, not field values. Top-level push/navigation actions become replacements so hiding a route cannot bypass its removal guard; separate record stacks remain future work. [[Sessions/2026-11-28-05]]

## Phase 2 Today checkpoint

Today derives bounded daily work from the existing scoped workspace; no new API or stored data.

## Phase 3 lead workspace checkpoint

Mobile NativeWorkspace separates lead Overview, Activity, Tasks and Edit. Activity/task surfaces mount on first visit and remain mounted when hidden to preserve draft and retry state. Exit checks cover hidden drafts. Typecheck/lint, 21 tests, both exports and a dedicated actual-Router browser draft-retention check passed; screenshot inspected. Harness `/tmp/proconsulting-lead-workspace.cjs`, evidence `/tmp/proconsulting-lead-workspace.log`. Full save/retry and linked-record regression acceptance remains pending. No API/schema change, native tooling installation or publication.

## Shared operational time-entry checkpoint

Mobile `src/OfficeDateTime.tsx` provides separate date/time fields with explicit Karachi time and optional deadline clearing. `src/office-time-input.ts` reuses booking-time validation; task/application create/edit and appointment reschedule callers disable invalid saves. Original timestamps are retained until edited, including seconds; local edits convert to UTC. Typecheck/lint, 23 tests and existing actual Router regression passed. Full rendered application-clear/reschedule acceptance remains pending. No native dependency, tooling installation or publication.

## Phase 5 account/update checkpoint

Mobile `src/AccountUpdates.tsx` adds a guarded account route; `src/update-client.ts` checks/downloads via installed Expo Updates, including rollback responses. It exposes version/run type, download feedback, explicit restart and saved-workspace metadata/removal. Aggregate draft/busy guards block restart; failures restore controls. Typecheck/lint, 24 tests, both exports and actual Router synthetic update-state/restart-guard/cache-clear checks passed; screenshot inspected. Mobile `docs/ACCOUNT-UPDATE-ACCEPTANCE.md` records exact scope. No native dependency/config/runtime change, tooling installation or OTA publication. Offline lifecycle review and real device delivery remain pending.

## Persisted offline status and pending-update review

Fixed AccountUpdates displaying in-memory data as saved: it now reads the serialized secure-cache restore path and verifies matching account identity. Loading/absent/read-failure states are distinct; stale unmounted reads are ignored. Extended storage test covers account replacement and clear. Actual Router synthetic checks passed native-pending update visibility after route remount, progress/check/download locks, restart protection, cache mismatch and read failure. Typecheck/lint, 24 tests and both exports passed. Mobile `docs/ACCOUNT-UPDATE-ACCEPTANCE.md` records evidence. Offline policy review is locally accepted; real handset storage/update delivery remains pending. No installation, provisioning or publication.

## Mobile storage recovery — 29 November 2026

Temporary secure-store read failures now preserve encrypted data and fail closed. Startup retry and Account reread validate it again before use. Corrupt/expired content still clears. Account removal awaits success; active removal participates in navigation/update protection.

## Mobile role workflows — 29 November 2026

Report applied scope/page and reminder unread selection are owned by the persistent mobile workspace; private report payloads remain online-only component state. Finance stays mounted but hidden during background, so expense drafts and uncertain retry state survive. Role checks remain server-enforced; a Finance denial clears all local financial results and requests workspace revalidation.

## Native manual enquiries — 29 November 2026

Native manual enquiry creation uses GET/POST `manual-lead` in the existing CRM mobile API and delegates persistence to `createManualLead`, shared with web. The native form owns its in-memory submission ID/draft; the workspace guard invalidates encrypted snapshots before creation. Only ID is returned. No standalone backend or schema was added.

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

Creation capability is now advertised by the lead web loader and native API from the default-off recurrence flag. Web/native creation controls submit the optional rule; legacy follow-ups omit recurrence metadata. A native POST recovery adapter delegates to the shared manager-only service; recovery UI and complete lifecycle acceptance remain pending.

## Recurring follow-up source acceptance — 30 November 2026

REMIND-03 source workflow is locally accepted: anchored daily/weekly/monthly creation, completion with one deterministic pending successor, confirmed activation, manager recovery on web/native, cancellation and anchor-preserving snooze. Failure tests cover each persistence stage, lost acknowledgements, duplicate/concurrent requests, scope/version/active-owner guards, pending handoff, duplicate blockers and stale/pending reminder exclusion. Web rendered controls and actual Expo Router synthetic native flows passed, including uncertain retry/freeze/reload and capability compatibility. Native typecheck/lint, 28 tests and both platform exports passed. General CRM checks are recorded in [[Session Wall]]. No schema provisioning, VPS deployment, worker activation, Android tooling, physical-device acceptance or OTA publication. Default-off flag remains required; retained locks need targeted operator reconciliation after owners stop.

## Overdue escalation source — 30 November 2026

Overdue escalation reuses the reminder worker and private notifications. Per-recipient staff thresholds are read under lead → staff locks; deterministic notification identities bind source version, owner, deadline, recipient and policy. Current-role/policy/source validation suppresses stale escalations. Native maps the new kind to the existing task target. Delivery stays default-off.

## Task classification and completion source — 30 November 2026

REMIND-05 adds optional taskType/taskPriority/completedAt. Shared create and classify paths validate canonical values and bind creation retries. Classification runs under lead/staff checks, requires reason/current version, preserves schedule/anchor and invalidates stale reminders. Recurring journal time supplies parent completion timestamp and successor payload retains classification without completion history. Web/native consume gated option lists and legacy display defaults.


## REMIND-06 observed source drift — 30 November 2026

Task delegation now has shared source paths: `task-delegation.server.ts` supplies manager delegation and locked minimal contact reads; `reminder-policy.ts` binds task access to the current lead owner/team without extending general lead access. Personal queues, reminders, recurring successors and handoffs consume this policy. Web `/admin/tasks/:id` and native task controls are connected behind the default-off capability. This is uncommitted implementation, not production behavior.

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

REMIND-09 working-tree source adds `case-reminders.server.ts` for management settings over existing case/lead/staff authorization. The worker supports bounded seven-day case scans and explicitly nominated `case-review` notices; the inbox revalidates source/version/role and maps review links to the application workspace. No permission grant is created. This source is not yet accepted or deployed.

[[Session Wall]] · [[Feature Ledger]]


## REMIND-09 connected acceptance progress

REMIND-09 source is connected across shared settings/policy, worker/inbox, web and native controls. Explicit active global reviewer nomination creates no access grant and never broadcasts to the directory. Optional case offset/reviewer fields are source-only; flag remains default-off. Targeted 78 tests passed (`/tmp/proconsulting-case-reminder-guarded.log`), including lost/unknown writes, role guards, handoff and review delivery isolation. Rendered web/native cross-draft/cache/uncertain/reload/legacy checks passed; styled screenshots inspected. The earlier HTTP409 was correct for an empty deadline; the fixture now verifies rejection and sets a deadline through the API. Native typecheck/lint and 29 tests passed; final exports/general checks remain required. No deployment/provider/device/publication changes.


## Scoped web reminder navigation

REMIND-10 fixes the ledger-recorded web task reminder navigation gap. `notification-links.ts` routes task/escalation notices to `/admin/tasks/:id` only when the existing task-workspace capability is enabled; legacy disabled mode keeps lead links, and appointment/case/review targets remain their scoped record routes. `requireStaff` continues denying restricted managers at the inbox boundary (the initial test assumption that they could load legacy links was corrected; no permissions widened). IDs are URL-encoded. Targeted 48 tests passed in `/tmp/proconsulting-reminder-links-scope-accepted.log`; rendered actual Notifications view verifies all five targets, task click and disabled fallback (`/tmp/proconsulting-reminder-links-rendered.log`). No native source, schema, worker, provider or release change. General verification pending.


## MOB-39 durable note prerequisites

MOB-39 adds authenticated stable identity for a native queue kept separate from disposable snapshots. Native storage uses per-account SecureStore banks; dispatch verifies current server identity and reuses addNote submission IDs. Root/UI wiring is still pending.


## MOB-39 connected native workflow

MOB-39 is now wired into the native timeline and Account and updates. Explicit queueing uses the existing note UUID; the pending panel reads separate per-account SecureStore banks and invokes live-identity-checked sync through the root write/navigation guards. No native background service or web wrapper.


## MOB-40 partial saved-note architecture

Source inspection finds an opt-in workspace projection issuing staff-bound note identifiers and expiry, plus native cache sanitization and version-2 consumed-token storage. The cold-offline form and root cache-publication/compaction wiring are not implemented. These are unfinished source changes, not an accepted or deployed workflow.


## MOB-40 connected source checkpoint

MOB-40 now connects saved-enquiry composition to NativeWorkspace. Automatic offline retry pauses while its form is open; native account/cache expiry and editor reset paths clear it. Consumed history compacts only after successful fresh cache publication; pending notes remain separate.


## MOB-41 online document review

MOB-41 adds authenticated online-only lead document metadata and shared versioned review through mobile API. Native Lead Documents uses the existing private document workflow; it excludes file IDs/checksums/storage keys and never adds document records to workspace snapshots. Backgrounding hides rows and requires reload before further review.


MOB-41 lifecycle refinement: private review state remains mounted across foreground changes; visible metadata is cleared and review controls stay unavailable until an explicit fresh load. A delayed write cannot restore stale visible rows. Native file transfer remains outside this accepted review workflow.


## MOB-42 upload prerequisites

MOB-42 adds optional immutable upload submissions to the shared document service. Actor/enquiry/UUID derive stable document, file and private audit-intent IDs. A fingerprint binds original file bytes, safe name, MIME, category and office expiry. Matching verified completed documents confirm a retry without another storage write; unresolved intents stop for reconciliation. Existing web callers omit the optional token and retain their current behavior.


## MOB-42 native upload source

MOB-42 native source now connects selection and multipart upload. The picker copy moves into an app-owned temporary directory; originals stay untouched. Explicit upload rechecks current lead access, freezes payload after an uncertain result and uses the server-issued submission UUID. Native metadata and selections remain outside offline snapshots. Startup clears owned leftovers; pending operations clean up after unmount. Device filesystem/provider behavior is not verified.


## Native dependency and preview preparation

SEC-DEP-01 keeps SDK58 and React Native0.88.1 while aligning recommended Expo58.1.0/Router/Linking/Updates/StatusBar tooling. Fingerprint alone receives minimatch11.0.10 through a scoped npm override; real consumer path-selection/amplification tests pass. Android source blocks FileSystem legacy broad read/write storage permissions; configuration introspection confirms removal rules, not an installed APK manifest.


## Installed live preview environment

DEV-PREVIEW-01 now has a working local Metro development server, Android Studio/JBR/SDK tools and a booted isolated Android16 ARM64 AVD with SDK58 Expo Go installed. Phone and emulator preview consume development bundles; they do not replace the deployed CRM API or the branded installed APK. The preview server served an Android bundle; native app-screen inspection is pending explicit ADB control authorization.


## 1 December preview checkpoint

Native document preview source uses the shared authenticated binary download service; no public attachment URL is exposed. Native temporary copies are bounded, signature-checked and kept only for explicit viewing, with foreground/access revalidation and cleanup. Source acceptance is in progress; not deployed.


## Shared contact correction source — 1 December

CRM-04 shared contact corrections use a private contact_profiles record keyed by confirmed group, not multi-enquiry fan-out. Original enquiry/consent/message data is preserved. Global management access, current group/anchor/master versions and existing locks/audit protect edits. Default-off coordinated web/native capability; source-only schema.


## Native expense receipt progress

MOB-44 source exposes owner-scoped receipt metadata, scanned attachment and private binary access to native Finance. Stable submission fingerprints guard retries; receipt temporary files have separate namespaces and a 5 MiB limit.


## Duplicate follow-up pagination

CRM-05 adds bounded 25-item pages to management duplicate review; pair, merge context, owner scope and versioned move guards remain intact. Targeted synthetic 30-item paging/access test passes. Rendered interface acceptance remains pending.


## CRM-08 maintenance observation — 2 December 2026

CRM-08 in-progress source adds append-only internal note corrections as deterministic activity records, with lead/staff/note serialization and current access checks. This is not accepted or deployed.


## Note corrections source acceptance

CRM-08 uses immutable activity revisions, scoped reads, lead/staff/note locks and ten bounded multi-ID queries. Missing intermediate revisions fail closed; a 100-correction limit applies.


## Scoped pipeline board

CRM-09 read-only stage board uses the existing lead scope, with independently paginated 25-row columns. Synthetic counselor/global/team access and rendered narrow/wide paging tests pass; CRM verifier passes. Twelve stage queries per load; target performance and deployment remain unverified.

## Counselor self-claim (local source)

The default-off claim service exposes a minimal scoped unassigned queue and serializes claims with the existing lead and staff-access locks. Web and native clients use the same authorization and audit path. The native client clears its saved workspace before a write and retains uncertain claim state across screen unmounts. Release and target query verification remain separate.

CRM-11 source adds default-off consultation relinking during duplicate review, serialized by the existing two lead locks and staff-access lock; consultation reporting fields and original activity remain unchanged. Full merge remains open.

CRM-12 source adds default-off versioned application relinking to duplicate review. Both enquiry locks and staff access lock protect the move; stale notices are invalidated by the application version.

CRM-13 adds default-off appointment relinking to duplicate review, serialized under both enquiry locks, staff access and the shared appointment calendar lock. Only lead linkage and version change; existing calendar slot and attributes remain.

CRM-14 source introduces default-off private document relinking under two enquiry locks and staff lock; only the document link and review version change, never the storage object or scan metadata.

Private document downloads now hold the initial enquiry lock and reread the metadata before access checks; a concurrent relink is rejected so a stale enquiry link cannot authorize a file after movement.

CRM-15 adds default-off archived duplicate-reference repointing under sorted locks for all three enquiries and the staff lock; records and history remain intact.

CRM-16 source adds default-off explicit duplicate follow-up-date reconciliation under both enquiry and staff locks. The retained date is written before the source is cleared; partial writes retain locks. Separate follow-up tasks are unchanged.

CRM-17 source adds default-off manager-only duplicate field comparison and auditable retained-priority selection under both enquiry and staff locks. Original identity, consent, stage and attribution remain on their original records.

MOB-45 source adds default-off manager-only native duplicate preview and archive endpoints reusing shared duplicate validation, audit and locks. Native linked-enquiry review uses current versions and clears the offline workspace before an archive; uncertain results freeze retry.

MOB-46 source extends native duplicate review with gated paged open-task projection and movement through the existing shared duplicate task service. Offline cache is cleared before the write; uncertain outcomes freeze the flow.

MOB-47 adds default-off native duplicate priority and follow-up date decisions, projecting only the needed values and invoking the existing audited versioned shared services. Native clears its offline workspace before writing and freezes uncertain outcomes.

MOB-48 source adds gated native duplicate linked-record paging and individual moves for consultations, applications, appointments, private documents and archived references. Minimal per-kind projections invoke existing shared services and invalidate offline workspace before writes.

CRM-18 guided duplicate review derives readiness from live blockers and feature flags. Web and native present channel-specific control availability; individual moves and the final archive still use existing shared services.

CORE-02 hardens the shared public intake boundary: a reference collision is accepted only when submitted name, email, phone, service, source, destination and allowlisted enquiry details match the stored original. CRM routing/status fields are excluded from the comparison.

REMIND-11 source adds a default-off first-contact marker for new public/manual enquiries and a bounded intake-worker pass. After assignment, a deterministic task/audit ID and shared lead/staff locks support retry and partial-write recovery. Delay uses elapsed minutes, not business hours.

REMIND-12 source in progress: an unconnected timezone-aware working-time evaluator handles weekday windows, partial minutes and DST; targeted synthetic cases pass. Its minute-by-minute scan is bounded to 400 days and may be too slow under worker load. Optimize and verify it before integrating manager configuration, escalation worker and scoped web/native inbox; no deployment or activation.

REMIND-12 continuation: bounded cache shares timezone-minute lookups across enquiries; cross-zone and cross-schedule isolation tests pass along with existing DST checks. A local synthetic batch of 50 identical five-working-day targets took 106ms cold and 78ms warm. This is not a sparse/older-range or production load test. Worker, manager configuration, inbox, rollout and source acceptance remain pending.

REMIND-12 continuation: bounded per-day prefix cache reduces repeated calculations; synthetic oracle checks cover Karachi, New York and Lord Howe time changes and partial-minute boundaries. A sparse 25-enquiry one-year batch measured 9.458s cold and 3ms warm locally. Cold latency and the 400-day indeterminate limit remain blockers to worker integration. Settings, notification integration, release and acceptance remain pending.

REMIND-12 continuation: replacing repeated FIFO cache deletion with bounded reset reduced the prior 25-enquiry sparse annual synthetic batch from 9458ms to 758ms cold and 3ms warm. A shared unassigned escalation eligibility check now rejects changed/assigned/contacted/duplicate leads and inactive, restricted or revoking managers; focused tests and full verifier pass. The 400-day limit, configured policy, worker, web/native inbox, target workload and release remain pending.

REMIND-12 continuation: a default-off manager-only policy save service validates timezone and working schedule, canonicalizes days, checks current role and stale values, records an audit, and handles uncertain writes under the staff lock. Synthetic tests and the full verifier pass. Optional staff policy schema is source-only; no settings UI, worker, scoped inbox, target provisioning or release.

REMIND-12 continuation: gated web settings expose manager timezone, working days, start/end and response minutes using the protected policy service. Form conversion and service tests plus full verifier pass; browser rendering is unverified. Worker, scoped inbox, mobile controls, 400-day handling, target schema and release remain pending.

REMIND-12 continuation: gated worker now scans 25 New enquiries per page, takes enquiry/staff locks, validates current manager policy and generates deterministic private notices. Web inbox checks current policy hash, lead version, assignment and recipient. One synthetic retry/assignment test and full verifier pass. Source acceptance requires paging/race/failure, scoped inbox and mobile tests; 400-day bound, additive policyHash schema, provisioning and activation remain open.

REMIND-12 continuation: mobile API maps validated first-response notices to lead targets; synthetic API test checks that assignment hides the notice. Native reminder source opens the enquiry and labels it correctly; local mobile commit 8f09c7e has no remote. Native typecheck/lint/tests and CRM verifier pass. Rendered/device checks, native policy settings, concurrency, 400-day limit, target and release remain pending.

REMIND-12 continuation: gated mobile API and native management controls now load/save recipient working schedules through the shared server service. Synthetic API checks cover disabled flag, manager access and stale writes; native API client check, typecheck, lint, existing tests and CRM verifier pass. Native commit d01c282 is local only. Rendered/device checks, real interleavings, 400-day limit, target schema and release remain pending.

REMIND-12 continuation: a bounded resumable working-time slice calculation passes synthetic tests over 400 days and DST. It is not connected to the worker; durable progress must be bound to lead/version/recipient/policy and verified for retry, restart, scope and schema before integration. Existing worker retains its 400-day limit; full verifier passes. No release or activation.

REMIND-12 continuation: worker now persists 30-day first-response progress slices in a proposed private collection keyed to lead/version/manager/policy; web inbox checks the completed binding before showing long-schedule notices. Synthetic beyond-400-day progress and inbox binding tests plus full verifier pass. Delayed/lost progress writes, restart, target access/load and rendered/device checks remain pending. New collection is unapplied; flag stays off.

REMIND-12 continuation: uncertain progress POST/PATCH outcomes now retain the lead and staff locks; definite rejections release them. Synthetic failure-before/lost-ack tests and controlled lock-clear retry pass, as does the full verifier. Real delayed writes, process restart, target recovery and rendered/device checks remain open; feature stays off.

REMIND-12 continuation: worker starts directly with bounded 30-day slices, avoiding an initial 400-day scan; synthetic 25-slice/five-zone cold benchmark took 2087ms without database latency. Signed-in isolated web settings HTML and save/reload passed; the first check used an incorrect expected label and passed after correcting it. Local browser use is disabled in Work settings, so this is not visual acceptance. Target load, native visual/device, business retention decision and release remain open; no automatic progress deletion.

REMIND-12 continuation: first-contact task generation and escalation now share New/Attempting contact stage criteria. Synthetic tests verify unassigned deferral, creation after assignment and recovery of a pending audit after stage change. Full verifier passes. Visual/device, target schema/load, retention and release remain pending.

REMIND-12 continuation: worker filters cycle-start roster to eligible configured managers and rereads each under the staff lock; assigned or duplicate enquiries do not acquire that staff lock. Synthetic tests verify reduced reads and no false contention; full verifier passes. Newly enabled policies enter on the next roster scan. Target load/schema, visual/device, retention decision and release remain pending.

CRM-19 in progress: web and native no-first-contact discovery filters select New and Attempting contact stages and can be saved with priority. Synthetic tests cover counselor/team scope, pagination, stage exclusion, mobile API and capability fallback. Native ea801ff local only; typecheck/lint/57 tests and CRM verifier pass. Stage is a proxy for contact, not notes analysis. Rendered/device and target multi-stage query/release acceptance remain pending.

CRM-20 in progress: explicit ref: search matches exact enquiry ID through the existing scoped query. Invalid references fail closed; counselor/team scope, combined filters and mobile API pass synthetic tests. Signed-in isolated web HTTP search passed. Native capability guard source c82bca4 is local only; native checks and full CRM verifier pass. Target query, visual/device and release checks remain pending.

CRM-21 in progress: gated web/native contact-attempt logging records explicit channel, outcome and optional note as an idempotent scoped activity; no stage update or message is sent. Synthetic service, mobile API/client and signed-in web submission/timeline checks pass; native 289c9a1 local only, native typecheck/lint/58 tests and CRM verifier pass. An initial test edit had duplicate local variable names and a legacy projection mismatch; both were corrected before passing. Native rendered/device, target, first-response reporting and release remain open.

CRM-21 continuation: a separate default-off projection records the first explicitly Connected event timestamp and ID under lead/staff locks, preserving unanswered outcomes and retry safety. First-contact task and unassigned escalation suppress valid connection evidence; invalid projection fails closed/degrades health. Synthetic recovery tests and full verifier pass. An initial shared-module import required correction for direct Node/TypeScript resolution before checks passed. Values mean first recorded after enablement, not confirmed absence of older contact; discovery/report integration, target schema/recovery, visual/device and release remain pending.

CRM-21 continuation: with the default-off connection projection enabled, pre-contact discovery excludes nonempty connection evidence and scoped operational reports classify recorded, unknown and invalid markers. Missing legacy markers remain unknown, not confirmed no-contact. Synthetic counselor/team/report tests, native checks and full verifier pass; native 45c5976 local only. New query indexes, target behavior, rendered/device checks, first-response time reporting and release remain pending.

CRM-21 reporting derives an elapsed-time average from each scoped enquiry creation time and its first explicitly logged Connected event. It excludes missing, invalid and negative intervals and reports the sample and exclusions; the metric measures logging time, not actual contact or working hours.

CRM-21 native management reads connection aggregates through a private no-store mobile API which reuses the web operational report. The existing mobile API rejects team-restricted managers; they use the scoped web report. Native results require online access and are not cached.

CRM-22 intake cohorts derive the latest 12 UTC creation months and current source breakdowns from the existing scoped bounded lead scan; invalid and future creation dates are counted separately. The native endpoint exposes aggregate data without caching and preserves mobile restricted-manager denial.

CRM-22 intake cohorts support 3, 6, 12 or 24 UTC months; 12 remains the default. Native validates the returned month count so older servers cannot silently misrepresent a selection.

CRM-22 web cohort CSV uses the shared scoped scan, revalidates staff scope, audits release and fails if the 10,000-record limit is exceeded. CSV contains aggregates only; each month lists up to 20 source groups plus a separate remainder.

CRM-22 native CSV sharing calls the existing audited aggregate export through a private no-store mobile API, then hands CSV text to the operating system share sheet on explicit action. It does not create a file attachment.

CRM-23 current workload is derived from a bounded, scoped lead scan. It counts current owner assignments in recognized nonclosed/nonconverted stages, separately counts unassigned and unknown stages, and looks up at most 20 assignee names. Historical assignments and task workload are not inferred.

CRM-23 assignee drill-down uses a scoped live paginated owner plus active-stage query, verifies each returned row and revalidates manager access; it is not a snapshot of the earlier aggregate scan.

CRM-23 unassigned drill-down queries empty or null owner values with the same active-stage and team restrictions. Malformed whitespace-only owners are counted separately as unavailable assignees, avoiding a mismatch between counts and the query.

CRM-24 reports globally scoped open task records in bounded ID-ordered pages, grouped by current task owner and classified by elapsed deadline. The report includes orphaned task records and does not infer historical assignments or team task scope.

CRM-24 task-owner drill-down uses a live paged current-open task query, validates owner/status and rechecks global management. It lists all open deadlines for the selected owner; individual deadline bucket filtering is not implemented.

CRM-24 filtered owner task lists reuse the report deadline classification and scan up to 10,000 owner tasks in ID order per request. They use fresh server time rather than an aggregate snapshot; truncated scans are disclosed.

CRM-25 identifies open enquiries by built-in lead document update time and current scope. It is explicitly not a last-activity or last-contact measure; linked records may change independently.

CMS-04 adds a purely offline, read-only validator for a human-reviewed Ghost route and visibility manifest against an import plan. It neither verifies historical traffic nor changes routes, content or providers.

CMS-04 Ghost dry-run inventory includes both feature and sanitized inline image references; it does not download media or verify rights or availability.

CMS-04 dry-run importer inventories candidate same-origin HTML anchor links without query/fragment values. The offline manifest validator summarizes matching and unreviewed targets without printing URLs; it does not establish link validity.

CMS-04 media HEAD review is read-only, requires explicit hostname allowlisting, pins public IPv4 resolution, limits concurrency/time and does not follow redirects. Reports contain indexes/status categories rather than image URLs.

CMS-04 media review optionally performs a public-IP-pinned GET with a 10 MiB per-image streaming limit, supported image signature checks and SHA-256 metadata. It stores no image bytes and does not fully decode or determine rights.

CMS-04 candidate link review uses explicit host allowlisting, public IPv4 pinning, HEAD or bounded-header GET, and no redirect following. Private reports contain candidate indexes/status, not URLs.

CMS-04 candidate link response checks now bind their indexes to an inventory digest. A read-only correlator creates private index-only issue reports; digest binding is not authenticity or route verification.

CMS-MOB-01 adds a content-only mobile workspace for editor/publisher roles without CRM data, plus scoped paginated article metadata reads that recheck staff access. Native overview does not expose or render article body.

CMS-MOB-01 optional body reads convert server-sanitized HTML into bounded native text/image blocks using the explicitly declared existing htmlparser2 dependency. Authorized clients load HTTPS images only on user action; no article body is saved for offline access.

CMS-MOB-01 working tree contains an unverified mobile metadata update service and API branch; it uses article and staff locks and patches metadata fields while preserving article body. This is staged source work, not accepted or deployed.

CMS-MOB-01 staged metadata writes use a default-off server capability, current staff revalidation, per-article and staff-access serialization, version checks, a revision snapshot and audit intent. Native editing is limited to metadata; article content and publication state are preserved. Uncertain writes retain locks for operator reconciliation.

CMS-MOB-01 staged publication uses a separate default-off capability and a publisher-only server write. It revalidates current access and version, snapshots the existing article, records an audit intent, and changes only status, scheduled/published time and version. Uncertain outcomes retain the article and staff-access locks. Ghost remains the public provider until migration acceptance.

CMS-MOB-01 append-only native text authoring is staged behind a separate default-off capability. The server escapes plain text, appends structured heading/paragraph markup to the original body, revalidates access and version, snapshots and audits the write, and retains locks on ambiguous results. It does not replace existing rich content.

CMS-MOB-01 staged native draft creation issues a server-generated submission identity, serializes against shared article creation and staff-access locks, checks section/slug uniqueness and writes a draft with an audit intent. Plain text is escaped; ambiguous writes retain locks. The posts unique section/slug index remains a target prerequisite.

CMS-MOB-01 staged revision history lists a limited projection, previews sanitized content blocks and restores content through a versioned, audited write. Restores keep current URL and publication state, snapshot current content and retain locks for uncertain writes. Raw revision metadata is not returned to the mobile client.

CMS-MOB-01 staged native cover selection projects only public media metadata and locks the article, selected media and staff access before rechecking visibility, role and version. It snapshots/audits the change and retains all three locks on uncertain writes. Native upload and visibility management remain separate work.

CMS-MOB-01 staged native image uploads use a server-issued submission identity, private media storage, signature/size validation, current staff recheck, audit intent and media/staff locks. An ambiguous upload retains those locks; the mobile app isolates and removes its temporary copy. Making an image public remains a separate publisher operation.

CMS-MOB-01 staged media library exposes a limited authorized metadata projection and private bounded image previews through an isolated device cache. Visibility changes require a current publisher, compare the previous visibility, audit the mutation and retain media/staff locks on uncertainty. Making media private can invalidate article image links.

CMS-MOB-01 staged native HTML source editing reads only sanitized article body, detects stored markup that would change, previews sanitized blocks and requires explicit acceptance for changed sanitization. A versioned body-only write snapshots and audits the original and retains article/staff locks on uncertainty. This is source editing, not visual block editing.

CMS-MOB-01 staged visual text editing parses the current article into indexed source fragments, permits changes only to canonical plain paragraphs/headings/quotes and preserves all other fragments byte for byte. The server re-derives fragments under current role/version locks, escapes replacement text and snapshots/audits before writing; complex blocks remain read-only in this view.

The staged visual editor can also change individual text runs within canonical bold, italic and link tags. Server-derived source offsets preserve the existing tags, link targets and unrelated fragments; only selected text is escaped and replaced. Unsupported or noncanonical structures remain protected.

The staged visual editor can add bold, italic and HTTPS links to selected non-overlapping ranges in supported text runs. The server validates UTF-16 range boundaries and URL safety before escaping and inserting only the chosen markup; unsupported fragments remain unchanged.

The staged visual editor exposes removal and HTTPS-target changes only for simple inline wrappers enclosing one text node. The server derives wrapper offsets, validates the intended operation and preserves unrelated bytes; complex and ambiguous wrappers are not exposed for these operations.

The staged visual editor supports one versioned structural operation at a time: insert a plain text block, delete an editable block or swap two editable blocks while leaving protected source fragments in their existing slots. Structural writes use the same snapshot, audit and uncertain-write locks as other visual edits.

Staged visual image insertion selects only published media, locks article/media/staff access, revalidates current visibility, and inserts an escaped figure with alt text and caption. Other fragments remain byte-preserved; inserted figures are protected in the visual editor.

The staged visual editor recognizes exact simple first-party media figures and permits image description edits, replacement, deletion and swapping. All other figures stay protected. Replacement locks and rechecks the new public image; edits retain other source fragments.

The staged visual editor recognizes canonical plain numbered/bulleted lists and supports versioned list creation and editing. Nested, formatted or noncanonical lists remain protected. Server validates and escapes every item while preserving unrelated source fragments.

The staged visual editor recognizes bounded canonical plain tables and supports versioned creation and editing. Noncanonical, formatted or merged-cell tables stay protected; unrelated source fragments remain unchanged. The mobile table draft is held by the parent editor during foreground revalidation.

The staged visual editor can project and update supported inline text runs inside canonical formatted list items. Run offsets preserve surrounding list and formatting bytes; nested or unsupported lists remain protected.

The staged visual editor projects supported nested-list text runs with item paths up to five levels and preserves surrounding nested structure byte for byte. Deeper or unsupported markup remains protected; matching mobile/server versions are required.

Staged visual list structure editing inserts a sibling or child at a validated item path while retaining existing source bytes and enforcing depth/item limits. Nested item deletion and reordering remain separate work.

Staged visual nested-list operations can delete or swap supported sibling items using validated source positions. Nested children remain with their parent; the last item cannot be deleted through this control. Writes preserve unrelated source and use existing version/audit/lock recovery.

Staged visual formatted-table editing projects supported cell text runs with row/column positions and preserves existing cell, inline and neighboring markup. Merged or unsupported table structures remain protected.

CMS-MOB-01 stages server-side status and section filtering for the paginated native article library. The server validates filters and rechecks the content role; only metadata is returned.

CMS-MOB-01 now stages bounded, server-side title full-text search alongside article filters. The index definition is source-only; Appwrite determines tokenization and matching.

CMS-MOB-01 formatted-table row moves and deletion use validated source offsets and reparse the result, preserving other rows and protected blocks. At least one body row must remain.

Formatted-table row insertion validates a bounded row of plain text, inserts it at a parsed row boundary and reparses the result; existing markup remains intact.

Canonical empty formatted-table cells are now projected as zero-length editable text runs at validated source offsets; other markup is preserved.

Supported empty inline bold, italic and link wrappers project zero-length text runs at validated source offsets, including in supported lists and tables.

Native article discovery now stages exact stored-author filtering alongside title, status and section queries, with server role rechecks and paginated metadata-only results.

The web blog inventory stages metadata-only paginated discovery with title search and status, section and author filters. The loader rechecks current staff access after the query and returns private no-store responses.

Article duplication stages a shared web/native service with source-version and current-role checks, distinct draft identity and an audited create under post/new/staff locks. Unsanitized source is rejected rather than silently changed.

Draft duplication now preserves validated Ghost-style tags and image captions in addition to image alternative text; unsupported tag shapes cause a review error.

Article tags use a shared versioned, role-rechecked mutation with revision and audit records under post/staff locks. Existing tag entries and unrelated metadata are preserved.

Featured article state is stored as an explicit optional metadata boolean through versioned web/native mutations. Missing historical values remain unknown; public delivery does not yet consume the setting.

Appwrite-backed public listings can project an explicitly true featured marker and render a label when a separate default-off display flag is enabled. Published/time filtering and chronological ordering are unchanged; Ghost output is unchanged.

Feature image descriptions use a versioned web/native mutation preserving unrelated metadata; cover selection replaces its caption and revision restores recover it. A separate default-off Appwrite public display gate renders bounded caption text.

Revision restore can explicitly restore tags and featured state from validated snapshots while preserving unrelated current metadata. Web/mobile previews disclose the values, and the server requires a matching restore-mode acknowledgement.

Web/native social metadata uses a bounded, versioned, role-rechecked mutation preserving unrelated metadata. Appwrite-only public social tags are separately gated and whitelist HTTPS image URLs.

A separately gated revision mode previews and restores bounded social-sharing fields with an explicit client acknowledgement, preserving unrelated current metadata.

Article duplication now copies bounded, type-validated social sharing fields alongside tags and image descriptions, excluding unrelated source metadata and identity.

Canonical overrides use versioned web/native mutations with role checks and a separately gated HTTPS-only Appwrite public projection. Invalid imported values fall back to existing canonical URLs; Ghost output is unchanged.

A separately gated revision mode previews and restores canonical metadata with explicit client acknowledgement, preserving unrelated current fields.

CMS-MOB-01: A default-off, private per-actor/post recovery storage service is staged independently of published posts. It has no route or client yet.

CMS-MOB-01: The staged private recovery endpoint uses authenticated, no-store reads and same-origin bounded writes; it remains default-off and unused by the editor.

CMS-MOB-01: The staged web editor can review private recovery content as text and explicitly load sanitized content without changing publication status.

CMS-MOB-01: Staged web autosave writes private actor-bound recovery snapshots independently of publication; existing unreviewed drafts block automatic replacement.

CMS-MOB-01: Recovery discard clears the active payload but retains a monotonic revision marker to reject stale concurrent writers.

CMS-MOB-01: Native recovery review and discard call the same actor-bound versioned service through separately gated mobile API resources.

CMS-MOB-01: Native body recovery autosave shares the private versioned store and preserves other recovery metadata written on web.

CMS-MOB-01: Staged web bulk archival delegates each selected version to the existing publication service; batches report individual outcomes and are not transactional.

CMS-MOB-01: Native bulk archival uses the same per-article publication service through a separately gated mobile endpoint.

CRM-CUSTOM-01: Staged custom definitions and per-enquiry values live in separate private collections; web and native use shared scoped authorization and version checks.

CRM-CUSTOM-01: Ordinary lead stage changes validate required custom values under the shared definition lock. Initial intake and duplicate decision paths are not yet covered.

CRM-CUSTOM-01: Stage checks include ordinary transitions and duplicate archival. Initial intake remains durable; required New fields are enforced before leaving, while duplicate restoration remains a recovery exception.

CRM-COMM-02: Separate private per-enquiry communication preferences are available to scoped web/native staff; the original intake remains unchanged.

CRM-EDU-01: Private per-enquiry education profiles are separately stored and accessed through scoped web/native services; original intake and duplicate enquiry history remain separate.

CRM-TAGS-01: Enquiry tag sets use a separate versioned private record keyed by enquiry. Scoped web/native individual controls and a manager web bulk action share the server service. Archived duplicate tags remain readable and read-only; no automatic merge is provided. Source is incomplete pending native bulk and acceptance.

CRM-TAGS-01 continuation: the native manager bulk interface uses a dedicated management-only paginated selection endpoint and shared versioned mutation. Each batch item refreshes the authenticated session. Both client previews include selected names; uncertain outcomes halt further submissions until review.

CRM-QUAL-01: A private versioned enquiry qualification record stores a structured result, lost-reason category and optional context independently of stage and original intake. Web/native use the same scoped service; archived duplicates remain read-only.

CRM-IMM-01: A private versioned immigration profile stores staff-entered destination, visa category, relevant background, case-officer reference, dates and review notes separately from intake and applications. Web/native share scoped service operations; archived duplicate profiles are read-only.

CRM-FILTER-01: Service and destination filters extend the scoped server-side enquiry query and compose with existing search, owner, stage, priority and paging. Native checks server capability and applies the same exact comparisons to the locally saved page when offline.

CRM-FILTER-02: Source and received-date filters compose with scoped enquiry queries and existing web/native paging. Date input is an inclusive UTC calendar range translated to a half-open timestamp query; native verifies the server capability before applying filters.

CRM-COLLAB-01: A versioned enquiry handoff note creates an activity and deterministic generic in-app notice. Recipient eligibility is checked against current lead access on write and again when reading the notice; no email is sent. This is separate from ownership transfer.

CRM-COLLAB-01 continuation: a handoff activity can mention up to 10 currently authorized recipients, with one deterministic in-app notice each. Web assignment can open the handoff form after a successful save; the note is a separate write.

CRM-COLLAB-01 continuation: recipient discovery now pages active staff by stable ID in batches of 100 and filters each page for current enquiry scope. Clients preserve selected recipients and drafts across pages; access is rechecked when writing and reading notices.

CRM-BULK-TASK-01: Management bulk follow-up creation uses the existing retry-safe follow-up service, with a batch-derived per-enquiry submission ID, atomic current lead version and manager checks, and per-item outcomes. Processing stops on authorization loss or an unconfirmed result.

CRM-FILTER-03: Global managers can add a team ID to scoped enquiry-list queries; other roles cannot supply a team filter. Web/native use a bounded team directory and preserve the filter across server paging.

MOB-OFFLINE-01: Eligible personal nonrecurring, nondelegated follow-up forms can be cached with account-bound versions and tokens. Native stores up to five queued complete/cancel updates in a separate encrypted two-bank queue. Explicit sync checks current identity and scoped server access; deterministic audit IDs and a task marker allow duplicate-safe acknowledgment. Uncertain writes retain locks for reconciliation.

Tag edits can optionally maintain staged membership records under the existing lead/staff locks; management can reconcile one lead in source. Reads remain disconnected until complete backfill and readiness gates exist.

Tag-index backfill can process 25 source tag sets per cursor page under per-enquiry locks. The function does not persist progress or establish readiness; no read path uses it.

Tag-index backfill can persist a cursor and processed count in a private source-only progress collection under a serialized backfill lock. `scan_complete` does not grant read readiness.

A default-off management-only web page can advance the tag backfill and display scan progress; a completed scan does not enable search.

Staged tag-index verification compares active memberships against each authoritative tag set under lead/staff locks and pages through source records. This does not detect orphan index records or establish readiness.

Tag-index verification stages two resumable passes: authoritative tag sets detect missing/stale membership, and active membership records detect orphaned entries. Per-enquiry checks use existing locks; completion is not a cross-process readiness guarantee.

The staged management tag-index page can advance two-way verification, display aggregate discrepancy counts and restart a completed verification. These controls do not enable search.

The staged management index page can check and reconcile a known enquiry reference using existing locked services. Orphan membership repair remains separate.

The staged management page can page through discrepancy references and retire an orphan membership after fresh management, membership and authoritative-source checks under existing locks.

A staged audited activation primitive requires management, explicit confirmation, completed clean scans and index-write configuration. A separate default-off read guard requires the ready marker. Neither is wired to a filter; coordinated writers and lock-protected reads remain essential.

Default-off exact tag filtering scans active membership pages, queries each batch through existing scoped enquiry filters, merges results and paginates while holding staffAccessLock. Native and web source expose controls. High-cardinality scans and lock duration need target/load acceptance.

Tag-filter reads now hold staffAccessLock per membership batch rather than for the complete scan. A monotonically advanced index epoch detects intervening tag changes; staff scope is rechecked each batch and selected enquiry scope/version is rechecked before return. Results are still materialized across all matching memberships.

Tag filtering still scans every matching membership, but now retains only the first requested page boundary of sorted results plus one batch in memory. The total is a live scan, not a transactional snapshot.

Native manual enquiry source stages one encrypted account/origin-bound draft with a two-bank manifest. Offline recovery requires a previously opened online form; attempted submissions persist the same ID and payload and are never sent automatically.

## Appointment calendar file source

CAL-INVITE-01 stages an explicit permission-checked calendar file endpoint for booked appointments. The web downloads an ICS; the native client requests the same scoped content and opens a temporary private cache file in a compatible system viewer. No invitations are sent and no calendar provider is synchronized. See [[Sessions/2026-12-06-calendar-invites]].

CAL-ATTENDEES-01 stages scoped versioned attendee editing on existing booked appointments; web and native share a server service and private audit metadata. Initial booking entry remains unimplemented. [[Sessions/2026-12-06-appointment-attendees]]

CAL-ATTENDEES-01 also stages optional attendees during initial web/native booking; native retry identity includes the normalized attendee payload. [[Sessions/2026-12-06-appointment-attendees]]

CAL-WEEK-01 stages an owner-scoped weekly appointment schedule on web/native with current lead/staff rechecks and Karachi-time boundaries. It lists starts within the week and does not yet include cross-boundary carry-over or a team calendar. [[Sessions/2026-12-06-weekly-calendar]]

CAL-WEEK-01 now stages overlap queries and global-management all-counselor scope, superseding the earlier starts-only note. Team-restricted managers remain outside this view. [[Sessions/2026-12-06-weekly-calendar]]

CAL-WEEK-01 adds a web-only restricted-manager team calendar using team enquiry discovery and current scope checks. Native restricted-manager access remains unsupported by the shared mobile authorization. [[Sessions/2026-12-06-weekly-calendar]]

CAL-WEEK-01 stages an isolated, online-only native team-calendar session; other native CRM endpoints keep their restricted-manager guard. [[Sessions/2026-12-06-weekly-calendar]]

CASE-DETAILS-01 stages a private per-application tracking record with scoped, versioned web/native access and privacy-preserving audit. Next-action text is not a scheduled follow-up. [[Sessions/2026-12-06-case-tracking-details]]

CASE-DETAILS-01 adds team-scoped web access and separately gated application tracking in the isolated native team workspace; general mobile CRM guards remain unchanged. [[Sessions/2026-12-06-case-tracking-details]]

CASE-TASK-01 stages case-linked follow-ups using the existing task/reminder engine, with optional task case binding and current application scope. Separate linked duplicate moves are blocked; a separately gated coordinated move stages audit and operator recovery. [[Sessions/2026-12-06-case-followups]]

Staged team-manager mobile task-detail and mutation routes use current team, application binding and version checks; the native client provides completion, cancellation and rescheduling with foreground revalidation. Target and device acceptance remain pending; source changes are not evidence of deployment.

The staged coordinated duplicate-application move updates linked task and recurrence-journal bindings with audit and retained-lock recovery; its bounded and default-off rollout is described in [[Sessions/2026-12-06-case-followups]].

COMMS-TEMPLATE-01 stages private reusable communication template storage and a scoped service, behind a default-off gate. Web/native discovery checks current lead access and communication restrictions; direct external handoff remains unimplemented. [[Sessions/2026-12-06-communication-templates]]

Template handoff preparation now rechecks enquiry, staff, template and communication-preference versions under shared mutation locks; the user opens the external app explicitly. [[Sessions/2026-12-06-communication-templates]]

CASE-PARTNER-01 stages a private manager-maintained directory with scoped web/native discovery. New application selection copies an editable name/destination snapshot and does not couple historical applications to later directory edits. [[Sessions/2026-12-06-partner-directory]]

Partner directory name search uses a staged full-text index and retains active-only filtering for staff; target index/query compatibility remains unverified. [[Sessions/2026-12-06-partner-directory]]

CASE-CHECKLIST-01 stages private destination/service templates and application-specific category snapshots. Readiness derives from existing enquiry documents and scan/expiry states; existing general checklists remain available. [[Sessions/2026-12-06-reusable-checklists]]

CASE-DOC-FOLLOWUP-01 stages explicit internal case tasks from incomplete checklist categories, reusing deterministic follow-up IDs and the lead/staff lock boundary. No customer communication is triggered. [[Sessions/2026-12-06-document-followups]]

CRM-INACTIVITY-01 stages a separately gated policy and bounded intake-worker adapter that creates internal review tasks from recorded lead activity after an explicit coverage date. Source activity is rechecked under lead/policy/staff locks; uncoordinated writers and external interactions remain a release limitation. [[Sessions/2026-12-06-inactivity-review]]

The staged next-action service reads linked tasks and appointments and a private manager exception under enquiry and staff locks. It is currently unconnected to routes and mutations; source presence does not establish an enforced policy. [[Sessions/2026-12-06-next-action]]

The source-staged next-action review scans a bounded live page of enquiries and their linked records for management. It is not a consistent snapshot and does not activate enforcement. [[Sessions/2026-12-06-next-action]]

Experimental next-action checks on ordinary lead, task and appointment edits now run under enquiry and staff-access locks; target and other-writer coverage remain unverified. [[Sessions/2026-12-06-next-action]]

Next-action guidance stages global-manager repair of stale open follow-up assignments through a shared versioned and audited service; web and native use the same lead/staff locking boundary. Valid delegation is not overwritten. Target coordination and release remain unverified. [[Sessions/2026-12-06-next-action]]

REMIND-DIGEST-01 stages a default-off live personal overdue preview using scoped task reads and current assignment checks; it does not yet schedule or send email. [[Sessions/2026-12-07-overdue-digest]]

Daily overdue digest source stages deterministic recipient/day runs and a separate outbox reference. Delivery checks current consent and task scope; messages contain a generic workspace link. All provider and worker gates remain disabled. [[Sessions/2026-12-07-overdue-digest]]

Staff display timezone source adds a default-off account-scoped preference. The web shared date formatter is now supplied through a request-scoped React context; the native workspace carries the signed-in preference in its account-scoped context. Shared web and native instant displays, including offline agenda and application views, use it. Finance month labels and calendar/report grouping retain their explicit original semantics. Timestamps and scheduling semantics remain unchanged. [[Sessions/2026-12-07-staff-timezone]]

The authenticated native workspace response includes an optional, flag-gated account identifier and canonical timezone. Standard native refresh validates the identifier, writes the revised session into encrypted offline storage, and only then updates current display state. Missing/invalid/mismatched fields preserve the current preference. [[Sessions/2026-12-07-staff-timezone]]

Restricted team-only native sessions refresh their own timezone on foreground using the existing scoped settings API. Responses are ignored after background, session replacement or generation change; unauthorized responses sign out the active team session. [[Sessions/2026-12-07-staff-timezone]]

REPORT-LOST-REASONS-01 stages a gated aggregate of current Lost enquiries and their structured qualification reason. Scoped lead scans precede bounded profile reads; selected lead scope/stage and manager identity are rechecked. No free-text qualification details are returned. [[Sessions/2026-12-07-lost-reasons]]

Restricted team-only native lost-reason requests use an explicit team mode and separate capability gate. Each report rechecks the restricted manager and team; standard mobile endpoints remain unavailable to team-only sessions. [[Sessions/2026-12-07-lost-reasons]]

CRM-INTAKE-FILTER-01 stages an exact intake query against authoritative education profiles, then applies existing enquiry scope and filters before paging. A shared staff-access lock serializes cooperating profile and access changes during the bounded scan; selected lead access and versions are rechecked. The index and gates are source-only. [[Sessions/2026-12-07-intake-filter]]

Combined intake/tag filtering intersects scoped profile matches with the ready deterministic tag membership index while holding the shared staff-access lock; index epoch is rechecked before returning. [[Sessions/2026-12-07-intake-filter]]

CRM-SAVED-VIEWS-02 stages account-private structured filter snapshots in the existing lead_views collection. Legacy stage/priority IDs are unchanged; expanded views use a separate deterministic identity and are omitted from old mobile API responses so old clients cannot apply an incomplete view. [[Sessions/2026-12-07-expanded-saved-views]]


## EspoCRM migration — 2026-12-07

Espo migration is staged as a local, bounded, read-only CSV review and in-memory planning workflow; it does not write to Appwrite. [[Sessions/2026-12-07-espo-migration]]

A staged read-only target comparison reports aggregate indexed contact and owner conflicts before a future import; it is not a transactional snapshot.

A create-only Espo import engine is staged for synthetic targets only; durable intent, authorized target adapter and reconciliation are pending.

Username sign-in source maps validated usernames to non-deliverable internal identities only when CRM_USERNAME_LOGIN_ENABLED is enabled; web and mobile share the server authentication path.

Original Espo fields are staged for scoped web and mobile lead detail. The synthetic import engine accepts verified same-batch contact matches and requires a journal interface.

Staged migration commands include default-read-only import preflight, opt-in create-only writes under a source-scoped target lock, local intent logging, and read-only aggregate reconciliation. Existing intake does not share the importer lock.

Read-only journal inspection validates source and mapping fingerprints and reports an uncertain target result without releasing locks.

Migration preflight uses at most six concurrent read workers; individual create operations remain sequential and journaled.

Staged migration writes acquire existing per-lead and shared staff-access target locks in CRM order, in addition to the source import lock. Public intake does not share these locks.

Migration lock acquisition retries only definitive HTTP 409 conflicts with a bounded delay; ambiguous failures retain conservative recovery behavior.

Read-only source-export comparison detects added, removed and changed source IDs by hashing complete rows; it does not apply deltas.

The staged importer emits aggregate review and confirmed-write progress; it does not expose lead data.

A private import journal binds a run owner and per-record begin before target locks; inspection reports lock ownership and pending phase without exposing identities.

Staged import preflight runs owner and indexed contact reads concurrently per candidate after identity lookup; at most six lead workers run. Writes remain sequential and locked.

Staged import preflight scans the target once into a bounded in-memory contact index, including normalized legacy values, and caches staff reads. Every write still rechecks live target state under CRM locks.

Native article recovery can hand reviewed metadata into the existing details editor after fresh article and recovery version checks; publishing remains a separate action.

Native article metadata edits can write versioned private recovery drafts through a separately gated endpoint; the saved body and image fields are preserved.

Native visual text recovery uses the private, actor-bound article recovery record. The server applies validated block changes to the current article version and compares the previously recovered body before advancing its revision; protected markup is retained. Recovery review opens the saved HTML in the existing source editor. Structural-operation forms are outside this staged capability.

Reviewed visual recovery can restore its saved block changes directly when the server confirms their output matches the recovered HTML and the current article version. Previous HTML-only drafts remain supported.

Native visual recovery also carries a bounded unfinished structure form alongside the rendered recovery body. The editor validates its type and referenced blocks before restoring; saving the draft never applies the operation. Legacy array-only recovery is still readable.

The opt-in detailed lead CSV export reuses the scoped reporting scan and exports the lead's saved details JSON alongside basic fields. It is a bounded live scan, not a full relational backup or transactional snapshot. Mobile delivery uses an explicit OS share handoff.

Detailed lead exports expand valid preserved Espo header/row pairs into a bounded union of spreadsheet columns, retaining the original details JSON. Unexpandable source records are identified rather than silently presented as complete columns.

A default-off mobile capability can issue account-bound follow-up creation forms for eligible saved enquiries. Pending creations are stored separately from the offline workspace and synchronized explicitly through the existing version-checked, idempotent audited task service; no task is promised before server confirmation.

Communication permission review uses a bounded ID-cursor scan of scoped leads and their private preference records under the shared staff access lock. It returns only name, stage and recorded state after version/access rechecks; missing preferences remain unknown and no marketing consent is inferred.

Manual document requests use actor/lead/submission-derived activity IDs under existing enquiry and staff locks. The paged history scans lead activity and rechecks access; recording is distinct from outbound messaging or delivery.

Document replacement links are stored in a private per-enquiry version-chain record; document views derive superseded state and checklist readiness from the chain. Web and native mutations share authorization, lead locks and audit handling. Source is gated and target provisioning remains pending.

Default-off Appwrite featured ordering scans published article metadata in bounded pages, then loads the selected records; the ordinary chronological listing and Ghost path remain available. Immigration listing now exposes pagination.

Counselor availability uses a private staff schedule with explicit weekly local-time windows and IANA timezone, a scoped audited service and default-off web/mobile settings. Booking integration is unfinished.

Booking views now load the current assigned counselor’s availability under enquiry and staff locks, exposing only a scoped weekly schedule and explicit missing/invalid states. It is informational; appointment conflict checking remains separate.

Optional default-off counselor availability enforcement checks the current owner schedule inside the staff/calendar lock before new appointments and reschedules; existing completed retries and non-time edits are not revalidated.

Optional overnight weekly windows wrap to the following local day, including midnight and week boundaries; older clients cannot overwrite existing overnight schedules without capability acknowledgement.

Counselor days off use a separate private staff field and gated web/native settings. Stored inclusive local-date ranges participate in optional booking enforcement even if leave editing is later disabled.

Optional global-manager availability overrides require an explicit reason, are recorded in appointment audit details, and run under the same staff/calendar locks; they never bypass overlapping appointments or invalid schedules.

Espo reconciliation can optionally write an owner-only report outside the repository with source record ordinals, generated IDs and changed-field names, plus a bounded read-only target source-claim inventory.

Offline lead stage/priority changes use short-lived account-bound saved forms, an encrypted native queue and explicit foreground sync. The shared lead mutation rechecks actor, ownership and version, retains online policy checks and uses a stable audit/lead marker for idempotent confirmation.

The staged communication-permission enquiry filter joins scoped lead pages with current private preference records, supports tag/intake intersections and rechecks selection status for bulk updates. It is default-off; the bounded scan releases the shared staff-access lock between batches and rechecks selected records before returning. [[Sessions/2026-12-08-permission-filter]]

The staged mobile bulk enquiry endpoint delegates each versioned item to the shared CRM lead mutation service and checks current manager access between items; uncertain outcomes stop the batch. [[Sessions/2026-12-08-mobile-bulk-leads]]

Optional routing specialties constrain the shared manual/automatic round-robin selection by service, destination, enquiry team reference, active team branch and recorded communication language, while preserving existing availability and capacity checks. Missing restricted values leave candidates ineligible; no match leaves the enquiry unassigned. [[Sessions/2026-12-08-routing-specialties]]

Public intake can include an optional preferred language in allowlisted original enquiry details. If no communication-preference record exists, initial routing and preference display use it; a saved preference record takes precedence. [[Sessions/2026-12-08-intake-language]]

The staged Espo apply CLI compares a separate current export to the reviewed export before target access or journal creation. It does not prove the export is fresh or freeze the source. [[Sessions/2026-12-08-espo-source-guard]]

Future Espo import runs can opt into a private cooperative-pause marker checked between records; successful pausing finishes the journal item and releases owned locks. The already-running process predates this mechanism. [[Sessions/2026-12-08-espo-source-guard]]

Communication-filter saved views use a separate hashed staff namespace within private `lead_views`, allowing older clients to see only views they can apply. This is source-only until target query and mixed-version acceptance. [[Sessions/2026-12-08-permission-filter]]

An opt-in mobile workspace can provide a single account-bound manual enquiry form identifier for encrypted offline draft preparation; writes remain explicit and online. [[Sessions/2026-12-09-offline-manual-enquiry]]

Optional round-robin availability routing reads counselor working hours and leave under the existing staff-access lock; unassignable intake stays queued. [[Sessions/2026-12-09-routing-availability]]

An optional consultation summary uses a bounded live scan, current staff checks and team lead checks; it does not create a database snapshot. [[Sessions/2026-12-09-consultation-summary]]

Optional personal consultation history joins credited consultations to currently assigned enquiries and rechecks ownership before return. [[Sessions/2026-12-09-personal-consultations]]

Optional offline manual enquiry queue uses account-bound encrypted device storage and a dedicated idempotent server endpoint; no background upload. [[Sessions/2026-12-09-offline-manual-queue]]

CSV mapping review is an authenticated, bounded, in-memory server operation with a temporary mobile picker copy; it does not execute an import. [[Sessions/2026-12-09-csv-review]]

The gated CSV review can run the existing importer target assessment in read-only mode. It returns aggregate ready, existing and conflict counts; the live scan is advisory and is rechecked by the eventual importer.

The separately gated CSV staging endpoint reruns target preflight and saves the validated CSV and mapping in an owner-only external directory with a hash-checked manifest. It does not execute imports.

A disabled operator-only CSV job worker uses the existing importer and per-record journal, rechecks administrator access, and writes private aggregate progress. Web/native can retrieve last recorded progress; it is not proof a worker is alive.

A gated administrator request binds explicit reviewed-export acceptance to the staged hashes. A separate operator-scheduled worker processes requested jobs once, using exclusive local and target locks; web/native show last recorded progress.

Gated CSV reconciliation compares staged candidates to target records and returns aggregate counts only; it is a live scan. Explicit deletion is restricted to never-requested jobs and serialized with request publication.

Gated CSV recovery inspection reuses the existing journal verifier and target lock reads. Web/native show aggregate pending-state evidence and local lock presence; no lock is released and liveness cannot be inferred.

Operator recovery evidence combines the existing journal inspection and live target reconciliation into an aggregate private report; it cannot establish process or network quiescence and never releases locks.

The gated completed-job retention operation rechecks the journal and live target, serializes against the local worker and job operations, removes only staged CSV/mapping, and retains journal, progress and hash-bound evidence. Interrupted removal remains locked for review.

Interrupted CSV source retirement uses owned local lock tokens and hash-bound intent evidence. A separately gated supervised recovery checks remaining inputs and the completed journal before continuing; explicit operator quiescence confirmation is required.

A gated operator-only confirmed-write recovery command reuses journal/target inspection, releases only the recorded run’s exact target locks and writes a private durable audit. It requires separately verified quiescence and exclusive maintenance; target lock deletion is not conditional.

Supervised import recovery also supports acknowledged pending begin/intent phases when the target record is either absent or exactly matching. Web/native inspection describes the evidence but does not release locks.

The gated current-stage age report reads a bounded page of current enquiries and up to 51 recent activity records per enquiry. It reports only completed recorded stage transitions, rechecks lead and staff/team scope and leaves unsupported or ambiguous history unknown.

Gated current-conversion cohort reporting uses the bounded scoped lead scan, groups UTC creation month and current source, and provides audited aggregate CSV on web/native. Counts use current stages and are not historical transitions.

The gated application-cohort report scans bounded current enquiries and linked cases, counting each enquiry once per measure. Team access rechecks each included lead and case after scanning; the live scan is not transactional.

Gated document readiness pages use applied case checklist snapshots and bounded lead-document inventories, rechecking case/lead scope, document versions and inventory before returning. Web/native offer audited current-page CSV; this is not an overall completion guarantee.

Public enquiry forms may include explicitly opted-in campaign labels from their current URL; the intake endpoint validates and stores them in the existing enquiry details, which are exposed only through scoped lead details. No cross-page campaign tracking is introduced. See [[Sessions/2026-12-09-intake-attribution]].

The scoped cohort report aggregates opted-in campaign names from lead details within its existing bounded live scan and audited export; unspecified or invalid attribution is grouped separately. [[Sessions/2026-12-09-intake-attribution]]

Application cohort scans also aggregate current linked case stages by type; cases are counted separately from enquiries, and no historical decisions are inferred. [[Sessions/2026-12-09-case-stage-cohorts]]

Enquiry timelines may project validated assignment, stage and priority differences from completed lead-change audit records. Mobile resolves staff labels server-side, using a generic label when the existing directory cannot resolve an identity. [[Sessions/2026-12-09-lead-timeline-changes]]

The native pipeline browses one selected stage per paged, scoped lead API request and opens the existing enquiry workspace; it does not cache pipeline pages or change stages directly. [[Sessions/2026-12-09-mobile-pipeline]]

When offline, native pipeline reads only the existing account-bound encrypted workspace and offers eligible existing offline queues; it does not fetch or claim complete counts. [[Sessions/2026-12-09-mobile-pipeline]]

Enquiry activity history can be paged under the current lead/staff access locks with a separate default-off flag; each request rechecks access and returns no-store scoped data. [[Sessions/2026-12-09-activity-history]]

The optional lost-reason export recalculates the scoped aggregate, refuses incomplete or changed scans and checks current access around its audit; it does not export free-text notes. [[Sessions/2026-12-09-lost-reason-export]]

CSV review clients discard job-specific evidence after a job switch or uncertain action and require a new status check before presenting request controls again. Server-side job and recovery gates remain authoritative. [[Sessions/2026-12-09-csv-job-safety]]

Recoverable CSV staging uses a client-known UUID and creator-bound immutable private files. Identical retries resolve to the same job; incomplete directories fail closed. Status reads are creator-scoped. [[Sessions/2026-12-09-csv-stage-recovery]]

CSV staging clients persist only opaque job references before sending: account-scoped browser storage on web and account-bound SecureStore on native. Staging is refused when reference persistence fails; server job ownership remains authoritative. [[Sessions/2026-12-09-csv-stage-recovery]]

CSV recoverable staging publishes a private intent before creating the job directory; gated creator-only discovery returns opaque references and treats retained intents as uncertain. This does not establish process quiescence. [[Sessions/2026-12-09-csv-stage-recovery]]

Deletion of an unrequested CSV job writes a private ID reservation before removing staged files and records completion afterwards. Mixed-version writers and interrupted filesystem operations require operator review. [[Sessions/2026-12-09-csv-stage-recovery]]

Private CSV staging deletion recovery uses creator-bound reservation evidence, bounded private-directory inspection and explicit supervised recovery; it does not establish process quiescence. [[Sessions/2026-12-09-csv-deletion-recovery]]

Ghost featured reconciliation remains a manual per-article action through the existing authorized and versioned editorial service; the comparison report is private and read-only. [[Sessions/2026-12-08-ghost-featured]]

Native filtered Finance exports use the owner-scoped bounded server report and audited CSV response; filters are applied to a live re-read rather than a stored snapshot. [[Sessions/2026-12-10-finance-filtered-export]]

- Mobile Finance uses an owner-only read-only status comparison for uncertain device drafts; it compares the original submission identity and values and rechecks access. It does not release locks or prove delayed writes have drained.

An optional mobile Finance aggregate snapshot uses device-only secure storage, bound to the owner and origin, with expiry capped by one hour and session lifetime. No detailed transactions or write capability are included.

The owner may separately save an annual Finance aggregate of twelve validated monthly amounts in device-only secure storage, expiring within one hour or session expiry; it contains no transaction details and offers no write capability.

Optional offline Finance aggregate snapshots may include only validated category names and total amounts in addition to month/year totals; individual expense records remain excluded.

Personal consultation destination summaries reuse counselor-scoped pages and recheck ownership under the staff access lock. They are bounded live aggregates, not historical attribution snapshots.

Personal consultation destination summaries use a bounded 5,000-candidate batch scan, with initial and final current-owner checks. Large scans hold the staff lock for final rechecks; target performance remains unverified.

Appwrite article sanitization supports canonical sandboxed YouTube-nocookie and Vimeo video frames. Ghost public delivery retains legacy iframe stripping. Mobile reader emits an HTTPS link and visual editing preserves video as a protected block.

Native video structure operations are versioned, independently capability-gated and server-validated. Recognized canonical videos remain protected for older clients; newer clients can edit or remove them explicitly.

Personal consultation summary export audits the request, repeats the scoped live scan and refuses incomplete or changed results. This reduces stale results but does not make the report an atomic snapshot.

The native mobile workspace can explicitly store up to five minimized read-only enquiry snapshots in device secure storage after a fresh scoped access check. It is account/origin bound and display-limited; this is separate from queued offline edits. [[Sessions/2026-12-10-offline-enquiry-snapshot]]

Native Finance can explicitly prepare one blank, owner-bound form online for later offline device-draft creation. Consumption precedes blank-draft persistence; actual recording still uses the existing online owner check and stable-ID submission. [[Sessions/2026-12-10-mobile-finance-offline-preparation]]

Native Finance maintains up to five encrypted expense drafts in an owner-bound two-bank store. Each draft retains its own idempotency key and unconfirmed outcome state. [[Sessions/2026-12-10-mobile-finance-draft-queue]]

## Document expiry review (staged)

The default-off online review scans expired and near-expiry document metadata, rechecks current staff and enquiry scope under existing locks, and excludes replaced versions using the private document-version chain. Global management and currently assigned counselors are supported; restricted team-manager access remains unfinished. The native screen uses the same API and opens the existing enquiry workspace. This is a bounded live review and does not send notifications or customer messages. [[Sessions/2026-12-10-document-expiry-review]]

Expiry review team continuation: separately gated restricted managers query only their active team's enquiries and revalidate team membership per item. Web links to the existing team-scoped document workspace. The native team queue is read-only; team review actions remain planned. [[Sessions/2026-12-10-document-expiry-review]]

Expiry team metadata continuation: native team staff can stage status and expiry updates behind an additional default-off gate. The existing document review mutation revalidates current team and enquiry under locks and verifies the expected expiry, version and current replacement chain. This does not inspect file contents. [[Sessions/2026-12-10-document-expiry-review]]

Native restricted-team expiry review can preview scanned supported documents through a separately gated private download. The server rechecks team scope and current version under locks; native rechecks the current review page before opening an isolated temporary copy. [[Sessions/2026-12-10-document-expiry-review]]

The mobile duplicate-review API can project the existing web source/retained field comparison only behind a separate default-off gate, after current global-management and enquiry-version checks. It is online and no-store. [[Sessions/2026-12-11-duplicate-field-comparison]]

The mobile duplicate comparison can hand a selected contact suggestion to the existing shared-profile editor after revalidating the compared records; the profile service still enforces current scope and version on the actual save. [[Sessions/2026-12-11-duplicate-field-comparison]]

Web and native duplicate review prepare contact corrections without changing enquiries. Web passes only IDs, versions and choices to a private loader that re-fetches authorized values; native re-fetches comparison and shared-profile state before showing the draft. [[Sessions/2026-12-11-duplicate-field-comparison]]

Supported enquiry owner writers can record an optional assignment timestamp under the same guarded mutation; existing unknown dates are not fabricated. The shared API and web detail expose it only when the capability is enabled. [[Sessions/2026-12-11-assignment-timestamp]]

Handoff inspection is a default-off, read-only manager route over the existing pending lead-update activity and bounded linked-record scans. It does not acquire, release or bypass handoff locks; observations are not an atomic snapshot. [[Sessions/2026-12-11-handoff-reconciliation]]

The staged handoff operator repair performs only explicitly reviewed version-pinned task/application changes after external writer-drain and exclusive-maintenance attestations. It journals privately and never releases locks or changes appointments. [[Sessions/2026-12-11-handoff-reconciliation]]

The staged handoff repair journals to a private file and creates deterministic pending/confirmed CRM activities. The activity actor is a system label, not verified human attribution. [[Sessions/2026-12-11-handoff-reconciliation]]

Pending handoff-repair audit resolution is staged as an audit-only operator CLI operation with exact state checks and explicit unverified human attribution. It never releases locks or edits linked records. [[Sessions/2026-12-11-handoff-reconciliation]]

Staged handoff appointment repair checks exact recorded slots and a bounded destination calendar under externally verified exclusive maintenance; the separate flag defaults off. [[Sessions/2026-12-11-handoff-reconciliation]]

Interrupted handoff resolution activities have a separately gated audit-only operator resumption path. Exact evidence and external quiescence are required; it never modifies linked records or locks. [[Sessions/2026-12-11-handoff-reconciliation]]

Original handoff audit review closure is staged behind a separate flag and two bounded linked-state scans. A reviewed prior state is explicitly incomplete; the tool never releases locks. [[Sessions/2026-12-11-handoff-reconciliation]]

Offline appointment drafting is under development: private native draft storage and an optional locked server-side enquiry-version precondition are staged, but no review or submission workflow is connected. [[Sessions/2026-12-12-offline-appointment-drafts]]

Native manager template administration uses the existing shared, versioned and audited communication-template service through a separately gated mobile endpoint. It is source-staged; release acceptance remains pending. [[Sessions/2026-12-12-mobile-template-settings]]

Native manager partner administration uses the existing private directory service through a separately gated mobile endpoint; application records keep independent text snapshots. [[Sessions/2026-12-12-mobile-partner-settings]]

Native manager checklist administration uses the existing private, audited template service through a separately gated mobile endpoint; existing applications retain independent checklist snapshots. [[Sessions/2026-12-12-mobile-checklist-settings]]

Native appointment notes use a separately gated scoped detail endpoint and versioned audited service under existing lead, staff and calendar locks. Note text is excluded from audit metadata and list projections. [[Sessions/2026-12-12-native-appointment-notes]]

Appointment service classification uses a separate optional appointment field and scoped versioned audit flow; blank denotes unclassified. This is source-staged and gated, pending schema and target acceptance. [[Sessions/2026-12-12-appointment-service]]

A source-only, default-off owner-only customer payment reference service is separate from office expenses; no routes or deployed collection exist yet. [[Sessions/2026-12-12-payment-references]]

Payment reconciliation is source-staged as a separately gated supervised operator command. It verifies an already-visible payment and its private history against a specific audit, journals its work outside the repository, and changes history/audit records only. It does not release locks or resolve absent payments; target and interrupted-operation recovery remain unverified. [[Sessions/2026-12-12-payment-references]]

A separately gated source-stage payment reconciliation recovery mode resumes only an existing deterministic repair activity whose operator declaration and payment/history/audit evidence match. It never changes payments or locks. Synthetic lost-acknowledgement tests pass; disposable-target acceptance is pending. [[Sessions/2026-12-12-payment-references]]

Office Finance has source-stage opt-in PKR handling. Monthly and annual reports reject incompatible expense or budget currencies instead of mixing values. PKR mode blocks older mobile finance clients; a currency-aware native client is source-staged but not released. GBP remains the default. See `deploy/FINANCE-PKR.md`.


14 December · Payment owner review: a gated authenticated acknowledgement records a matching completed repair and never clears a device marker, releases a lock, or establishes writer drain. Non-owner activity projections hide payment reference, status and reconciliation event names.


14 December · A gated payment review may compare an owner-supplied fingerprint to current evidence and records a separate private activity; it cannot authenticate a device or establish quiescence.

Mobile saved-agenda location is staged behind a default-off server flag and a client request capability. The existing scoped appointment snapshot may include the meeting location for newer requesting clients; it is retained only in the existing encrypted account-bound snapshot and shown in the read-only saved agenda. This does not add public delivery or change scheduling. [[Sessions/2026-12-15-offline-agenda-location]]

Native Finance can explicitly save a minimal, bounded, owner-bound expense preview in device secure storage. Access expires within one hour; expiry does not itself delete bytes. Existing summary cleanup also attempts removal. This is read-only, source-staged and separate from server records. [[Sessions/2026-12-15-offline-finance-expenses]]

## 15 December 2026 · Mobile dashboard review

The [interactive review](Design/Mobile-dashboard-preview.html) is a self-contained design document with fictional state, local artwork and no API calls. It stays outside both applications. The proposed native structure in [[Design/Mobile Dashboard Execution]] uses the existing Expo shell and navigation guard. Show the brand once at cold launch, then resolve access. Later waits belong to the selected route. Discard late reads after a tab or identity change and keep mutation recovery separate. Native integration remains pending.

The CRM vault owns one execution guide and one top-level session. The native vault links to them across the sibling checkout. Historical checkpoints are evidence only. [[History/Checkpoint reference]] indexes earlier risks and external observations. The active wall generator reads `session-state.json` without loading that archive.

### Native dashboard implementation · 15 December

`src/app/_layout.tsx` in the mobile project wraps the existing router and workspace in the appearance provider. The cold opening overlaps session restoration. The shared tab bar observes route changes. Today orders eligible tasks, appointments and deadlines by actual time, preserving staff display dates and limited coverage. Enquiry actions use the existing versioned API and retain their origin. Owner Finance checks the requested reporting period and keeps original currencies and held drafts distinct.

Today and Tasks subscribe to a status index read from the same account-bound device queue. A current prepared form can be spent once. Pending updates for a task block a second submission even with a new form. Reconnection and explicit sync are separate. A successful confirmation removes the task from open lists. The user can review an uncertain response using the same identity. See [[Sessions/2026-12-15-mobile-implementation]].

## Consultation receipts and checklist requests · 15 December 2026

The shared consultation service derives a single record identity from recorder, enquiry and original random submission. Browser and mobile status checks look up that identity without writing. Active staff, team membership and enquiry visibility are checked around the lookup. The historical counsellor remains independent of current assignment.

The CRM and email worker share `scripts/document-email.mjs`. Web and mobile submit a category and current versions. The server constructs an expiring approval for the fixed message, recipient, actor, permissions and document state. A queue request requires explicit confirmation. A single private outbox creation records the approval and actor, linking to the previous request for that case and category. Repeating an approval reads the same entry. The worker claims the row under the enquiry lock and rechecks eligibility under enquiry and staff locks before sending. Provider acceptance and signed delivery events remain separate. See [[07 Data and Permissions]] and [[06 Deployment]].

## Daily work across clients · 16 December 2026

The web calendar and reminder inbox rebuild safe return links from a small set of query parameters. The mobile shell owns the selected week, inbox page and history scope. Both use office day boundaries, staff display times and explicit page coverage. Escalation settings share a paged directory with first-response settings. CRM writes still verify actor, recipient and expected values. See [[Changes/2026-12-16]].

## Management reports and message review · 16 December 2026

Deadline links use one validated ISO reference across the summary, owner, due window, pagination and lead return. Queries still recheck access and current tasks. Each mobile share is tied to its visible report. Structured messages use one-pass substitution from the current scoped enquiry. The manager sees examples, while the communication screen receives resolved text or an explanation. Handoff rechecks both record and preference versions under the existing locks. See [[07 Data and Permissions]].

## Native editorial handoff and local preview · 16 December

Web and mobile share the publication policy, content lock, version and revision history. A non-writing preview runs against the saved article. Editorial review accepts only a version and rechecks the draft and current access. The library presents the actual publication state. Owner expense date defaults in all report entry points use the office calendar. Saved dates, currency and draft identity are preserved.

The [paired harness](../docs/PAIRED-PREVIEW.md) starts the built web handler against an isolated in-memory test store. A disposable Expo copy uses a role selector, isolated storage keys, its own Metro cache and loopback transport on the designated emulator. Refresh re-reads the same service from either client. No preview endpoint is registered in the production router. [[07 Data and Permissions]] · [[06 Deployment]].

## Staff identity on workspace reads · 17 December

The CRM returns `viewer.staffId` and `viewer.role` on successful mobile workspace reads. For a full workspace, the loader records the authenticated staff identity, assembles records and optional offline forms, then resolves the staff member again before returning the result. If the ID or role differs, it discards the result and returns HTTP 403. The content-only path uses the initial check and returns the viewer with empty lead and task lists. It skips the slow queries. Restricted managers continue to use team routes.

The existing identity endpoint lets a compatible client compare its active account with an older workspace response that lacks viewer metadata. See [[07 Data and Permissions]] for limits and [[Changes/2026-12-17]] for evidence.

## D7 recovery · 17 December

The native client covers the old view while resolving access. It checks the viewer or requests identity from older servers. Rejected or changed access triggers saved-view removal. A non-sensitive marker allows cleanup to resume before a different user can sign in. Queued submissions and drafts have separate ownership checks. The paired browser test service can delay or deny access and withhold a successful mobile reply without changing the shared web store. See [[Changes/2026-12-17#Android recovery and shared CRM]].
