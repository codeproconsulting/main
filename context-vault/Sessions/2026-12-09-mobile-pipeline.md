# MOB-PIPELINE-01

A native pipeline view uses the existing authenticated, scoped lead-list API with one selected stage and independent 25-record server pages. Staff can open an enquiry using the existing workspace. The client checks that the server echoes its requested stage, discards results on unmount/background and refreshes authorization on access denial. The stage count is a live query, not a snapshot; stages are not changed from this view. No new API, database schema or native dependency is required.

Focused synthetic interaction checks pass stage switching, pagination, selected-enquiry navigation and access denial; route mapping passes. Target pagination/index/load, real Android/iOS device and release acceptance remain pending. The original Espo import and retained locks were not changed. [[../Feature Ledger]]

Native typecheck, lint and 280 tests passed; native commit `da82a65` remains local. CRM verifier passed typecheck, full tests and build. No target or device acceptance has occurred.
