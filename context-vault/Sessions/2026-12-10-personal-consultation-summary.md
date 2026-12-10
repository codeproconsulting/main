# Counselor consultation destination summary

A counselor can request a breakdown by destination for consultations credited to them and linked to enquiries currently assigned to them. The default-off shared service reuses scoped pagination, rechecks current staff and ownership, caps the result at 20 pages and discloses incomplete scans. Counts are a live view, not a historical ownership snapshot. Web and native expose the same filters.

Synthetic service and mobile API checks cover scope, multiple pages and the flag. Native typecheck/lint, focused component checks and 327 tests passed; CRM typecheck, tests and build passed. Target load/index, real browser/phone and release acceptance remain pending. Original Espo import state was not touched.

Synthetic 501-record and mid-scan reassignment checks confirm partial reporting and exclusion of no-longer-owned enquiries. A static web render checks destination, applied filter and partial disclosure. CRM verifier passed typecheck, full tests and build. Target and device acceptance remain pending.

The initial 500-visible-record implementation was replaced by a direct bounded batch scan of up to 5,000 candidate consultations. Ownership is checked during the scan and rechecked under the staff lock; 5,001 synthetic candidates produce an explicitly partial count. Full CRM typecheck/tests/build pass. Target query/index performance and lock duration remain unverified.
