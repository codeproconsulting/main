# CASE-CHECKLIST-01 — reusable application document checklists

The approved plan section 9 calls for document checklists by destination/service and reusable checklists. Existing application document checklists must remain usable, and private documents must keep their current scan and access rules.

## Starting point

Not implemented. Inspect `app/admin/documents.server.ts`, `app/admin/documents.tsx`, the document-category/checklist helpers, application service, mobile checklist rendering, and private schema. Identify how existing document statuses are derived before defining reusable requirements.

## Source acceptance

- Managers maintain versioned destination/service checklist templates with audit, authorization and safe uncertain-write handling.
- Counselors can apply or inspect a suitable template for an application on web and native without changing unrelated documents or exposing private metadata.
- Template revisions, stale application edits, missing/legacy templates, current lead access, document scan state and partial failure are handled explicitly.

Target provisioning, production deployment, real device and scanner acceptance remain separate and deferred.
