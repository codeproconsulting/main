# Offline manual enquiry preparation

MOB-MANUAL-DRAFT-01 extends the account-bound encrypted manual enquiry draft to allow one prepared offline form from a recent workspace. Source is staged behind `CRM_OFFLINE_MANUAL_LEAD_ENABLED`; the form token is reserved once before writing a draft. A crash or failed draft write after reservation may consume the token, requiring an online refresh. The draft must be explicitly submitted online, where current authorization and validation apply; this is not background synchronization or a multi-enquiry queue. [[../06 Deployment]]

Focused synthetic server, storage and native interaction checks are in progress. Target, physical-device, process-death and coordinated API/native release acceptance remain pending. [[../Feature Ledger]]

Focused server and native storage, failure and interaction checks pass; CRM verifier passed typecheck/tests/build, and native typecheck, lint and 254 tests passed. Native commit `cbbdf2e` remains local only. Reservation can consume a form on an interrupted storage write; no data is submitted offline. Target, actual process-death, device and release acceptance remain open.
