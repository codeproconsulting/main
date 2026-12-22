# Working through a lead list

After [[2026-12-21-lead-sheet]], resume the current workflow from [[../Session Wall]]. Staff and web should return to the enquiry just opened, preserve applied filters and show the exact scope of any bulk change. Confirm results with synthetic records only. The installation, release and historical migration still have their own gates.

## Local evidence

- [Operating guide and screenshots](../../docs/LEAD-WORKSPACE.md) · [Android review](../../../Proconsulting-App/docs/previews/staff-batch-review.png) · [Result](../../../Proconsulting-App/docs/previews/staff-batch-result.png).
- An isolated Chromium run using 44 additional fictional records restored page two, a private query, priority, scroll and keyboard focus. Changing the record removed it from the filter and kept the page. Changing pages cleared selections. The review capped at ten, withheld unchanged records, required a closure reason, and submitted two selected edits once. No free text reached the URL, history state, local storage or session storage in this flow.
- Android Expo Go retained the same scroll and highlighted the returning row. Of two fictional leads, one was already High. Review submitted only one priority update. The current list then showed both as High. Android Back, access changes, mixed results and uncertain responses have separate emulator or interaction evidence.
- A stale ordering test originally mistook the new reference sort for an ID constraint. It now checks equality and sorting independently. Resolved the native ref type and hook diagnostics, then reran both repositories. See [[../Changes/2026-12-22]] for counts.

## Deployment boundary

The newer Staff code is eligible for the signed preview runtime locally. Distribution, physical verification and production acceptance remain open. Neither an existing APK nor a Git push applies these changes automatically. The CRM also contains other staged features. Do not merge or deploy the entire branch on this evidence.
