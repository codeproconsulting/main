# Recurring follow-up implementation contract

Implementation contract, 30 November 2026. Source workflow is locally verified; schema provisioning and release acceptance remain separate. Historical checkpoints below describe intermediate states.

Daily, weekly and monthly schedules retain the original Karachi office-time anchor. Completing an occurrence creates one next future occurrence; missed dates are skipped rather than generating a backlog. Early completion still advances past the current occurrence. Monthly dates clamp to the last day of a short month and return to the original anchor day in later months. Snoozing an occurrence does not move the series anchor. Cancelling stops its continuation; completion after a stop must not create a successor. Reasons/outcomes and ownership checks remain required.

Completion and successor creation are separate Appwrite writes. Use a deterministic successor ID tied to the series and occurrence, with a durable requested/completed operation record. A successor must remain pending and excluded from open queues and reminder sources until its predecessor completion is confirmed. Confirmed completion followed by activation failure must remain recoverable through an explicit service/operator recovery path. Unknown writes retain the existing fail-closed locks; never retry by generating a new ID. Recovery verifies predecessor state/version, current lead/staff access and current ownership. Handoff and duplicate task reconciliation must cover pending occurrences as well as active tasks.

Before implementing persistence, enumerate additive fields and indexes in scripts/appwrite-schema.mjs, all task projections/readers, reminder scans, ownership transfers, exports and native snapshots. Existing non-recurring tasks must remain compatible. Gate recurrence capability on configured schema; older native/server versions must not silently treat a recurring request as one-time. Never add pending rows visible to existing workers before the read-side gates are deployed.

Acceptance requires create/retry, complete/retry, partial failure at every write, missing schema, cancellation, reschedule/snooze, ownership transfer, stale versions, concurrent completion, pending visibility, reminder invalidation and web/native rendered flows. Actual schema provisioning, workers, VPS rollout and device/OTA acceptance remain deferred. No recurrence release until these checks pass.

## Additive definition checkpoint

Local task schema now defines recurrence (20), recurrenceAnchor (40), recurrenceParent (36), recurrenceParentVersion (integer) and recurrenceNext (36), all optional under the existing setup tool. Not provisioned. Pending recurrence is a non-Open status. The activation gate is a prerequisite only: persistence must also verify the durable requested payload, due time, current lead ownership and actor scope under locks. Existing handoff scans must include pending tasks before this can be enabled.

Creation source checkpoint: default-off CRM_TASK_RECURRENCE_ENABLED gates nonempty rules, with original rule stored in the durable creation record. Recurring completion is temporarily rejected because successor recovery is unfinished. Do not enable or release until all persistence, read/handoff and UI gates pass.

## Locally verified workflow

Web lead creation and native Lead → Tasks offer daily/weekly/monthly only when the server capability is enabled. An absent flag keeps existing one-time behavior. The task detail explains completion/cancellation and anchor-preserving snooze. Native uncertain creation freezes fields and retains the same submission/rule for retry. Task history shows all accessible tasks to global management and only owned/current-lead tasks to counsellors; team-restricted management remains on its existing scoped web queue.

Global management can open completed follow-ups on the web or recorded native task detail and choose **Verify or recover next occurrence**. The service revalidates current actor, parent version, lead state and assignee under existing locks. It reuses the recorded successor, never reopens a closed child, and does not bypass retained locks. Native recovery clears offline data before mutation and freezes on uncertainty until reload. Web completed pagination preserves its filter.

Pending children are excluded from Open-only task lists, reminder scans and inbox validation, and return 404 from ordinary task detail. Lead reassignment transfers pending and open tasks. Duplicate review treats pending recurrence as a blocker: reconcile it before archiving or moving follow-ups, rather than moving an incomplete recurrence chain.

Local evidence: calendar tests; shared persistence tests for journal/task creation outages and lost acknowledgements, parent failure/lost acknowledgement, activation failure/lost acknowledgement, journal-finalization outage, concurrent completion, inactive owner, stale/revoked recovery, missing schema, cancellation and snooze; API capability/rule/recovery tests; pending handoff/duplicate/inbox tests; rendered web and actual Router native workflows. Native device behavior and real Appwrite failure recovery are not proven by these synthetic checks.

## Release and reconciliation procedure (not executed)

1. Keep `CRM_TASK_RECURRENCE_ENABLED=false` on existing processes. Review the additive task attributes in `scripts/appwrite-schema.mjs` using the existing setup procedure and verify all are available before enabling. Existing one-time tasks need no backfill.
2. Deploy the matching CRM source while disabled; verify personal/team queues and current ownership. Test one synthetic recurring task only after explicit release authorization. Keep workers stopped until pending-row filtering and deployed revision are confirmed.
3. For an uncertain completion, retain the original parent ID, version and request. Inspect only the affected private task and its deterministic journal/successor; do not create a replacement task. Parent Open means completion was not confirmed: reconcile the journal and retry the original outcome. Parent Completed with recurrenceNext means verify/recover that successor through the manager control.
4. If a lead/staff lock is retained, first stop and confirm termination of all mutation owners, including the relevant web/worker processes. Follow the existing targeted lock procedure; remove only a positively identified reconciled lock. Never expire or bulk-delete locks. A changed owner, closed lead or conflicting journal requires operator review before releasing anything.
5. Verify exactly one successor, current owner, future anchored deadline, parent completion and completed journal. Already Open/Completed/Cancelled children must not be reopened or duplicated. Resume processes only after reconciliation evidence is recorded privately, without copying customer data into this vault.
6. Native publication requires the matching API release first. Runtime remains 1.0.4; no native dependency/config changes. Android tools, physical-device acceptance, VPS deployment, schema setup, workers and OTA publication remain deferred. This source checkpoint does not update installed phones.
