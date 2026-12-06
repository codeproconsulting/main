# CASE-TASK-01 — case-linked follow-ups

The approved plan calls for follow-ups linked to an application or case. Implement scoped, retry-safe creation and discovery across web/native, including existing handoff and duplicate-move boundaries. Target schema, real devices and deployment remain separate. [[Feature Ledger]]

## Staged case-linked follow-ups

An optional task `caseId` binds retry-safe task creation to a current application version and lead under existing staff/lead locks. Case views on web and normal/team native list and create linked follow-ups; ordinary native users can open existing task details. Existing follow-up reminders continue to apply when their worker is enabled. Recurring successors preserve the case link. The native team workspace does not yet provide linked-task lifecycle actions; case follow-up creation is online only.

Separate duplicate moves of linked tasks and their application fail closed to avoid splitting the relationship, even if the feature gate is later switched off. Application move checks scan existing lead tasks without requiring the new index and fail closed after 1,000; a coordinated, auditable and recoverable move remains to be implemented, including historical and recurring tasks. Synthetic tests cover retries, lost acknowledgment, roles/team access, stale versions, recurrence propagation, move guards and web/native drafts. CRM verifier and native typecheck/lint/151 tests pass. An initial native focused run failed because an existing synthetic TeamCases mock lacked the new component; the fixture was updated and final checks passed. Native `11cbc4e` remains local.

Task field/indexes are source-only; feature gates, target query/worker behavior, real browser/device and release acceptance remain pending.
