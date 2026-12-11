---
tags: [session, crm, mobile]
---
# Duplicate enquiry tags

Staged manager-only duplicate tag comparison and explicit reasoned copying of missing tags to the retained enquiry. Both enquiry and tag versions, confirmed contact/service/destination and current management scope are checked under sorted enquiry and staff locks. Source tags remain intact; case-insensitive duplicates are omitted and capacity is checked. The normal optional tag-index update runs after the tag-set write. A pending audit precedes writes; uncertain writes or audit/index outcomes retain locks.

Synthetic service checks cover scoped access, versions, original preservation, index, mismatched pairs and uncertain index writes. Mobile HTTP gates and native interaction pass. Rendered web, broader concurrent-writer, pending-audit recovery, target and device acceptance remain pending. Flags `CRM_DUPLICATE_TAG_REVIEW_ENABLED` and `CRM_MOBILE_DUPLICATE_TAG_REVIEW_ENABLED` default off and depend on the existing tags and mobile duplicate gates. No production data or settings changed. [[Session Wall]]

Native source commit `71237e4` remains local. Native typecheck, lint and 407 tests pass.

## Selected tags

Web checkboxes and native selection allow a manager to choose an explicit subset of missing tags. The server rejects empty, repeated, unexpected or stale choices and enforces final storage limits. Both source and retained versions remain pinned and source tags stay intact. Synthetic service tests cover copying one of multiple missing tags and rejecting invalid choices; mobile HTTP and native component checks pass. The API requires a selected array, so older staged clients cannot submit; coordinated release remains necessary. Rendered web, real target and phone acceptance remain pending.

Selected-tag native source is local in commit `1bb7f20`; native typecheck, lint and 407 tests passed.
