# Offline manual enquiry queue

MOB-MANUAL-QUEUE-01 stages up to five account-bound encrypted pending enquiries. A compatible workspace issues five one-use identifiers; a draft is frozen before queue transfer, and pending items are reviewed and synced explicitly while online. The dedicated endpoint checks assignment role under the existing staff lock and reuses idempotent creation. Lost responses retain the original immutable submission. If transfer is interrupted, a frozen draft and a pending copy may both remain; retry the same transfer and review pending entries. [[../06 Deployment]]

Focused synthetic storage, failure, lost-acknowledgement, role-change, API and interaction checks pass. Target Appwrite locks, real device/process-death, account transitions and coordinated rollout remain pending; both offline manual gates default off. [[../Feature Ledger]]

CRM typecheck/tests/build and native typecheck/lint/267 tests passed, including a connected frozen-draft transfer and lost-acknowledgement retry. Native `b6baa03` is local only. Device, real process-death, target and release acceptance remain pending.

Continuation fixed a blocking navigation issue after successfully queuing: the native form shows confirmation and waits for the busy guard to release before leaving. Synthetic interaction with the actual navigation guard passed; native typecheck, lint and 268 tests passed. Native `6a7987f` is local; target/device/release acceptance remains pending.
