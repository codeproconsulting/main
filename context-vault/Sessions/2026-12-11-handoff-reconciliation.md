---
tags: [session, continuation]
---
# Enquiry handoff reconciliation

## Scope and evidence

The implementation plan requires pending/completed states and reconciliation for multi-record assignment. `updateLead` records a pending activity, transfers open and pending-recurring tasks, all linked applications and appointments, then saves the lead and completes the activity. An interruption can leave linked owners ahead of the lead. `UnconfirmedMutation` retains the lead, staff and calendar locks, so an ordinary in-app retry cannot safely acquire them. Legitimate delegated tasks can also differ from the lead owner; owner mismatch alone is not proof of a failed handoff.

## Next implementation

Build a separately gated global-manager inspection of a specific pending handoff using its audit identity and current lead version, with bounded linked-record scans and explicit partial-result reporting. Distinguish legitimate delegation and pre-existing differences from evidence of this specific attempted transfer. Then design supervised recovery only after an operator has proved the original writer and delayed requests are drained; never bypass or delete retained locks from an ordinary client action. Validate the intended owner, calendar conflicts, current actor, lead version, linked-record versions and audit state under coordinated locks. Preserve a reasoned audit and fail closed on ambiguous writes. Provide web and native inspection and recovery only where these safeguards can be met. No target data, retained locks, import or infrastructure changed in this review.

## Read-only web inspection staged

A default-off `CRM_HANDOFF_INSPECTION_ENABLED` source gate adds a global-manager web page and lead-page link. An operator supplies a pending audit ID. The server validates the audit belongs to the enquiry and describes an owner change, rechecks actor, lead and audit after scanning up to 100 records per linked collection, counts eligible follow-ups separately from delegated ones, and explicitly reports truncated scans. Results are a non-atomic live observation, not evidence that a writer has drained; no lock, audit or customer record is changed. Synthetic tests cover permission, gate, changed lead, unrelated/completed audit, delegation and truncation. Mobile inspection, audit discovery, target/query acceptance and supervised recovery are not implemented. No deployment or activation occurred.

The CRM session verifier passed typecheck, full tests and build after staging the inspection route. Feature acceptance remains pending.

## Audit discovery and native inspection

The web view now scans enquiry activity in pages of at most 100 to discover pending owner-change audits and flags unclassifiable pending updates. A separately gated mobile endpoint and native manager component reuse the same discovery and inspection service; access is rechecked and the native view unmounts with the activity section. The lists and counts remain live, bounded observations, not proof of writer quiescence or exact write outcomes. Both server and mobile gates default off. Five synthetic service tests, two native interaction tests, CRM verifier (typecheck/tests/build), and native typecheck/lint/403 tests passed. The new mobile endpoint has not yet received a dedicated HTTP gate/scope test; target queries, real browser/device, audit pagination under concurrent writes, deployment and OTA remain unverified. Supervised recovery and safe retained-lock procedures remain unimplemented.

## Mobile HTTP and record evidence

The actual mobile HTTP route now has synthetic checks for both gates, global manager access, counselor/team-manager denial, unrelated audit binding and no-store responses. Web and native inspection show expandable bounded record IDs, owners, versions, statuses and classifications to help an operator investigate; data remains a non-atomic live observation and delegated follow-ups remain distinct. Five service tests, the mobile HTTP suite, two native UI tests, native typecheck/lint and CRM verifier typecheck/tests/build passed. The UI detail expansion, actual target pagination/load, cross-process mutation, real browser/device and supervised recovery are still unverified. No locks or target records were touched.

## Inspection display and recovery constraints

Native inspection now clears prior results before loading a different audit and identifies the selected audit. Synthetic component checks cover record disclosure, access denial and ignoring a late denial after unmount; a synthetic web render checks record disclosure and the non-atomic warning. Native typecheck/lint, focused tests and the full 403-test suite passed before the additional lifecycle-only test; that focused lifecycle test also passed. CRM verifier passed typecheck/tests/build. Existing persistent locks carry independently generated owners and Appwrite deletion is not conditional, so an operator must establish exclusive maintenance and drained writers before any targeted lock action. The existing audit does not record a complete pre-handoff linked-record manifest; differing current owners alone do not establish which update occurred. Automated recovery remains unimplemented rather than guessing.

## Staged operator-selected linked-record repair

`scripts/handoff-repair.mjs` adds a default-off operator CLI for explicitly reviewed non-delegated open/pending-recurring tasks and applications only. The private plan pins pending audit, enquiry owner/version and each selected record owner/version/status. It requires explicit stopped-and-drained and exclusive-maintenance attestations, verifies audit/lead and selected records before writes and again per write, syncs a private owner-only journal, stops on uncertain outcomes, and never releases locks, changes the lead/audit, modifies appointments or claims full handoff completion. The original audit has no full pre-handoff manifest; an operator must independently decide which selected changes are correct. Initial eight synthetic tests cover success, attestation, stale lead/record/audit, delegation, rejected appointment/unknown owner, journal failure and lost acknowledgment. The tool has not been run against a target. Actual quiescence, target writes, journal crash behavior, calendar review, lock ownership, internal CRM audit integration and operational acceptance remain pending. [[../06 Deployment]]

Final synthetic checkpoint: nine targeted repair tests and CRM verifier typecheck/tests/build passed after the final source changes. Delegation checks include incomplete delegation metadata; the lead must match the exact audit-before or audit-after owner and version. The operator journal is private local evidence, not an Appwrite activity; internal CRM audit integration is still pending. No target request was made.

## CRM audit integration staged

Each selected repair now creates a deterministic pending CRM activity before its record write and confirms that activity only after the record is re-read. It also retains the fsynced private journal. Duplicate, lost or unconfirmed audit acknowledgements stop the operation; no automatic retry is attempted. Activities use the explicit system-repair actor and are restricted to global managers in projected enquiry timelines; this label does not authenticate the human operator, whose authorization evidence must be retained separately. Synthetic tests cover missing attestations, duplicate audit, lost audit creation/completion acknowledgments, lost record acknowledgement and scope/privacy. Target activity schema, real lost acknowledgements, crash recovery, operator attribution, appointments and lock reconciliation remain pending; no target writes or deployment occurred.

CRM audit integration checkpoint: 13 targeted repair tests and the synthetic mobile HTTP privacy test pass, including audit-create/completion ambiguity, duplicate audit rejection, gate attestations and counselor exclusion. CRM verifier passed typecheck, full tests and build. The system actor label is intentionally not a claim of human authentication. Real Appwrite activity creation/permissions, crash and lost-ack reconciliation, operator identity, calendar/appointment handling and targeted lock recovery remain open.
