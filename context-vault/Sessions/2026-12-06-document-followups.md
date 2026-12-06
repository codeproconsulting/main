# CASE-DOC-FOLLOWUP-01 — follow-up from incomplete application documents

The approved plan calls for follow-up work when documents are incomplete, with external requests subject to contact consent. Build an explicit staff-triggered internal follow-up from an application checklist on web and native; do not send a customer message or infer consent. Reuse the existing case-linked task engine, current access checks and retry-safe creation.

## Starting point

Not implemented. Inspect the reusable application checklist, `createTask`, case-linked follow-up clients, reminders and retry behavior. Keep active checklist snapshots and legacy general checklists working. A document becoming ready, application reassignment, archived enquiry, stale application/checklist version and uncertain creation must not create unsafe or duplicate tasks.

## Source acceptance

- Staff can choose an incomplete document category, due date and create an explicitly labeled internal case-linked follow-up on web and native.
- Current scope, application/checklist versions, category status, user identity and retry intent are checked; duplicate submissions are safe and partial or ambiguous writes remain recoverable.
- The workflow never sends a request or claims consent/delivery. Existing document scans, review and general checklist remain unchanged.

Target schema/worker, real browser/device and production deployment are separate and deferred.
