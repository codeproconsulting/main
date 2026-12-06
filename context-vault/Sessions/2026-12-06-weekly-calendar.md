# CAL-WEEK-01 — weekly appointments

The approved plan calls for a calendar/list view. Implement a bounded personal seven-day appointment view with explicit Karachi timezone and current access checks, on web and native. Target query/index, real browser/device and deployment acceptance remain separate. [[Feature Ledger]]

## Staged source and checks

Web and native offer a seven-day personal appointment schedule starting Monday in Asia/Karachi, with previous/next week, bounded paging and links to existing appointment details. Only appointments that start within the week are included; cross-boundary carry-over, team-wide views and counselor availability are separate gaps. Each returned record is rechecked against current staff and lead scope under locks. Pages scan 25 candidates, may be sparse after scope checks and stop after 500 with an explicit limit.

Synthetic tests cover timezone boundaries, invalid dates, paging, role loss, reassignment, web loader, mobile API and native navigation. CRM verifier and native typecheck/lint/144 tests pass; native `e04efba` is local only. Target index/query performance, real browser/device acceptance and coordinated deployment remain pending; both gates default off.

## Overlap and global management

The week query now includes appointments overlapping either boundary, and global managers may switch between their own and all counselors’ schedules. Current staff role and lead/appointment scope are rechecked. Two query indexes are defined in source only; actual installed Appwrite multi-range/index behavior and performance remain unverified. Restricted team managers are still excluded; all-counselor rows currently display counselor references. Pages remain capped at 500 candidates and may be sparse or shift under concurrent edits.

Synthetic cross-boundary, role, API and native scope-switch checks pass; CRM verifier and native typecheck/lint/144 tests pass. Native `baffa29` remains local. Both flags stay off; no schema, device, deployment or OTA action occurred.

## Team-restricted web schedule

The web weekly view now supports restricted managers through team-only enquiry discovery and appointment-ID cursor pages. Active staff/team and current lead scope are rechecked, including after candidate loading. Team queue pagination only returns a cursor for a still-visible candidate; if changes leave no safe cursor, the view flags potentially incomplete results. Synthetic checks cover other-team isolation, team move and role deactivation during a query, inactive team, cursor validation and web loader. CRM typecheck, tests and build pass.

The queue is capped at 500 team enquiries, ordered by appointment reference rather than time, and existing other team-queue callers do not all display the incomplete signal. Native team managers remain unsupported because the existing mobile authorization rejects restricted managers globally. A separate narrowly scoped native workspace is required; do not weaken the shared guard. Target query/index, real browser/device and release remain pending; both flags stay off.

## Native team calendar-only session

A separate, default-off native team-calendar-only session allows active team-restricted managers to browse team weeks and scoped appointment details without opening the existing general mobile CRM endpoints. Each team API rechecks current staff and team scope. Detail projection excludes private notes and lead identifiers. The team screen is online only, is not written to the offline snapshot, and unmounts when the app backgrounds. This is not full native team CRM access.

Synthetic API tests cover flag-off sign-in, team-only sign-in, foreign-team denial, inactive/changed roles, private-field exclusion and continued denial of the general workspace. Native component interaction, typecheck, lint and 145 tests pass; CRM verifier passes. One earlier verifier run failed because the fake Appwrite sessions shared a revocation flag after an intentionally rejected login; the fixture was reset and the focused tests and final verifier passed. Native `60a32cb` remains local. Full native sign-in/router, background/account-switch, target query/index, real browser/device and release remain unverified.
