---
tags: [session, crm, mobile]
---
# Duplicate immigration profiles

Staged default-off management comparison of immigration profiles on web and native. Staff explicitly select differing source fields and provide a reason; an empty selected value replaces the retained value, with a visible warning. Both enquiry and profile versions, pair eligibility and current manager access are checked under sorted enquiry and staff locks. The original profile remains unchanged. Audits record field names and versions, not profile values. Uncertain profile or audit writes retain locks for supervised reconciliation.

Synthetic service checks cover subset selection, privacy, authorization, stale versions and uncertain writes; mobile HTTP and native interaction checks pass. Rendered web, concurrent profile-write, audit recovery, real target and phone acceptance remain pending. `CRM_DUPLICATE_IMMIGRATION_REVIEW_ENABLED` and `CRM_MOBILE_DUPLICATE_IMMIGRATION_REVIEW_ENABLED` remain default off and require existing immigration and duplicate capabilities. No production data or settings changed. [[Session Wall]]

Native source commit `6d3cb0f` is local. Native typecheck, lint and 409 tests pass.
