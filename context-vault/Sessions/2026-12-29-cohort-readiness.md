# Conversion, application cohorts and document readiness

[[../Session Wall|Session wall]] · [[../Feature Ledger|Feature ledger]]
## Implementation

[Operator guide](../../docs/LEAD-WORKSPACE.md#compare-conversion-applications-and-document-readiness) · [[../Web UI Redesign|W060–W062]] · [[../Design/Mobile Dashboard Execution|M027–M029]]

Web and Staff support 3, 6, 12 and 24 UTC creation months. The period follows the comparison action. Each record has one inclusion or exclusion. Campaigns and sources are independent groupings. Rates use the complete eligible base and education enrolment excludes unknown outcomes. Missing checklists remain unassessed. Superseded, malformed, future and expired evidence cannot satisfy a required category.

Staff rechecks period, totals, group counts and page identity. A late reply or confirmation cannot act on a different selection. Web and Staff export current versions only after the server rescan, access checks and audit. Earlier clients can still request the existing unversioned route. The version covers observable report values, not a transactional database snapshot.

## Acceptance evidence

- Web typecheck, 1,281 tests, production build and three preview suites passed. The isolated 33-enquiry fixture showed 8 of 29 currently converted, 26 with cases, 27 case stages and 1 enrolment from 28 known outcomes. A repeated selector returned 400 and the changed period returned 409. Team and counsellor checks used synthetic roles. The general layout suite measured 8,372 controls in 476 views.
- On the API 36 emulator, changing to six months restored 30 included and 26 with a case. The first checklist page showed 6 ready, 12 incomplete and 7 unassessed. Page two had one ready and one unassessed. Opening the second application and pressing Android Back highlighted the correct row. Cancelled the share prompt without sending a file.
- Staff `1e99a28` passed typecheck, lint, 757 tests, Android and iOS exports and Android preview 1.0.5 build 7 compatibility. The local review gallery now has 83 captures verified at four widths.
- [Prior workload correction](https://github.com/codeproconsulting/main/actions/runs/52464871671) passed identity, verification and isolated rehearsal. Release skipped. No operator staging checks, production change, APK, OTA, real record export or live activation in this checkpoint.
