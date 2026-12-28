---
tags: [crm, follow-ups, verification]
updated: 2026-12-28
---
# Follow-up counts across pages

[[../Session Wall]] · [[../Feature Ledger]] · [[../Changes/2026-12-27|Inventory and test evidence]]

## What staff can see in the development version

The web Overview and Follow-ups pages share three counts with the Staff API. **All open** includes tasks due beyond tomorrow. **Overdue** includes the cutoff itself. **Next 24 hours** starts immediately after the cutoff and includes the end instant. A manual enquiry date belongs to [[2026-12-26-enquiry-reminders|Enquiry reminders]], which uses the office day.

Selecting a time window opens the corresponding queue. Subsequent pages keep the same cutoff. Refresh starts a new window. Records may still change as staff update tasks or assignments. An empty visible page can have more work on later pages. A plus sign marks a minimum. When the count cannot be verified, staff can still use the paged list.

## How the count is protected

- Global management queries use the same status, owner, type, priority and time predicates as the list. They can include tasks needing assignment repair.
- Personal counts check the current enquiry or a valid delegation. They examine up to 1,000 candidate tasks in batches of 100. A missing parent or an expired grant cannot contribute to a counsellor's count. The scan limit applies before those exclusions.
- The server rechecks staff access before returning the result. The Staff endpoint validates filter keys and rejects repeated parameters. Restricted team and content roles do not receive these totals. The existing due-filter capability controls availability.

See [[../01 Architecture]], [[../02 File Map]], [[../04 Decisions]] and the [staff workflow](../../docs/LEAD-WORKSPACE.md#follow-up-task-counts).

## Verification boundary

The 26 December CRM verification matches the current source inventory. The saved suite includes the six task-total tests, four read-only preflight tests and Overview coverage for an empty page and partial counts. These checks cover date boundaries, stale assignments, delegation changes, role rejection, interrupted reads, conflicting totals and truncation. The preview scripts also define browser and paired-client scenarios. Their presence alone cannot establish device acceptance.

The 27 December review found the five feature criteria pending in the development checkout. The 28 December review below closes the local checks. Before release, confirm query support on the intended Appwrite version, compare the lists under different roles at a shared cutoff, and verify a signed Staff build with the matching service. Follow [[../06 Deployment]] and the [staging checks](../../deploy/CRM-DEPLOYMENT.md#manual-dates-and-task-totals). The earlier delivery candidate predates these changes.

## Local checks completed 28 December

The CRM inventory still matches all three saved gates and 1,244 tests. The browser checked matching lists, a stable date cutoff and refresh. The layout check covered 68 role and page combinations, 476 views and 8,400 control measurements. Rechecked the paired client against the synthetic CRM, including denial for unsupported roles.

The Android API 36 preview opened each date window from sample work, showed the corresponding rows and returned to Overdue after inspecting the linked enquiry. Separate component keys fixed a warning when both Today summaries refreshed together. Staff now keeps its cutoff on Previous and rechecks the rows on Refresh in All open. The API client rejects inconsistent page numbers and malformed results. Staff main `fb8b2046` passed types, lint, 689 tests, the Android compatibility check and both local exports. See [[../Changes/2026-12-28]]. The installed app, target Appwrite and delivery pipeline remain separate.
