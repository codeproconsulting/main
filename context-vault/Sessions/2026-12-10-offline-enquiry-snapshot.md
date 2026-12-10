# Offline enquiry snapshot

Status: native source implemented and synthetically tested; physical-device and target acceptance pending. Mobile commit `904eb0c` is local only.

Staff may select one enquiry, confirm disclosure, and save a minimized read-only contact and status snapshot after a fresh scoped server load. Secure storage is bound to the staff identity and origin; display expires after at most one hour and no later than the session. Explicit removal, sign-out, session expiry, access denial and workspace removal request cleanup. Reassignment cannot be checked offline. Expired encrypted bytes can remain until cleanup, so the UI offers deletion rather than claiming automatic erasure. Existing offline edit queues remain separate.

Synthetic tests cover storage minimization, identity and expiry, replacement failure, confirmation, fresh server access and leaving before an in-flight load returns. Native typecheck and lint passed; the full native suite passed 340 tests before the final cleanup wiring, followed by focused tests after that change. Device, target, deployment and OTA acceptance have not been performed. Continue independent approved mobile and finance features; original Espo import still requires Hermes verification of drained writers and exclusive maintenance.
