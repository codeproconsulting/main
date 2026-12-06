# CASE-TASK-01 — case-linked follow-ups

The approved plan calls for follow-ups linked to an application or case. Implement scoped, retry-safe creation and discovery across web/native, including existing handoff and duplicate-move boundaries. Target schema, real devices and deployment remain separate. [[Feature Ledger]]

## Staged case-linked follow-ups

An optional task `caseId` binds retry-safe task creation to a current application version and lead under existing staff/lead locks. Case views on web and normal/team native list and create linked follow-ups; ordinary native users can open existing task details. Existing follow-up reminders continue to apply when their worker is enabled. Recurring successors preserve the case link. The native team workspace now stages online linked-task completion, cancellation and rescheduling behind an additional default-off mobile capability gate; case follow-up creation is online only.

Separate duplicate moves of linked tasks and their application fail closed to avoid splitting the relationship, even if the feature gate is later switched off. Application move checks scan existing lead tasks without requiring the new index and fail closed after 1,000; a coordinated, auditable and recoverable move remains to be implemented, including historical and recurring tasks. Synthetic tests cover retries, lost acknowledgment, roles/team access, stale versions, recurrence propagation, move guards and web/native drafts. CRM verifier and native typecheck/lint/151 tests pass. An initial native focused run failed because an existing synthetic TeamCases mock lacked the new component; the fixture was updated and final checks passed. Native `11cbc4e` remains local.

Task field/indexes are source-only; feature gates, target query/worker behavior, real browser/device and release acceptance remain pending.

## Team task lifecycle checkpoint

Restricted team managers can load scoped linked task details and complete, cancel or reschedule them from native source. The server rechecks current staff/team access, case ownership and task/case versions under existing locks. Revocation-pending managers are rejected. Native drafts are hidden on background, revalidated on return, and frozen when stale or a write is unconfirmed. Synthetic server tests (106), native typecheck/lint and 154 native tests pass; the first full native run had an outdated component mock, corrected before the passing rerun. Mobile commit `1dfc9fa` is local only. No target, physical-device, deployment or OTA verification.

Next: design and implement a recoverable, audited coordinated move of the case and all its linked tasks, including closed and recurring records, or an explicit safe reconciliation path. Do not remove existing split-prevention guards.

Coordinated-move inspection: recurring activation validates both the activity journal lead and the child parent-version binding against the current parent. Moving tasks or incrementing their versions without an explicit recurrence-aware reconciliation would break recovery. Design the journal and recovery path before enabling any multi-record move.

## Coordinated duplicate move source

A separate default-off gate allows the existing manager application-move workflow to move linked tasks and update completed recurrence journals under both enquiry locks and the staff lock. It increments the application and task versions, records original task versions and journal IDs in a pending audit, and retains all locks on an unconfirmed or partial write. It refuses pending recurrence, inconsistent chain/journal links, more than 100 linked tasks, or an incomplete enquiry scan. Existing separate-move guards remain. The operator forward-reconciliation procedure is in `deploy/CRM-DEPLOYMENT.md`; it requires stopped writers, verification and a private backup before any repair. Synthetic tests cover recurrence recovery after a move, stale retry, pending recurrence denial and lock retention after a partial write. Target Appwrite, worker, browser/device and deployment acceptance remain pending. Native copy update `2117fb9` is local only.

Synthetic forward reconciliation was exercised after failures on the second task, recurrence-journal update, case update and final audit update. In each simulated stopped-writer state the pending audit identified the records, the synthetic operator completed the recorded changes, retained locks remained present until explicit removal, recurrence recovery succeeded and stale move retries were rejected. This test models the documented manual procedure; it is not an actual operator, Appwrite target or deployment acceptance.
