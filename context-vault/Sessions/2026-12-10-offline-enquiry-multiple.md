# Multiple offline enquiry snapshots

Status: native source implemented and synthetically tested; target, device and release acceptance pending. Native commit `64fa46e` remains local.

The opt-in read-only snapshot workflow now holds up to five selected enquiries, each in secure storage. A fresh scoped read precedes saving; an existing ID is updated, a sixth distinct snapshot is refused, and staff can remove an individual snapshot or explicitly remove all. Unknown stored data is not silently replaced; an expired snapshot owned by the same account may be reused. The earlier single-snapshot format is readable. Each snapshot remains bound to account and origin and display expires no later than one hour or the session; expired encrypted bytes can persist until cleanup, and access reassignment cannot be checked offline. Offline edit queues are separate.

Native typecheck/lint and the full 341-test suite passed; focused six tests passed after adding corrupted-slot coverage. CRM session verifier typecheck, tests and build passed. No target, actual Router/device, deployment or OTA acceptance occurred. The earlier single-snapshot checkpoint is historical and superseded by this session. [[2026-12-10-offline-enquiry-snapshot]]

Continue remaining approved mobile and finance work. Espo import recovery remains dependent on Hermes verifying drained writers and exclusive maintenance.
