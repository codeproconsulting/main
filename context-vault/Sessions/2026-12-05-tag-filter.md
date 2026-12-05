# CRM-TAGS-FILTER-01 — enquiry tag filtering

Approved remaining work from [[Feature Ledger]]: implement complete scoped, paginated filtering by tag in web and native. Current `lead_tag_sets` stores an entire tag list as JSON, so filtering only loaded rows would be incomplete. A queryable membership model needs a safe consistency and backfill strategy before exposing it. No source, schema, deployment or customer data changed.

MOB-OFFLINE-01 remains staged, not complete; see [[2026-12-05-offline-followup]]. Real Router, target schema and physical-device acceptance remain open.

Source now includes deterministic case-insensitive membership IDs and a validated add/remove diff helper. A focused synthetic test covers stable IDs, change sets and invalid inputs; CRM typecheck, tests and build pass. Helper is not wired into tag writes or queries; schema, backfill, synchronization and both interfaces remain.

Added source-only `lead_tag_memberships` schema and isolated idempotent active/inactive membership writes. Synthetic test covers retries, deletion/reactivation and lost acknowledgment. The helper must run under the enquiry lock and treats errors as unconfirmed; it is not yet called by tag writes or backfill. CRM typecheck/tests/build pass. No target schema applied.

Tag changes now optionally synchronize membership under existing locks; a management-only single-enquiry reconciliation routine repairs the index from stored tags. Synthetic tests include authorization, stale membership and uncertain indexing; CRM verifier passed. Batch backfill, readiness gate, queries and clients remain unimplemented.

Added management-only cursor-page backfill for 25 tag sets; retries repeat a page and return the next cursor only on full success. Synthetic 27-row, authorization, retry and malformed-source checks pass; CRM verifier passed. Progress persistence, readiness, concurrent rollout proof and operator interface remain unimplemented.

Staged private progress schema and serialized management-only page advancement. Synthetic tests cover 27-row resume, unauthorized access and lost progress acknowledgement. Scan completion is not readiness; completeness verification, cross-process activation, operator UI, target checks and clients remain. CRM verifier passed.

Added a default-off management-only web page for backfill progress and page advancement. Synthetic service checks verify role scope, status and rejection of an invalid ready state; CRM verifier passes. Browser acceptance, completeness gate, search and native controls remain open.

Staged read-only verification of active membership IDs against each authoritative tag set, including 25-item source pages. Synthetic tests cover missing/stale, scope and pagination; CRM verifier passes. Verification does not detect orphan membership records, persist results, or establish readiness.

Staged reverse active-membership scan and separately persisted two-pass verification counts. Synthetic checks cover missing sources, role restrictions and two-phase progress; CRM verifier passes. Verification evidence is not readiness; reset/reconciliation, UI, concurrent deployment guarantees and target checks remain.

The management page now exposes verification progress and aggregate discrepancy counts, and allows an audited restart after completion. Synthetic status, authorization and restart tests plus CRM verifier pass. Browser acceptance, actionable repair, readiness and clients remain open.

Added management page controls to check and reconcile a known enquiry reference using the existing audited locked service; verification must be restarted after repair. CRM verifier passes. The page is not browser-tested and aggregate counts do not identify affected references; orphan repair and readiness remain open.

Added management-only paged discrepancy references and explicit orphan retirement with authorization, audit and current-source checks under locks. Synthetic tests cover findings and rejection of still-needed memberships; CRM verifier passes. Browser/target, readiness and filter clients remain open.

Added management-only audited activation requiring explicit confirmation, completed clean backfill and verification, plus a default-off read guard. Restart clears readiness under staff access lock. Synthetic checks cover disabled, unverified, discrepancy, activation and restart states; CRM verifier passes. No callers or UI exist. Process-wide writer consistency and retained-lock behavior remain release prerequisites.

Added exact indexed tag filtering to scoped enquiry queries, web and native; the admin page stages explicit activation. Synthetic tests cover counselor/restricted-team scope, combined destination/service, 120 memberships, pagination and Unicode; native typecheck/lint/130 tests and CRM verifier pass. Query scans all matching memberships, materializes results and holds staffAccessLock; target query, high-cardinality load, retained-lock, dedicated web/API/browser/device and release acceptance remain pending. Native 17760c8 local only.

Connected synthetic web loader/form and mobile API tests cover unready gating, capability response, tag preservation and counselor scoping. Fixed empty-membership queries bypassing standard filter validation; synthetic restricted-team and revoked-staff checks pass. CRM verifier passed. Actual Appwrite, concurrency/load and browser/device remain open.

Replaced the single full-scan staff lock with per-batch locks and a tag-index epoch incremented by membership changes and activation. Read aborts on index/scope changes and rechecks returned leads under lock. Synthetic index-change, reassignment and uncertain epoch acknowledgement tests plus CRM verifier pass. Full match materialization and total scan remain; target performance and production retained-lock acceptance are unverified.

Added production-mode synthetic retained-lock check for an uncertain epoch write and scope/revocation race checks. Changed result retention to at most requested page boundary plus one batch, while scanning all memberships for total. More than 1,000 synthetic matches and CRM verifier pass; synthetic timing is not target performance evidence.
