---
tags: [session, crm, mobile]
---
# Follow-up classification filters

Staged default-off server-side type and priority filtering for scoped open follow-up queues on web and native. Filters apply before pagination and combine with the optional fixed-cutoff due window. Missing or empty stored classifications are included as General/Normal, matching existing display defaults. Team-restricted and lead-specific queues retain their prior behavior. Native requires a server echo before presenting a filtered result; offline due filtering remains limited to the saved page.

Synthetic tests cover legacy defaults, scope, filtering before pagination, flags, mobile HTTP and client transport, and web filter/pagination rendering. The read-only due preflight can additionally probe target OR/null and combined query shapes with `--classification`; it has not been run on the target and does not prove performance or correctness. Actual target attributes/indexes, concurrent page changes, full native navigation, phone and release acceptance remain pending. `CRM_TASK_CLASSIFICATION_FILTER_ENABLED` and `CRM_TASK_DETAILS_ENABLED` are required; the new gate defaults off. No target data or settings changed. [[Session Wall]]

Native source commit `2164337` is local; native typecheck, lint and 411 tests pass. An additional focused synthetic test verifies combined overdue and classification filtering.
