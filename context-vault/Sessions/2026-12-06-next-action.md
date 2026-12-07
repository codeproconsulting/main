# CRM-NEXT-ACTION-01 — next action for active enquiries

The approved CRM plan section 7 calls for a next action on active leads, with an explicit exception reason where appropriate. Implement a connected web/native workflow without silently treating a stale date or inaccessible task as a valid next action.

## Starting point

Not implemented as a complete invariant. Inspect existing `nextFollowUp` fields, open task and appointment state, lead creation/intake, stage changes, assignment, closure/reopen, duplicate handling, workers, role scopes and native editing. Preserve public intake and legacy records; do not make previously stored enquiries inaccessible or create automatic customer communications.

## Source acceptance

- Staff can view the current actionable follow-up or appointment, and managers can record a reasoned exception where an active enquiry legitimately has no next action.
- Relevant active-stage transitions and edits enforce the current configured policy under shared scope/version locks, including last-action completion, cancellation, reassignment, closure and reopening; concurrent changes and stale versions cannot silently bypass it.
- Web/native workflows surface actionable errors and preserve drafts; the policy is default-off until legacy-data review and target acceptance. Public submissions and newly unassigned leads must remain safely capturable, with explicit exceptions or actionable queues rather than dropped data.

Target schema/index, existing-record remediation, worker interactions, production deployment and real device/browser acceptance remain separately deferred.

## Staged classifier and service

The source now classifies an active enquiry using valid open linked follow-ups, current bookings, future legacy follow-up dates or an unexpired reasoned exception. Closed and unassigned enquiries remain distinct; malformed linked records require review. A default-off scoped service reads at most 1,000 records per linked collection and fails closed when the scan limit is reached. Global managers can create, update or revoke a versioned exception under lead and staff locks with audit intent and retained locks on uncertain writes. The Appwrite collection definition is source-only.

Focused synthetic tests cover classification, current access, manager authorization, exception creation/revocation and stale versions. This is not the requested completed workflow: web/native clients, last-action and lead-mutation enforcement, worker/offline coverage and target acceptance are still missing. The new service is not wired into existing routes or activated.

Current-source `npm run session:verify` passed typecheck, repository tests and build after correcting the initial TypeScript import failure. These checks do not establish client, enforcement or target acceptance.

## Web and native guidance staged

The enquiry links to a dedicated web status and manager exception page; mobile has separately gated status and manager exception editing inside the native enquiry overview. Mobile preserves an in-memory draft and stops retry after an uncertain response; both clients clearly state that enforcement is not active. The mobile API reuses the scoped server service and rejects non-management exception changes. Synthetic web rendering, API scope/gate checks and native uncertain-save interaction pass. No schema, flags, server deployment or OTA were changed.

Still required: connected safe action replacement and enforcement across every mutation and retry path; more complete web/API concurrency and draft testing; actual target, browser and device checks. Do not mark the policy as enforced or enable it yet.

Native source checkpoint `3d5ec3e` is local only. Native typecheck, lint and 165 tests passed. CRM session verification was rerun after tightening the web exception version field; do not infer target or device acceptance from synthetic tests.

## Experimental mutation guards — 2026-12-07

A separate default-off `CRM_NEXT_ACTION_ENFORCE_ENABLED` gate stages prospective checks under the existing enquiry lock for lead updates, appointment edits, task completion/cancellation, offline follow-up writes and manager exception removal. Claims are checked before assigning an unassigned enquiry. Public intake remains unchanged. Exact offline retries that already saved are still acknowledged. A manager can replace an exception with a new action before revoking it.

Synthetic checks cover simultaneous task completions, closure and reopening, last booked appointment cancellation, exception removal, and offline idempotency. Current-source `npm run session:verify` passed typecheck, repository tests and build. This is incomplete: duplicate task/appointment and coordinated application moves, duplicate restoration, recurring completion, delegation and direct worker writers need review and tests. Recurring completion conservatively requires a separate next action rather than counting a pending successor. Delegated-assignee validity, target query/lock behavior and browser/device acceptance remain unverified. Do not activate any next-action flag yet.

## Additional action-removal paths — 2026-12-07

Experimental checks now cover duplicate task and appointment moves, coordinated application/task moves, duplicate follow-up date reconciliation, restoration and delegation. Recurring completion may count a validated future successor; uncertain successor activation retains existing reconciliation locks. Managers can reach the exception page from an archived duplicate before restoring it. Scoped guidance and enforcement check delegated assignees are currently active; this is a point-in-time check, not a guarantee that a person remains active later.

Synthetic tests cover the listed move/restore, recurrence, inactive delegate and date reconciliation paths; current-source CRM typecheck, repository tests and build passed. The earlier statement that all recurring completions require a separate action is superseded. Direct writers and workers, cross-process races, legacy remediation and browser/device/target acceptance still require audit. Flags remain default-off and unprovisioned.

## Intake and owner audit — 2026-12-07

The team administration service ordinarily prevents CRM-access removal while enquiries remain assigned, but legacy or external changes can still leave an inactive owner. Scoped guidance now marks that situation for review, while a manager may reassign to an active owner. This check is point-in-time; not every mutation currently shares the staff lock.

Policy rejection is a 400 validation response rather than a stale-version 409, so native online editors need not freeze a draft after a known rejection; the native offline queue retains rejected items for review. Synthetic authenticated web-task and mobile API checks verify the actionable message. Actual browser/device interactions remain unverified.

A verified release blocker remains: when enforcement is enabled, routing and claims cannot assign unassigned intake without an existing next action. Synthetic tests show the enquiry remains unassigned and pending, but work is deferred. Implement retry-safe coordinated assignment plus initial follow-up before activation; do not mistake preservation for a complete intake workflow. Target release notes are in `deploy/CRM-DEPLOYMENT.md`. Current-source CRM typecheck, tests and build passed.

## Coordinated initial follow-up — 2026-12-07

With experimental enforcement only, automatic routing, counselor claim and manager assignment now stage a deterministic initial follow-up when an unassigned active enquiry otherwise has no action. It uses the existing first-contact delay configuration and records the task in the assignment intent. When it replaces a pending first-contact task, the marker is set to skipped; an existing first-contact journal instead blocks assignment for review. Existing valid actions or exceptions do not create a second follow-up. Public intake remains unchanged.

This is a lock-and-reconcile workflow, not a database transaction. Uncertain task writes or a later failed assignment can retain locks; the deployment guide describes the operator boundary. Synthetic tests cover routing, claim, manual assignment, lost task acknowledgement, claim/routing concurrency, retained locks after partial claim and existing first-contact intent. CRM typecheck, tests and build passed. The earlier intake deferral finding is superseded for these tested source paths, but target recovery, additional failure boundaries, device/browser and release remain unverified; flags stay off.

## Assignment audit and recovery checks — 2026-12-07

A successful claim that creates an initial follow-up now completes its audit event. An unconfirmed final audit retains the held locks even after the lead and task saved. Synthetic production-lock tests cover that failure for claim and routing, and lost lead-update acknowledgements are either confirmed by the manual handoff path or retained for claim reconciliation. Concurrent task completion and exception removal preserve one valid action in the synthetic lock model.

Native synthetic interaction coverage confirms a policy validation leaves the exception draft editable while an unknown save remains frozen; native source checkpoint `74b1a3e` is local only. CRM typecheck/tests/build and native typecheck/lint/166 tests passed. Target delayed writes, multi-process lock behavior, legacy remediation and real browser/device acceptance remain open; enforcement remains off.

## Legacy next-action review — 2026-12-07

A default-off global-management live review scans ten enquiries per page and identifies missing actions, unassigned enquiries, invalid stages and records needing review. Web and native links open the enquiry so staff can assign, schedule or review an exception. The native screen clears loaded results on background. A 1,000-record linked-history limit flags the enquiry for review rather than blocking the whole page; detailed oversized-history resolution is still needed. Results can change between pages and do not establish rollout readiness.

Synthetic service paging, role checks, oversized-history, authenticated web/mobile API and native background interaction tests passed. CRM verifier passed typecheck, repository tests and build; native typecheck, lint and 167 tests passed. Native checkpoint `734c388` is local only. Target query/index/load, writer races, actual browser/device, legacy remediation and deployment acceptance remain open; flags remain off.

## Active-history scanning — 2026-12-07

Next-action discovery and enforcement now query only open follow-ups and booked appointments, so large completed histories alone do not prevent review. Synthetic tests cover 1,000 completed follow-ups and the separate 1,000-open-item limit. CRM typecheck, tests and build passed. The combined lead/status/ID cursor query has not been verified against target Appwrite or its indexes; 1,000 active items still require manual review and all feature flags remain off.

## Staff access locking — 2026-12-07

Under experimental enforcement, ordinary lead, follow-up and appointment edits now hold the staff-access lock while checking next-action state, and recheck current staff access. Existing team-manager and delegation paths retain their lock ordering. Synthetic revoked-staff tests and the CRM typecheck/tests/build pass. This covers these paths only; other writers, distributed locks, delayed requests and target acceptance still require audit. Enforcement remains disabled.

## Review access race — 2026-12-07

A synthetic mid-scan manager role change confirms the review does not return results after management access is lost. Lead assignment and appointment saves now reject assignees with pending access revocation; bulk/routing manager checks also reject pending revocations. CRM typecheck, tests and build passed. This synthetic access test does not establish target cross-process behavior or complete the remaining writer audit.

## Counselor manual enquiry — 2026-12-07

Experimental enforcement now records an initial follow-up date in the creation intent for counselor-owned manual enquiries, reusing it after a lost acknowledgement. Manager-created enquiries remain unassigned. The initial date is not itself a reminder task; if first-contact automation is enabled, its existing pending worker can create one. A delayed retry can return an overdue date. Synthetic retry and manager/counselor checks and CRM typecheck/tests/build passed. Durable task/reminder behavior and target acceptance remain open; flags stay disabled.

## Manual enquiry initial task — 2026-12-07

Under experimental enforcement, counselor manual entry now creates a deterministic open initial follow-up task with the recorded due date before creating the enquiry, under enquiry and staff locks. It marks the separate first-contact worker state skipped when that schema is enabled, avoiding a duplicate. Manager-created enquiries stay unassigned. Synthetic lost task acknowledgement and final audit failure retain locks for reconciliation; CRM typecheck/tests/build passed. This supersedes the prior date-only note. The writes are not transactional: a task may temporarily exist without its enquiry after partial failure, and an operator must reconcile retained locks. Target delayed-write, worker and device acceptance remain open; flags remain off.

## Manual intent retry integrity — 2026-12-07

Experimental manual-entry pending intents bind the original submitted values and owner to a digest; a changed retry is rejected, and a policy change while an intent is pending requires reconciliation. Synthetic tests also show the first-contact worker does not create a second task for the new manual enquiry. CRM typecheck/tests/build passed. Pending intents made before this source change may require reconciliation; delayed target writes and actual worker acceptance remain unverified.

## Manual audit retry — 2026-12-07

A retry after an uncertain manual-entry final audit now verifies the recorded initial task before finalizing the pending audit. A missing or mismatched task stays unresolved and retains locks rather than being silently marked complete. Synthetic missing-task/recovery coverage and CRM typecheck/tests/build passed. Actual delayed target writes and operator recovery remain unverified; enforcement remains off.

## Bounded positive evidence — 2026-12-07

A scan reaching the active-record bound can now accept a verified valid action or exception, allowing staff to proceed when positive evidence exists. When the bounded records provide no valid action, the service still fails closed and management review flags the enquiry; it does not infer absence from a partial scan. Synthetic 1,000-record positive and indeterminate checks plus CRM typecheck/tests/build pass. Target query/index and multi-process acceptance remain open; enforcement stays disabled.

## Oversized scan remediation — 2026-12-07

An inconclusive bounded scan now returns a needs-review status instead of making the enquiry detail unavailable. The web detail explains the scan limit, and a manager can record a reasoned exception; enforcement still fails closed without verified action or exception. Synthetic oversized-scan and manager-exception tests plus CRM typecheck/tests/build passed. Native currently shows the generic needs-review message, and real device/browser, target queries and release acceptance remain open. Flags stay off.

## Native incomplete-scan guidance — 2026-12-07

Web and native detail now report the configured enforcement gate, and native explains an incomplete active-work scan rather than implying that no action exists. Native synthetic interaction, typecheck, lint and 168 tests passed; native `e8dc122` is local only. CRM typecheck/tests/build and synthetic web rendering pass. The gate remains off; target queries, writer races, recovery and physical device/browser acceptance remain open.

## Source index definitions — 2026-12-07

The Appwrite schema now defines lead/status indexes for task and appointment next-action scans. Synthetic schema assertion and CRM typecheck/tests/build passed. These indexes are not provisioned; target query, ID cursor compatibility and load remain unverified. Flags stay off and no infrastructure changed.

## Uncertain ordinary writes — 2026-12-07

Under experimental enforcement, ordinary lead, task and appointment writes now retain held locks when their mutation or final audit outcome is unconfirmed. Some definite failures may conservatively retain locks. Synthetic production-mode tests cover uncertain lead/task/appointment writes, and CRM typecheck/tests/build passed. This does not prove actual delayed target requests or complete the other-writer audit; flags remain off.

## Definite versus uncertain lead writes — 2026-12-07

Under staged enforcement, a definite rejected ordinary non-handoff lead write releases its locks; an uncertain write or failed final audit after saving retains them. Handoffs/closures still conservatively retain locks because linked writes may already have occurred. Synthetic production-lock tests and CRM typecheck/tests/build passed. Target delayed-write recovery and other-writer audit remain open; flags remain off.

## Enquiry follow-up remediation — 2026-12-07

When next-action guidance is enabled, eligible staff can open the existing enquiry-scoped, paginated follow-up list even if task delegation is disabled. Existing enquiry authorization remains in force, and delegation controls stay off unless their own flag is enabled. Synthetic authenticated web access/foreign-enquiry denial and CRM typecheck/tests/build passed. Restricted team managers remain excluded by the existing task-review service; appointment-specific remediation, target queries and actual browser/device acceptance remain open. Flags stay disabled.

## Enquiry appointment review — 2026-12-07

The web enquiry now links to a paginated booked-appointment review when next-action guidance is enabled. The service rechecks staff and enquiry scope under enquiry/staff locks, hides stale-assignment details and flags them for administrator reconciliation. The existing native enquiry appointment list remains separate. Synthetic 26-booking pagination, stale-assignment, access and authenticated web loader checks plus CRM typecheck/tests/build passed. Restricted team-manager support, actionable reconciliation for hidden bookings, target cursor/index and browser/device acceptance remain open. Flags stay off.

## Team appointment review — 2026-12-07

Team-restricted managers can now open the enquiry-scoped booked-appointment page for their current active team. The service rechecks role, team and enquiry under locks and returns no private appointment notes. Synthetic team isolation, changed team, inactive team, stale assignment and privacy checks pass; CRM typecheck/tests/build passed. Team follow-up remediation, stale-assignment repair, target query/index and real browser/device acceptance remain open. Flags stay disabled.

## Team enquiry follow-ups — 2026-12-07

Team-restricted managers now have a web enquiry-scoped, paginated open-follow-up review with complete/cancel actions. It rechecks active team and enquiry scope, returns no private outcome fields, hides mismatched assignments, and binds actions to the selected enquiry. Synthetic pagination, team isolation, private-field and cross-enquiry checks plus CRM typecheck/tests/build passed. Dedicated web action, reschedule/snooze parity, target cursor and real browser/device acceptance remain open; flags stay disabled.

## Team follow-up action parity — 2026-12-07

The restricted-team enquiry follow-up page now uses the existing form for complete, cancel, reschedule and snooze. Authenticated synthetic web loader/action tests cover rescheduling, stale versions, cross-enquiry denial and origin checks; CRM typecheck/tests/build passed. Target query/race and real browser/device acceptance remain open, as does stale appointment-assignment reconciliation. Flags remain disabled.

## Stale appointment assignment repair — 2026-12-07

Global managers can now view minimal stale booked-appointment details and explicitly assign a booking to the enquiry's current active counselor with a reason. The staged service checks enquiry/appointment versions and calendar conflicts under enquiry, staff and calendar locks; unknown write or audit outcomes retain locks for administrator reconciliation. Restricted managers and counselors do not receive stale details. Synthetic service authorization, versions and conflict checks plus CRM typecheck/tests/build passed. Dedicated web action, native support, target lock/query and real browser/device acceptance remain open. Flags stay disabled.

## Native appointment repair — 2026-12-07

Global managers can now review and repair stale booked-appointment assignments in native source through the same scoped, versioned and calendar-checked service as web. The mobile flow preserves a reason and blocks blind retries after uncertainty. Synthetic mobile API version checks, web stale-version action, native uncertain-draft interaction and production-mode lock retention pass. CRM typecheck/tests/build and native typecheck/lint/169 tests passed. Native checkpoint `fe668ac` is local only. Actual device/background and target/cross-process recovery remain open; flags stay disabled.

Native `e9c678a` keeps appointment repair mounted across backgrounding, preserves the draft, requires refreshed guidance access and freezes uncertain background results. Synthetic component and manager/counselor revocation checks pass; CRM typecheck/tests/build and native typecheck/lint/171 tests pass. Target, browser/device and deployment acceptance remain deferred.

Next-action owner validation now treats a team-restricted manager as needing review, consistent with scoped assignment and appointment-repair restrictions. Synthetic legacy review and enforced reassignment rejection pass, as do CRM typecheck/tests/build. Inspection of offline follow-up, recurrence and duplicate moves found lead/staff locking and staged next-action checks in those paths; the complete direct-writer and delayed target-write audit is still open. Flags remain off.

Web appointment-repair drafts are independently preserved and guarded; stale lead/appointment versions and unconfirmed saves freeze retry, and reasons remain copyable if a booking disappears. Four synthetic component tests and CRM typecheck/tests/build pass. The initial typecheck failed on response union narrowing and was corrected. Actual browser and target recovery remain unverified.

Native `3e9c969` warns counselors when the current enquiry follow-up page hides tasks assigned to someone else, with next-action guidance enabled and delegation disabled. The API checks current access and filters private task details after refreshing staff; managers can see the scoped rows. Synthetic API privacy/manager checks, native warning interaction, CRM verifier and native typecheck/lint/172 tests pass. This is per-page detection, not a complete scan; manager repair and target/device acceptance remain open.

Staged manager-only stale open follow-up assignment repair across web, mobile API and native. The service checks current enquiry/task versions, active owner and valid delegation under enquiry/staff locks; records a reason and retains locks on uncertain writes/audit. Synthetic scope, versions, preserved delegation, retained locks, API, web stale action and native unconfirmed-draft tests pass. CRM typecheck/tests/build and native typecheck/lint/173 tests pass. Initial native suite failure due to missing TaskRepair test mock was fixed. Native `a591e0c` is local; recurrence/background, actual browser/device, target recovery and rollout remain pending.

The web follow-up repair form now guards independent drafts and browser navigation, preserves reasons for disappeared records, and freezes when versions change or a save is unconfirmed. Synthetic web interactions, repaired recurring completion/successor and native background-save tests pass; CRM typecheck/tests/build and native typecheck/lint/174 tests pass. Native `209d2b7` is local only. Stale delegation cleanup, cross-process recovery, actual browser/device and target release remain open.

Stale task repair now records the previous delegation fields before clearing invalid attribution. Synthetic checks verify those fields, cleanup, and two competing same-process repairs (one success, one stale-version rejection). CRM typecheck/tests/build pass. This does not verify delayed writes or cross-process locking on the target.

Writer mapping inspected public intake, assignment, ordinary task/appointment updates, recurring/delegated/offline tasks, duplicate moves and initial creation. Public intake starts unassigned; several positive-action creators hold enquiry/staff locks. Booking and follow-up creation now retain locks after uncertain final audit under enforcement and reject mismatched pending records; appointment creation also rejects restricted-manager owners under enforcement. Synthetic tests pass, as do CRM typecheck/tests/build. An initial full test failed because strict task retry checking affected disabled enforcement; gated and rerun successfully. This is not proof of complete writer coverage or target delayed-write recovery; flags remain off.

Staff access updates hold the staff lock and block removing CRM access while enquiries remain assigned. Under experimental enforcement they now also block making an owner team-restricted until reassignment. Automatic intake uses the shared lead routing/update path; routing now skips revocation-pending counselors and settings recheck pending revocation for actor and counselor. Synthetic checks and CRM typecheck/tests/build pass. Source review does not prove all writers, delayed writes or distributed coordination. Keep all next-action acceptance checks pending and enforcement off; target/browser/device work remains deferred while independent overdue digest source is started.
