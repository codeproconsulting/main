# CASE-PARTNER-01 — university and partner directory

The approved CRM plan section 9 calls for university/partner directories and entry requirements as the operational application module expands. Build a private staff directory with management-maintained, versioned entries and scoped web/native discovery for application work. Preserve existing free-form application records and avoid treating directory references as verified external information.

## Starting point

Not implemented. First inspect existing application create/edit routes, mobile application forms, scoped staff rules, collection/schema patterns, and handoff and duplicate-move workflows. Design additive linking so existing records continue to work and directory edits cannot silently rewrite historical application data.

## Acceptance to implement

- Authorized managers maintain entries and entry-requirement notes with safe versions, audit and recovery.
- Staff find active entries in both web and native application workflows with current scope and explicit selection.
- Legacy/free-form applications remain usable; access revocation, stale edits, pagination and unclear writes fail safely.

Schema provisioning, target acceptance, physical-device testing and deployment remain separate and deferred.

## Connected source checkpoint

A default-off private paged directory stages manager-maintained versioned university/partner entries, destination and free-text requirements. Web staff browse the directory and can prefill a new lead-linked application. Native staff browse within application creation and choose an entry; institution and destination are copied as editable snapshots, so old records and later directory edits remain independent. Mobile discovery rechecks lead scope and hides directory results after backgrounding. An uncertain directory write retains directory and staff locks. Source-only Appwrite schema and active index are documented in `deploy/CRM-DEPLOYMENT.md`.

Synthetic tests cover manager/staff access, active filtering, stale edits, revoked managers, retained locks, web selection, mobile API scope and native snapshot selection. Target index/cursor behavior, dedicated race checks, actual browser/device and rollout remain pending.

CRM verifier passed typecheck, tests and build; native typecheck/lint and 156 tests pass. Native `f834671` is local only.

## Search and access checks

Web and native now stage name search with a source-defined full-text index, a three-character minimum and preserved cursor filters. Synthetic tests cover active filtering, two-page discovery, staff deactivation while a directory query runs, mobile enquiry reassignment, web management create/edit/stale version, application snapshot persistence and native background response cancellation. Search/index behavior on the actual Appwrite version and real browser/device acceptance remain pending.

CRM typecheck, tests and build passed; native typecheck/lint and 157 tests passed. Native `11dfb15` is local only. Selection remains a text snapshot, not a persistent directory link. Target, browser/device and release acceptance remain open.
