# REMIND-06: explicit task delegation

Source implementation and acceptance contract, 30 November 2026. Approved basis: implementation plan section 8 task delegation. Task metadata/completion checkpoint 2cf4112 is pushed; native 99f1e6b remains local only. The planning sections below describe the original contract; see the latest acceptance record below.

## Current constraint

Task scope and reminder policy currently require task.owner=lead.owner. Simply changing task.owner would hide personal tasks, suppress reminders and break recurring completion/recovery. Delegation must update the whole authorization/lifecycle model together; do not bypass leadFor or grant full lead access to a task assignee.

## Required policy and workflow

Global management explicitly delegates an Open task to an active eligible staff member with a reason and current version. Keep lead ownership unchanged. Bind the delegation to the observed current lead assignment so stale or partial handoffs cannot grant access. Preserve legacy non-delegated task rules. First inventory all assumptions, then define a pure shared policy with tests before changing mutation or read paths.

A delegated counsellor needs their assigned task, schedule/outcome and a minimal contact context needed to perform it; they must not gain the lead's full enquiry, notes, applications, documents, exports or contact groups. General lead access must continue using existing permissions. Lead owners may review tasks linked to their accessible enquiry; edit rights must be explicit rather than implied by the presence of a lead link. New client capabilities/read-only controls must match server enforcement and older clients must fail closed.

Delegation requires lead/staff locking, current actor/target revalidation, version increment and durable requested/completed audit with acknowledgement recovery. Current personal task queues, reminder recipient/source validation and task-context APIs must all use the same effective-assignee policy. Stale task versions/lead assignment, deactivation, closed tasks and scope changes must revoke access/notifications immediately. Manager escalation must continue validating current source/recipient configuration. Do not let delegation send provider messages.

Recurrence must retain a valid effective assignee without copying completed timestamps or broadening lead access. Lead handoff must revoke/reconcile delegations and transfer Open/Pending tasks consistently. Partial recurrence/handoff/delegation writes remain fail closed and require explicit targeted reconciliation; no expiry takeover or fresh-ID retries. Pending recurrence must stay invisible. Test these interactions before defining release-ready optional fields/flags.

## Acceptance and release gates

Cover legacy/task-level access, minimal projection privacy, current scope/role/version/assignment, target eligibility, personal/lead queues, reminder invalidation/dedup, recurrence, handoff, lost write/audit acknowledgements, cancellation and web/native rendered workflows. Record exact unresolved interactions rather than declaring a pure helper complete delegation. Schema and any default-off capability flag must be documented only after the final policy is coherent.

No schema provisioning, VPS deployment, worker activation, native tooling, physical-device testing, APK/OTA publication or Resend sends. General lead/team permissions and unrelated modules remain out of scope.

## Server policy and lifecycle checkpoint (in progress)

Local optional task fields: delegatedFrom(36), delegatedTeam(36), delegatedBy(36), delegatedAt(40). None provisioned. CRM_TASK_DELEGATION_ENABLED is default-off and must remain off until client acceptance passes; matching worker configuration is required on eventual release.

Delegation is an Open-task grant bound to the current lead owner/team. Closed tasks never retain delegate contact access. Existing general lead permissions stay unchanged. Lead owners may review but cannot mutate a task delegated to a colleague; global/current scoped management and the current task assignee retain explicit mutation rights. Minimum contact context is name/email/phone/country only, read under lead/staff locks. Auth now denies revocation-pending staff before workspace access, matching the task grant's current-identity requirement.

The shared manager service uses a deterministic task/version journal, binds actor/target/reason/current lead assignment, reads back lost acknowledgements and retains locks on unknown task/audit writes. Returning to the lead owner clears binding metadata. Current task queues, reminders and completion use the shared assignment policy. Delegated staff reminder notices do not enqueue provider email. Resend remains separate and no sends occur here.

Owner handoffs and lead closure clear Open/Pending grants and return those tasks to the appropriate lead owner. Reopening or returning ownership cannot revive an old open grant. Completed recurrence parent versions remain unchanged because closed grants confer no access. Pending successor activation accepts an unchanged valid delegated assignment or a canonical handoff back to the current lead owner; arbitrary assignment payload changes fail closed. Recurrence retains valid delegation without copying completion time.

Server/API and web detail source are connected: management task-delegation GET/POST, safe task contact projection, read-only lead-owner review, per-lead task review and an authenticated /admin/tasks/:id workspace. The web action form is now a reused client component. Native delegation/contact/read-only UI is now connected; see final local evidence below. The capability remains disabled for release.

## Local acceptance record

Shared policy, deterministic mutation/retry, contact privacy, closed/pending access denial, recurrence, handoff, reminder invalidation and API scope are covered by the task/lead/mobile/reminder tests. CRM verifier log `/tmp/proconsulting-task-delegation-final-main.log` records passing typecheck, tests and build. Rendered web and actual Expo Router synthetic native logs `/tmp/proconsulting-web-delegation-final.log` and `/tmp/proconsulting-native-delegation-final.log` pass reason/version submission, lead-owner review, scoped links, draft/cache/uncertain-write guards, background and racing-response contact removal, access denial, legacy capabilities and offline exclusion. Screenshot inspected at phone width. These are local synthetic checks, not handset or deployed acceptance.

Native contacts are in memory only; delegated task cards are excluded from offline snapshots and stale views. Older downloaded information cannot be erased retroactively. Native build/check results are recorded in the session state. Release remains gated on additive schema, matching API/native rollout, worker configuration and separately approved device/publication acceptance. Keep CRM_TASK_DELEGATION_ENABLED disabled until release acceptance; no provider sends, provisioning or release performed.
