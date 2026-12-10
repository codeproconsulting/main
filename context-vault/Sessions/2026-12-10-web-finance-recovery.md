# Web expense recovery

Status: source implemented and synthetically tested; browser, target and production acceptance pending.

The owner expense form keeps its original submission ID and in-memory values after an uncertain response, disables changes and competing budget/void actions, and offers an owner-scoped status check or same-value retry. Matching and later-voided records can be confirmed; absent and conflicting outcomes stay locked. An absent result does not prove a late request cannot still complete. If original values are no longer present, retry and inspection are disabled. Unsaved or uncertain entry prompts before navigation or unload. Status responses use private no-store headers. This reuses the existing shared expense inspection service and adds no schema.

The in-memory form is not a durable backup: leaving, refresh, process loss or a browser without original values can require administrator investigation. Retained locks require reconciliation before retry. Real browser navigation, real Appwrite delayed-write behavior, deployed access and production rollout have not been verified.

Synthetic action tests cover uncertain 503, conflicts and all inspection outcomes. Component tests cover locked exact values, missing values, navigation warnings, competing budget action and clearing drafts. CRM session verifier passed typecheck, tests and build. No target data or import was changed. Continue approved mobile and finance source features; Espo recovery awaits Hermes writer-drain verification.

Follow-up: actual React Router memory-router tests now cover blocking and explicitly allowing a dirty-form departure, plus an uncertain submission followed by absent and matching status responses while preserving the original values. These are synthetic router tests, not a real browser or Appwrite delayed-write acceptance. The CRM session verifier again passed typecheck, tests and build.
