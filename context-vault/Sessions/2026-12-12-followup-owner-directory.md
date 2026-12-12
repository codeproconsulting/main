---
tags: [session, crm, mobile]
---
# Follow-up owner directory

The global-management follow-up owner filter now stages a cursor-paged staff directory instead of the first 100 active entries. It includes inactive staff so their remaining tasks can be reviewed. Each page rechecks active global-management access under the staff lock and returns only ID, name and active status; web and mobile load further pages explicitly. A removed staff record cannot be selected through the directory, though an existing selected ID is retained. Offline views do not apply owner filtering.

Synthetic tests cover more than 100 staff, inactive entries, management revocation, web/mobile HTTP scope, web selection, native pagination and delayed account-switch responses. An initial synthetic fixture lacked required staff names, and native lint flagged effect state updates and an effect-event handler; both were corrected. Actual target cursor/index behavior, concurrent directory changes, full native navigation, phone and release acceptance remain pending. The existing `CRM_TASK_OWNER_FILTER_ENABLED` gate remains off. No target data or settings changed. [[Session Wall]]

Native source commit `c87d45d` is local; native typecheck, lint and 414 tests pass.

The read-only task preflight can optionally probe the first directory query without printing staff records; this does not verify cursor behavior or authorization. Synthetic probe tests pass. No target check was run.
