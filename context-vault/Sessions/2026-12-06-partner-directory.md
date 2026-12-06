# CASE-PARTNER-01 — university and partner directory

The approved CRM plan section 9 calls for university/partner directories and entry requirements as the operational application module expands. Build a private staff directory with management-maintained, versioned entries and scoped web/native discovery for application work. Preserve existing free-form application records and avoid treating directory references as verified external information.

## Starting point

Not implemented. First inspect existing application create/edit routes, mobile application forms, scoped staff rules, collection/schema patterns, and handoff and duplicate-move workflows. Design additive linking so existing records continue to work and directory edits cannot silently rewrite historical application data.

## Acceptance to implement

- Authorized managers maintain entries and entry-requirement notes with safe versions, audit and recovery.
- Staff find active entries in both web and native application workflows with current scope and explicit selection.
- Legacy/free-form applications remain usable; access revocation, stale edits, pagination and unclear writes fail safely.

Schema provisioning, target acceptance, physical-device testing and deployment remain separate and deferred.
