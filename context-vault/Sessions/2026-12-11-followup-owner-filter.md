---
tags: [session, crm, mobile]
---
# Manager follow-up owner filter

Staged default-off global-management-only owner filtering for the open follow-up queue on web and native, combined with due/type/priority windows before pagination. An explicit unassigned selection matches empty and null owners. Team-restricted managers remain on their existing team queue without this filter. The server rejects counselor use and rechecks current active global-management access under the staff lock. Selectors use the existing first-100-active-staff directory; inactive and additional assignees may not be selectable. Offline mobile views do not apply the owner filter and say so.

Synthetic tests cover access changes, pagination, unassigned empty/null values, HTTP, web rendering, native selection and transport. One initial service test incorrectly expected a synchronous exception to be a rejected promise; one native fixture did not flatten text children. Both fixtures were corrected and the focused tests passed. The optional read-only preflight probes owner/null query shapes but has not run on the target. Actual target indexes, concurrent paging, full native navigation, phone and deployment acceptance remain pending. `CRM_TASK_OWNER_FILTER_ENABLED` defaults off. No target data or settings changed. [[Session Wall]]

Native source commit `a54763e` remains local. Native typecheck, lint and 413 tests pass.
