# Administrator CSV review and self-service import

MIG-CSV-SELF-SERVICE-01 begins the requested later CSV import workflow. Source stages a default-off owner/admin web/native review that accepts a bounded CSV, inspects columns and selected status/counselor values, validates the existing Espo mapping and permits a private mapping download/share. The screen performs no target reads or writes and does not store the source server-side; proxy buffering and the mobile app's temporary cache copy need operational handling. [[../06 Deployment]]

This is not a self-service import yet. Remaining implementation includes durable private source and journal storage, explicit target preflight, coordinated create-only execution, progress, role revalidation, uncertain-write recovery and final reconciliation. The current active import remains a separate operator process; do not start another. Target, proxy/load, device and release acceptance remain pending. [[../Feature Ledger]]

Source verification: CRM session verifier passed typecheck, tests and build; native typecheck, lint and 271 tests passed. Mobile commit `61e6b8c` is local only. Browser/device, target and deployment acceptance remain pending. The live import last reported 3,454 of 5,433 created without conflicts or uncertain writes.

Added optional default-off read-only target preflight through the existing import assessment, with aggregate counts in web/native. It is a live advisory scan, not a target snapshot or authorization to import. Target capacity, client and deployment acceptance remain pending.

Preflight verification: synthetic gated target read and web/native interaction checks passed; CRM session verifier passed typecheck, tests and build; native typecheck, lint, 271 tests and updated focused interaction passed. Native commit `faa2eca` remains local. Import last observed 3,600 of 5,433 created with no conflicts or uncertain writes.

Added a default-off private staging job behind fresh target preflight for web/native. It saves source and mapping in a service-owned private external directory and checks hashes when loading. Staging does not start an import. Execution, progress, recovery, deletion and retention remain outstanding.

Staging verification: gated service, private file integrity, web/native interaction tests passed; CRM session verifier passed typecheck, tests and build. Native typecheck, lint, 271 tests and updated focused interaction passed; mobile commit `7a3e770` is local only. Import last observed 3,757 of 5,433 created without conflicts or uncertain writes.

Added a disabled operator-only job worker: durable journal and aggregate progress, local exclusive lock, existing target source/lead/staff locks, admin revalidation and fail-closed uncertain writes. Web/native display last recorded job progress. No worker was run on the real target. Local locking is not multi-host coordination; operator recovery, client-triggered execution and retention remain outstanding.

Worker verification: synthetic complete, uncertain write, denied/revoked administrator, malformed progress and single-run checks passed; service and web/native interaction checks passed. CRM verifier passed typecheck, tests and build; native typecheck, lint, 271 tests and updated focused interaction passed. Mobile `04ef649` local only. Import last observed 3,973 of 5,433 created without conflicts or uncertain writes.

Connected explicit web/native creator approval to a hash-bound request after fresh preflight; the disabled operator scheduler processes one queued job per cycle and will not retry started jobs. No scheduler or new importer was activated. Recovery tooling, retention, multi-host coordination and external acceptance remain outstanding.

Request/queue verification: synthetic confirmation, role denial, target preflight, marker integrity, concurrent workers, single-run and web/native interactions passed. CRM verifier passed typecheck, tests and build; native typecheck, lint, 271 tests and updated focused interaction passed. Mobile `77e9010` local only. Import last observed 4,236 of 5,433 created without conflicts or uncertain writes.

Added gated creator-only aggregate target comparison and confirmed deletion of never-requested jobs. Request publication and deletion share an exclusive operation lock; requested/started evidence cannot be deleted. Automatic recovery, completed-job retention and real target/device acceptance remain pending.

Recovery/cleanup verification: synthetic complete import and reconciliation, authorization, partial/tampered state, request/deletion races and web/native interaction checks passed. CRM verifier passed typecheck, tests and build; native typecheck, lint, 271 tests and updated focused interaction passed. Mobile `e5e10a0` local only. Import last observed 4,436 of 5,433 created without conflicts or uncertain writes.

Added gated creator-only inspection of a staged job journal, pending target record, target lock ownership and local lock presence. It returns aggregate evidence only, is not proof of worker stoppage and never releases locks. Actual recovery and completed-job retention are still outstanding.

Recovery inspection checks: synthetic journal, uncertain write, target locks, authorization and web/native interaction passed. CRM verifier passed typecheck, tests and build; native typecheck, lint and 271 tests passed. Mobile `65d517f` local only. User paused the live import: PID 60216 suspended, exec session 15117; last report 4,600/5,433 created without reported conflict or uncertainty. There was no record-boundary pause marker, so an in-flight request may require reconciliation. Do not resume without the user; resume only the same process and inspect its outcome.

User requested import resumption. The suspended process exited with an error after resuming; journal inspection found 4,611 confirmed, one pending confirmed and matching the target; its importer and lead locks remain, staff lock absent. A read-only full reconciliation started in exec session 83572. Do not retry or release locks until delayed requests are ruled out and recovery is reconciled.

After the user requested resumption, the former suspended importer exited. Read-only reconciliation completed: 5,433 rows, 4,611 matched, 822 missing, zero identity conflicts or detected owner, stage or other changes. The journal reports a pending confirmed record matching target and retained importer/lead locks. No retries or lock releases have been performed; delayed-request quiescence remains unverified. Added a synthetic-tested read-only recovery evidence report for supervised use.

Recovery evidence verification: synthetic full journal inspection and target reconciliation passed, including private report permissions and duplicate-file refusal. CRM session verifier passed typecheck, tests and build. No additional live target writes or lock mutations were performed.

Added explicit creator-confirmed completed-job source retirement on web/native, guarded by local worker/job locks, journal validation and an all-matched unchanged live comparison. It keeps journal, progress and hash-bound audit evidence. A crash after intent retains locks and reports retention pending; recovery and multi-host acceptance remain pending. This does not touch the interrupted live Espo run.

Completed-job retention verification: synthetic completed import, full target reconciliation, role/revocation, mismatched target, busy lock and interrupted removal checks passed; web/native confirmation interactions passed. CRM verifier passed typecheck, tests and build; native typecheck, lint and 272 tests passed. Mobile `487a178` local only. Original stopped Espo import and retained locks remain unchanged.

Added default-off web/native inspection and explicitly attested recovery for new tokenized interrupted retention. It verifies journal, remaining file hashes and both lock owners, retains audit evidence and refuses legacy or changed evidence. It cannot establish process/network quiescence; no original Espo locks were modified.

Tokenized retention recovery verification: synthetic successful supervised recovery, refusal of missing/changed/legacy evidence and revoked access, plus web/native confirmation interactions passed. CRM verifier passed typecheck, tests and build; native typecheck, lint and 273 tests passed. Mobile `8dd0cf0` local only. The original stopped Espo import and its locks were not changed.

Added default-off operator tooling for the narrow confirmed-and-matching pending-write case. It requires explicit stopped/drained and exclusive-maintenance attestations, rechecks lock ownership, and records private audit events; it does not restart import. No live locks were touched. Lock deletion is not conditional; target acceptance and proof of quiescence remain outstanding.

Confirmed-write recovery verification: synthetic matching pending record, foreign lock, mismatched target, audit failure, ambiguous deletion, confirmation gates and private exclusive audit checks passed. CRM session verifier passed typecheck, tests and build. No live recovery or lock deletion was performed.

Extended the default-off operator recovery command to eligible begin/intent phases only with a separate explicit acknowledgement; confirmed-only remains the default. Added clear web/native evidence assessment. The original live import remains stopped and no locks were touched.

Unconfirmed recovery verification: synthetic begin/intent matching/absent targets, required extra acknowledgement, confirmed-absent refusal, foreign locks and web/native assessment checks passed. CRM verifier passed typecheck, tests and build; native typecheck, lint, 273 tests and updated focused interaction passed. Mobile `22dfbc9` local only. No live recovery or lock deletion performed.
