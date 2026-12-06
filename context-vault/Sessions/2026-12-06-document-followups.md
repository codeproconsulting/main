# CASE-DOC-FOLLOWUP-01 — follow-up from incomplete application documents

The approved plan calls for follow-up work when documents are incomplete, with external requests subject to contact consent. Build an explicit staff-triggered internal follow-up from an application checklist on web and native; do not send a customer message or infer consent. Reuse the existing case-linked task engine, current access checks and retry-safe creation.

## Starting point

Not implemented. Inspect the reusable application checklist, `createTask`, case-linked follow-up clients, reminders and retry behavior. Keep active checklist snapshots and legacy general checklists working. A document becoming ready, application reassignment, archived enquiry, stale application/checklist version and uncertain creation must not create unsafe or duplicate tasks.

## Source acceptance

- Staff can choose an incomplete document category, due date and create an explicitly labeled internal case-linked follow-up on web and native.
- Current scope, application/checklist versions, category status, user identity and retry intent are checked; duplicate submissions are safe and partial or ambiguous writes remain recoverable.
- The workflow never sends a request or claims consent/delivery. Existing document scans, review and general checklist remain unchanged.

Target schema/worker, real browser/device and production deployment are separate and deferred.

## Connected source checkpoint

Web and native checklist screens stage explicit internal follow-up creation for a selected incomplete category and due time. The existing deterministic case task identity binds the checklist version and category in its audit intent. First creation checks current checklist status inside existing lead/staff locks; exact retries preserve the same task even if the document later becomes ready. Changed scope, stale snapshots or unconfirmed writes fail safely. The interface states that no customer request or contact occurs. Synthetic service tests cover ready-category denial, exact retries, changed intent, stale snapshot and retained locks; web/mobile API and native component tests cover creation and background/uncertain behavior. A test fixture initially selected a ready document and another reused an existing variable name; both were corrected and the focused reruns passed. Target, worker, browser/device and production acceptance remain pending.

An additional ambiguous-intent check now retains the lead and staff locks if the document follow-up audit creation cannot be confirmed. A focused synthetic test covers this boundary. The first full native run found an outdated checklist component mock; it was corrected for the rerun.

CRM verifier passed typecheck, tests and build after adding ambiguous-intent lock retention; native typecheck/lint and 162 tests passed after the mock correction. Native `2d6b776` is local only. Target, worker and real client acceptance remain pending.

Synthetic race tests now reject a document becoming ready or enquiry reassignment during lookup. Authenticated mobile API tests simulate a lost task acknowledgement and final-audit failure, then retry the same submission without creating another task. This in-memory test does not prove target lock recovery; real target and worker acceptance remain deferred.

The full CRM verifier passed typecheck, tests and build after the additional race and lost-ack tests. Target lock recovery and real client acceptance remain open.
