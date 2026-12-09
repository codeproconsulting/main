# Administrator CSV review and self-service import

MIG-CSV-SELF-SERVICE-01 begins the requested later CSV import workflow. Source stages a default-off owner/admin web/native review that accepts a bounded CSV, inspects columns and selected status/counselor values, validates the existing Espo mapping and permits a private mapping download/share. The screen performs no target reads or writes and does not store the source server-side; proxy buffering and the mobile app's temporary cache copy need operational handling. [[../06 Deployment]]

This is not a self-service import yet. Remaining implementation includes durable private source and journal storage, explicit target preflight, coordinated create-only execution, progress, role revalidation, uncertain-write recovery and final reconciliation. The current active import remains a separate operator process; do not start another. Target, proxy/load, device and release acceptance remain pending. [[../Feature Ledger]]

Source verification: CRM session verifier passed typecheck, tests and build; native typecheck, lint and 271 tests passed. Mobile commit `61e6b8c` is local only. Browser/device, target and deployment acceptance remain pending. The live import last reported 3,454 of 5,433 created without conflicts or uncertain writes.
