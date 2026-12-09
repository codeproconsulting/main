# Counselor personal consultations

CONSULT-PERSONAL-01 stages a web/native list of consultations credited to a counselor whose enquiries remain assigned to them. It filters destination/date, uses a scoped cursor and rechecks current staff and lead ownership, including a final bounded check under the staff-access lock. The scan stops after 5,000 records per request and reports incomplete results; historical records for reassigned enquiries remain hidden. [[../06 Deployment]]

The feature defaults off. Synthetic multi-page, foreign-owner, forged-filter, revoked-access, API and native interaction checks pass; Appwrite index/cursor, concurrent reassignment, device and release acceptance remain pending. [[../Feature Ledger]]

CRM typecheck/tests/build and native typecheck/lint/257 tests passed, including a synthetic reassignment during page loading. Native `9809fdb` is local only; target, real-device and release checks remain pending.
