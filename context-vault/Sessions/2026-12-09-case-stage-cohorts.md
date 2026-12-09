# REPORT-CASE-STAGE-COHORTS-01

The existing scoped application cohort source now counts current linked cases by valid case type and stage for each UTC enquiry creation month, with invalid types or stages grouped as unknown. One enquiry can have multiple cases; these are current case counts, not historical decisions or distinct enquiry counts. Web and native show the breakdown and the audited aggregate CSV includes it. The existing 10,000-record bounds, incomplete-scan labels and export refusal remain in effect.

Seven focused service/web tests passed, including scoped access, team reassignment, incomplete scans, safe aggregate export and unknown stages. Target load, actual browser/device and release acceptance remain pending. The Espo import and retained locks were not changed. [[../Feature Ledger]]

CRM verifier passed typecheck, full tests and build. Native typecheck, lint and 278 tests passed; native commit `7c254bc` is local only. These checks are not target or device acceptance.
