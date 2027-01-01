# Product delivery review · 1 January 2027

**1 January 2027 · [[Sessions/2026-12-30-espo-catchup|Espo handover]]** remains open. Hermes passed isolated build and synthetic reader checks. Fresh VPS remeasurement, production decision, authenticated acceptance and supervised reconciliation are outstanding. The optional owner and admin report passed local web and Android checks. It needs a later API release and a private aggregate. No new production or Staff release is inferred from these checks.

29 December · [[Sessions/2026-12-29-consultation-return]] adds local comparison and return evidence for W052–W054 and M019–M020. The signed device and deployment checks remain open.

29 December · [[Changes/2026-12-29]] adds verified local application and linked task flows to the prior coverage. Staff source is `41110f03`. Check [[Session Wall]] for the specific next action. Existing product estimates remain historical. Local tests, a source push and an Android emulator exercise do not confirm the production release.

Use [[Session Wall]] for the single next work item. This is a scope review. Older session entries demonstrate specific checks, and an implemented module can still be unavailable in production.

## What the counts mean

**30 December, after Studio** · 17 distinct feature checkpoints were completed since the 22 December review, with 82 local acceptance checks passed. The new work includes first-tab reporting, PKR funds and advertising costs, staff and settings, article editing, email delivery review and related lead, case, calendar and reporting workflows. See [[Changes/2026-12-30]] for the latest cross-client evidence.

Count only the newest top-level record per feature ID across the structured session archive and active record. With the active Espo reconciliation, this gives 104 completed records and 27 records still marked in progress. Their checks show 331 passed, 25 pending and 5 blocked. Several earlier records were superseded outside the structured archive. A record count cannot establish total product completion. Keep operator release, adoption and production evidence separate. The exact deployed revision remains unknown.

- [[Feature Ledger#Earlier feature index]] has 31 feature families. 28 have some local implementation evidence. CMS-04, OPS-01 and EXT-01 were classified as planned at that checkpoint. Later work implements portions of these, including operations tooling and financial processes.
- The last structured archive through 8 December has 113 distinct active feature IDs after taking the latest `updatedAt` per ID across `Sessions/*.json`. Of these, 87 were marked completed and 26 in progress. Within these records 246 acceptance items had passed, 25 were pending and three blocked. The 87/113 ratio is a historical reference. It misses later work and counts features of different size equally.
- [[03 Implementation Status]], [[History/Feature evidence through 2026-12-15]], [[Changes/2026-12-21]] and the live ledger cover the later checkpoints. Never add historical checks, dashboard routes and delivery phases together. The [original plan](../docs/CRM-CMS-APPWRITE-IMPLEMENTATION-PLAN.md) lists eight phases numbered 0–7.
- [[Design/Mobile Dashboard Execution]] indexes 35 route files. D1–D6 have source evidence. D7 has a signed baseline, local recovery tests and a new post-build workflow review. That does not establish physical acceptance. [[Web UI Redesign]] has 80 internal cards and 50 separate public-site cards. The latter require their own scope decision.

## Scope and evidence

| Product area | Implemented or checked locally | Remaining before claiming delivery |
|---|---|---|
| Foundation and staff | Shared site/CRM project, authentication, role and team scope, internal app delivery, signed Android baseline | Target revision, TLS and route verification, real role access and in-place upgrade |
| Enquiries | [[Sessions/2026-12-22-enquiry-review|Contact check and intake]], search, scopes, owners, routing, [[Sessions/2026-12-22-private-views|private views]], [filtered returns and reviewed updates](../docs/LEAD-WORKSPACE.md), duplicates, [direct lead sheets](../docs/LEAD-SHEET.md), CSV jobs, original fields, status filters | Confirm active intake sources, worker state, migration coverage and lossless access on the actual release |
| Espo cutover | [[Sessions/2026-12-30-espo-catchup]] covers 7,279 exported identities, 8,441 current and 35 earlier answers. [[Changes/2026-12-31]] records the matching reader and in-memory second pass. Only 4,611 previous identities were seen in Appwrite. Release, recovery, exclusivity and the last source comparison are open. |
| Follow-ups and communication | [[Sessions/2026-12-28-overdue-preview|Personal overdue preview]], [[Sessions/2026-12-28-reminder-inbox|Unread reminders]], [[Sessions/2026-12-28-follow-up-return|Filtered task return]], [[Sessions/2026-12-26-follow-up-totals|Task counts]], [[Sessions/2026-12-26-enquiry-reminders|Enquiry reminders]], [[Sessions/2026-12-22-selected-follow-ups|Selection and task identification]], linked history, note retry, creation and outcomes, reminder workers, delegation, recovery and escalation, Resend source | Confirm opt-ins, recipient domain, actual delivery, retry and signed event handling. Optional SMS and WhatsApp need provider decisions |
| Education cases | [[Sessions/2026-12-28-appointment-agenda|Appointment booking, return and refresh]], tracking, applications, checklists, appointment changes, team workflows and private files | Scanner, restore, scoped sharing, calendar delivery and interruption tests on the installed version |
| Management | Operational reports and exports, counsellor and destination attribution, team settings | Validate live attributes, flags, scoped totals, worker permissions and reconciliation |
| Owner Finance | [[Sessions/2026-12-30-ceo-dashboard|Dated CEO funds and first tab]], [[Sessions/2026-12-29-marketing-cpl|advertising splits and CPL]], optional receipts, PKR and currency-aware monthly and annual views | Confirm historical units, budget schema, recovery, old clients and target PKR flag before any change. Never reinterpret another currency |
| Blog studio | [[Sessions/2026-12-30-studio-review|Editorial queues, media, previews and version review]], scheduling and staged Appwrite content | Existing Ghost delivery remains active. Complete URL, media, draft, publication, fallback and rollback evidence before switching traffic |
| Mobile experience | Native screens, compact tools and pickers, scoped snapshots, offline queues and post-write return access | Signed physical pilot, interrupted saved-work continuity, accessibility, iOS and authorised OTA activation/rollback |
| Web experience | W0/W1 foundations, role layout, enquiry continuity and scoped team, finance, reporting and editorial flows. [[Feature Ledger]] lists local checks | Expand the remaining internal workflows under the guide, then run zoom, keyboard, return-path, error and target acceptance |
| Operations and future extensions | Nginx and PM2 deployment guides, operator checks and rollback tools | Current restore and monitoring evidence, staff training, real cutover and first-week observation. Client portal and additional integrations need separate requirements |

## Release sequence

Complete missing code in coherent batches. For release, pin a compatible revision, preserve local VPS notes and inventory the target read-only. Pilot the matching CRM and Staff with authorised test accounts. Reconcile the stopped import and subsequent arrivals separately. Enable only explicitly approved workers and provider deliveries. Keep public Ghost traffic unchanged until its acceptance decision. Record each rollout as an external observation with date and evidence.

Related notes include [[06 Deployment]], [[07 Data and Permissions]], [[08 Roadmap]], [[Changes/2026-12-09]] and [the Staff screen report](../../Proconsulting-App/docs/STAFF-WORKFLOW-REVIEW.md).
