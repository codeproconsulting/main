# CRM-INTAKE-ATTRIBUTION-01

Implemented source: four public enquiry forms offer an unchecked optional choice to include the current page's `utm_source`, `utm_medium` and `utm_campaign` labels. No campaign cookie, referrer or cross-page persistence is added. Values are bounded and validated at the server; opt-in is recorded with the enquiry. Scoped web detail and the existing native enquiry-detail API expose the labels. Existing enquiries are not backfilled.

The focused workspace test covers opt-in, invalid labels, ignored data, detail projection and same-reference retry conflicts; 27 workspace tests passed. Actual browser/native and target acceptance and deployment are pending. Aggregate attribution reporting remains unimplemented. Original Espo import and locks remain untouched; see [[2026-12-09-csv-review]].

Repository session verification passed typecheck, full tests and build. These checks do not constitute browser, native-device or production acceptance.

Campaign reporting source extends the existing bounded, scoped converted-stage cohort report and its audited aggregate CSV on web and native. It groups explicitly opted-in valid campaign names and treats missing, malformed and older attribution as not provided; the denominator includes all unmarked enquiries in each creation month. It is a current-stage snapshot, not historical conversion. Synthetic service/web checks passed (36 tests); native typecheck, lint, 278 tests and the updated focused interaction passed. Target load, browser/device and release acceptance remain pending.

CRM session verifier passed typecheck, full tests and build. Native source checkpoint `3eb6e51` is local only. Campaign reporting reads lead details in a bounded live scan; target load and schema behavior require verification before enablement.
