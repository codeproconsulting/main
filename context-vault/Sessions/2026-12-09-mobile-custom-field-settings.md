# Native custom-field settings

A separately gated manager-only mobile API reuses the web custom-field definition service for listing, creating, editing, archiving and restoring fields. The native screen supports text, number and single-choice definitions, visibility and required stages. Existing service checks and versioned, audited writes apply; uncertain outcomes freeze the native form for operator review. Synthetic API access/validation and rendered mobile interaction checks pass. Target schema, actual device/background behavior and coordinated release remain pending. No production change was made. [[../Feature Ledger]]

Local checkpoint: CRM typecheck, full tests and build passed. Native typecheck, lint and 298 tests passed; two focused create/edit and stale-confirmation interactions passed afterward. Target schema, actual role changes during active device use and release acceptance remain pending.
