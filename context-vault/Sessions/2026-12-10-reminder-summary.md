# Dashboard unread reminder summary

The original plan distinguishes unread notices from overdue work. Default-off web and native source now displays a current-access unread count, separately from follow-up counts. It scans up to four pages of 25 stored notices through the existing inbox validation. The scan is live rather than atomic; capped scans show a lower bound, stale/inaccessible records can consume capacity, and an error is shown as unavailable. The native view is online-only and does not persist the count.

Synthetic service checks cover scope, stale ownership and 100-record caps; authenticated web/mobile route checks and native rendered refresh/open/failure checks pass. Native typecheck/lint/365 tests pass; commit `0801742` is local only. Target query cost, authenticated browser/device workflows and release remain pending. No new schema or provider actions. [[2026-12-10-assigned-first-contact]] remains staged with real target and multiprocess acceptance outstanding.

Continuation: synthetic rendered web checks distinguish partial, unavailable and disabled summaries. Native account-switch interaction rejects a previous account's delayed result; native test commit `11e5eff` is local only. CRM verifier passes; source acceptance is local, with target load, real browser/device and release still pending.
