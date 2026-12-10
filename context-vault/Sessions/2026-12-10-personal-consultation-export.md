# Counselor consultation summary export

A counselor can download a destination-count CSV on web or confirm a CSV text share on native. The separately gated export checks current role and enquiry ownership, refuses incomplete results, records an audit request, repeats the bounded scan and rejects detected changes. CSV cells are formula escaped. The report is a live, non-atomic view; two scans cannot prevent changes after the last check.

Synthetic tests cover authorization, audit failure, partial scans, changed assignment, CSV escaping, web visibility, mobile confirmation and account changes. CRM typecheck/tests/build and native typecheck/lint/333 tests plus a focused final native test passed. Target query/load and staff-lock duration, browser/phone release acceptance, deployment and OTA remain pending. Original Espo import state was not changed.
