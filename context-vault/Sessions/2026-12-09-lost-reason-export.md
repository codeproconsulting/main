# REPORT-LOST-EXPORT-01

The default-off aggregate lost-reason CSV export re-runs the scoped current-state report. It refuses scans that are truncated, capped or contain changed/inaccessible enquiries, omits free text and applicant details, writes an audit event, and rechecks manager/team access before returning. Web and native provide explicit export/share actions; the team-mode native path uses the existing restricted-manager gate. The report is a live scan, not a historical cohort or transactional snapshot.

Synthetic report tests cover complete team scope, data minimization, audit/revocation and 500-record cap; authenticated mobile team API and native sharing tests pass. The mobile API test initially left its synthetic audit fixture behind and was corrected before passing. Target/load, real browser/device and rollout acceptance remain pending. Espo import and locks were not modified. [[../Feature Ledger]]

The first CRM full run caught an outdated web loader test expectation; the test was updated and the complete verifier then passed typecheck, full tests and build. Native typecheck, lint and 284 tests passed; native commit `cf2eeeb` is local only. No target or device acceptance has occurred.
