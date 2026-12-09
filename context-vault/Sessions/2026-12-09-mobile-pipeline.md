# MOB-PIPELINE-01

A native pipeline view uses the existing authenticated, scoped lead-list API with one selected stage and independent 25-record server pages. Staff can open an enquiry using the existing workspace. The client checks that the server echoes its requested stage, discards results on unmount/background and refreshes authorization on access denial. The stage count is a live query, not a snapshot; stages are not changed from this view. No new API, database schema or native dependency is required.

Focused synthetic interaction checks pass stage switching, pagination, selected-enquiry navigation and access denial; route mapping passes. Target pagination/index/load, real Android/iOS device and release acceptance remain pending. The original Espo import and retained locks were not changed. [[../Feature Ledger]]

Native typecheck, lint and 280 tests passed; native commit `da82a65` remains local. CRM verifier passed typecheck, full tests and build. No target or device acceptance has occurred.

Offline continuation: the native pipeline can display the account-bound encrypted workspace's saved enquiries grouped by their saved stage, explicitly marked partial and potentially stale. It only exposes saved edit, note and follow-up forms already authorized for the account and still valid; these use existing explicit review/synchronization workflows. No network requests are made by the offline pipeline. Focused synthetic interaction tests cover partial labels, stage selection and per-record action eligibility; actual process-death, device and target acceptance remain pending. The first focused fixture assumed the wrong alphabetical initial stage; corrected before passing.

Native typecheck, lint and 281 tests passed after adding a busy guard; commits `56c3ce0` and `39f38f2` remain local. CRM verifier passed typecheck, full tests and build. No target, process-death or device acceptance has occurred.
