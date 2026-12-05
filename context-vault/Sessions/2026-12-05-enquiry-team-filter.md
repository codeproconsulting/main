# CRM-FILTER-03 — enquiry team filter

Implement the approved team filter for enquiry lists across web and native. Inspect current team directory and team-scoped permissions first. Do not widen restricted staff access. Target, deployment and physical-device acceptance remain separate.

The global-management team filter is connected to web/native and preserves existing search and pagination. Restricted roles cannot supply an arbitrary team. The directory is bounded to 100 teams, including inactive entries; synthetic service/API/UI tests pass. Target query, browser and device acceptance remain pending.
