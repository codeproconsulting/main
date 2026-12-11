---
tags: [session, crm, mobile]
---
# Follow-up due filters

Staged server-side overdue and next-24-hour filters before pagination for ordinary scoped open follow-up queues. Web and native carry a fixed UTC cutoff across pages; pages remain live and the cutoff expires after 24 hours. Team-restricted and lead-specific queues retain their prior behavior. Native uses separate task-list state so filtering does not replace the Today workspace snapshot; offline and older-server filtering is explicitly limited to saved/loaded pages. Older servers that cannot echo a selected filter are rejected rather than silently showing all tasks.

Synthetic queue tests cover more than one page of overdue tasks, upcoming selection, staff scope and cutoff validation. Mobile HTTP, web render and native transport tests pass. Real target indexes, legacy due-date string formats, concurrent changes, full native navigation, physical phone and deployment acceptance remain pending. `CRM_TASK_DUE_FILTER_ENABLED` defaults off; no target data or settings changed. [[Session Wall]]

Native source commit `7d28e68` is local. Native typecheck, lint and 410 tests pass; task-list state is cleared on sign-out and access recheck.

## Read-only date readiness

`scripts/task-due-preflight.mjs` scans bounded open-task IDs/due strings and reports aggregate canonical, other and truncated counts only. It probes manager and owner-scoped range query shapes without changing records. A noncanonical or truncated scan fails the readiness check; it is live and cannot prove a consistent snapshot or access correctness. Two synthetic tests pass after correcting an initial test fixture that did not actually return a duplicate page. Actual target execution, legacy remediation, performance and device acceptance remain pending.

The scanner was then hardened to continue through short nonempty pages; its two focused tests passed again. CRM verifier passed typecheck/tests/build during this final test-only refinement; no target call was made.
