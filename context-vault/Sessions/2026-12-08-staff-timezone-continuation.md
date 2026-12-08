# Staff timezone continuation

The native next-action, stale appointment and follow-up assignment repair, and duplicate follow-up review screens now format displayed timestamps with the existing account-scoped timezone context. Existing UTC values, date inputs, and booking and report boundaries are unchanged. [[2026-12-07-staff-timezone]]

Focused synthetic interactions passed, including account formatter usage. Native typecheck and lint passed; the native suite passed 239 tests, followed by a separate passing duplicate-review interaction test added after the suite started. Native commit `58b928f` is local only. Real-device and target acceptance, coordinated deployment and OTA remain deferred.
