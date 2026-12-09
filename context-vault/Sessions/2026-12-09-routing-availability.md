# Availability-aware round-robin routing

CRM-ROUTING-AVAILABILITY-01 stages optional use of the counselor's recorded weekly schedule and leave in both manual and automatic round-robin routing. Missing or malformed schedules and malformed leave exclude the counselor; when nobody qualifies, automatic intake remains unassigned and is deferred for retry. Existing staff-access locking coordinates schedule changes and routing. Time is checked again when selecting a candidate. Manual assignment is unaffected. [[../06 Deployment]]

The switch is default off and requires availability settings. Staff see the routing behavior on web and native settings. Focused synthetic service, worker and API checks pass; target storage, timezone/load, lock behavior, browser/device and release acceptance remain pending. [[../Feature Ledger]]

Native disclosure is committed locally as `43931dc`; native typecheck, lint and 255 tests passed. No device, target or release action was performed.
