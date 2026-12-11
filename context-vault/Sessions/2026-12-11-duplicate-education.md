---
tags: [session, crm, mobile]
---
# Duplicate education profiles

Staged default-off management comparison of education profiles on web and native. Staff explicitly select differing source fields, provide a reason and are warned that blank/unknown selections replace the retained value. Both enquiry and profile versions, pair eligibility and current manager access are checked under sorted enquiry and staff locks. The original profile remains unchanged. Audits record field names and versions, not profile values. An uncertain profile or audit write retains locks for supervised reconciliation.

Synthetic service checks cover subset selection, privacy, authorization, stale versions and uncertain writes; mobile HTTP and native interaction checks pass. Rendered web, concurrent profile-write, audit recovery, real target and device acceptance remain pending. `CRM_DUPLICATE_EDUCATION_REVIEW_ENABLED` and `CRM_MOBILE_DUPLICATE_EDUCATION_REVIEW_ENABLED` remain default off and require the existing education and duplicate capabilities. No production data or configuration changed. [[Session Wall]]

Native source commit `45bffea` is local. Native typecheck, lint and 408 tests pass.
