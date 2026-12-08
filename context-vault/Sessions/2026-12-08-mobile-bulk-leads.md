# Mobile bulk enquiry updates

The approved bulk assignment and stage workflow now has a default-off manager-only mobile API and native selection/review screen. It reuses the CRM lead mutation policy for stage, priority and counselor changes, checks current staff access per item, and stops after uncertainty or lost access. Native review names the selected enquiries and reports individual outcomes. [[../Feature Ledger]]

Focused synthetic API, access-change and native confirmation/uncertainty checks pass. Target schema, partial-write recovery, actual device and release acceptance remain pending; do not enable the flag yet. [[../06 Deployment]]

The selector also searches by the existing enquiry name, email, phone or reference rules; search changes require clearing the current selection. Focused native search and authenticated API checks pass. [[../02 File Map]]

Local verification: CRM typecheck, tests and build passed; native typecheck/lint and the 245-test suite passed before the final closure-reason safeguard, followed by all five focused native interaction checks and another typecheck/lint pass. Native commit `f2a12ba` remains local. Search, version conflicts, lost staff access, confirmation and uncertain results are covered synthetically. Real Router/device, target permissions and partial-write reconciliation remain open. [[../06 Deployment]]
