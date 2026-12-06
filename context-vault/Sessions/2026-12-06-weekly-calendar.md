# CAL-WEEK-01 — weekly appointments

The approved plan calls for a calendar/list view. Implement a bounded personal seven-day appointment view with explicit Karachi timezone and current access checks, on web and native. Target query/index, real browser/device and deployment acceptance remain separate. [[Feature Ledger]]

## Staged source and checks

Web and native offer a seven-day personal appointment schedule starting Monday in Asia/Karachi, with previous/next week, bounded paging and links to existing appointment details. Only appointments that start within the week are included; cross-boundary carry-over, team-wide views and counselor availability are separate gaps. Each returned record is rechecked against current staff and lead scope under locks. Pages scan 25 candidates, may be sparse after scope checks and stop after 500 with an explicit limit.

Synthetic tests cover timezone boundaries, invalid dates, paging, role loss, reassignment, web loader, mobile API and native navigation. CRM verifier and native typecheck/lint/144 tests pass; native `e04efba` is local only. Target index/query performance, real browser/device acceptance and coordinated deployment remain pending; both gates default off.

## Overlap and global management

The week query now includes appointments overlapping either boundary, and global managers may switch between their own and all counselors’ schedules. Current staff role and lead/appointment scope are rechecked. Two query indexes are defined in source only; actual installed Appwrite multi-range/index behavior and performance remain unverified. Restricted team managers are still excluded; all-counselor rows currently display counselor references. Pages remain capped at 500 candidates and may be sparse or shift under concurrent edits.

Synthetic cross-boundary, role, API and native scope-switch checks pass; CRM verifier and native typecheck/lint/144 tests pass. Native `baffa29` remains local. Both flags stay off; no schema, device, deployment or OTA action occurred.
