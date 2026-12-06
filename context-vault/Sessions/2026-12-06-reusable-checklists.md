# CASE-CHECKLIST-01 — reusable application document checklists

The approved plan section 9 calls for document checklists by destination/service and reusable checklists. Existing application document checklists must remain usable, and private documents must keep their current scan and access rules.

## Starting point

Not implemented. Inspect `app/admin/documents.server.ts`, `app/admin/documents.tsx`, the document-category/checklist helpers, application service, mobile checklist rendering, and private schema. Identify how existing document statuses are derived before defining reusable requirements.

## Source acceptance

- Managers maintain versioned destination/service checklist templates with audit, authorization and safe uncertain-write handling.
- Counselors can apply or inspect a suitable template for an application on web and native without changing unrelated documents or exposing private metadata.
- Template revisions, stale application edits, missing/legacy templates, current lead access, document scan state and partial failure are handled explicitly.

Target provisioning, production deployment, real device and scanner acceptance remain separate and deferred.

## Connected source checkpoint

Default-off private templates let managers maintain selected existing document categories by service and destination. Authorized counselors can apply a versioned template to an application on web or native; the application stores a separate checklist snapshot, leaving existing documents and application fields unchanged. Existing general checklists remain available when no snapshot is applied. Synthetic tests cover manager/counselor scope, mismatch and stale versions, snapshot independence, scan states and retained locks after uncertain writes. Web/mobile API and native component flows are staged. Native drafts are hidden and frozen after backgrounding until a current reload. Actual target, browser/device and scanner acceptance remain pending.

The shared document status and review paths now reject malformed scan timestamps, and malformed expiry timestamps cannot count as ready. This closes an inconsistency with the existing private download check; no files were modified.

CRM typecheck, tests and build passed; native typecheck, lint and 159 tests passed. Native `73fdfd7` is local only. Fixed-category matching, target and physical-device acceptance remain open.

## Scope and recovery checks

Synthetic tests now cover foreign and revoked staff, reassignment during document lookup, a checklist snapshot changed mid-query, web template create/edit with stale version, retained locks after an interrupted template audit, and native background cancellation of an in-flight read. These simulate local storage and clients; target Appwrite, scanner, real browser/device and production acceptance remain open.

Full CRM verifier passed typecheck, tests and build; native typecheck/lint and 160 tests passed. Native `fa29fd0` is local only. External acceptance remains pending.
