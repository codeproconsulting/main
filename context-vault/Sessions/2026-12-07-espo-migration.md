# EspoCRM lead migration

MIG-ESPO-01 is the user’s urgent priority. The user reports more than 4,000 Espo leads, but no export or field mapping has been supplied. Build safe private dry-run, reviewed mapping, idempotent import and reconciliation; do not write to production or treat a CSV as including related activities or attachments. [[Session Wall]]

Implemented bounded local CSV review, explicit mapping validation and an in-memory planner with synthetic tests. No customer export or Appwrite target was accessed. Next: implement idempotent import and reconciliation; validate the real export privately.

Read-only target comparison added for occupied IDs, indexed contact matches and active mapped staff. Synthetic checks pass; historical unindexed data, concurrent changes and real target remain unverified. Actual import remains unimplemented.


Source export review shows 5,433 rows and nine unmatched source owners. User requested import; owner/status choices are pending. A create-only engine passes synthetic tests but has no production adapter, durable intent or reconciliation. No target writes were performed.


User requested exact Espo status options and new counselor accounts with credentials supplied privately. Source staff email addresses are not present in the lead export; request a private staff export. Eleven additional status values staged; report/routing closure semantics and target performance remain to verify. No accounts created.


User requested username sign-in instead of staff email. Default-off web/native-compatible username translation and source status choices staged. Username account provisioning, secure credential delivery, recovery and production rollout are unverified.


Nine user-provided staff email addresses were used to provision counselor identities and staff profiles. Credentials are stored outside the repository in a private local file. Aggregate source review: 5,433 ready records, no missing source identity or unmapped owner/status; repeated source contacts need explicit handling. No lead writes or login verification performed.


Target scan completed: 5,433 mapped rows, zero indexed target contact matches, occupied IDs or invalid owners. It is not a snapshot. Same-batch duplicate support, local intent journal and original field display staged; production adapter, consent mapping, distributed coordination and recovery remain pending.

Create-only Appwrite adapter staged with bounded contact-query validation and synthetic tests; no production command or target write acceptance. Initial general verification failed on an inferred UI type and was corrected; verification must be rerun.

The exported opt-out and invalid indicators were blank throughout; this does not establish consent. General verification passed typecheck, tests and build after fixing a UI type error. No production import has occurred.


Added staged default-read-only import command, source-scoped Appwrite importer lock and aggregate reconciliation. Synthetic tests cover uncertain writes, collision checks and changed records. Other intake writers do not share the lock; target and recovery acceptance remain open. No customer leads imported.


All nine new accounts authenticated against Appwrite and had active counselor profiles; temporary sessions were revoked. CRM UI login remains unverified. Import-date labeling is staged for web and native; the source timestamp remains unchanged.


Disposable local HTTP acceptance covers distinct source leads sharing contact, later edits and lost acknowledgements. Read-only journal inspection validates source/mapping bindings and reports pending state. Locally all 5,433 rows fit the payload bound. Production writes and recovery remain pending.


Live counselor mobile API sign-in and workspace succeeded, but none of the eleven additional source statuses were advertised; the test session was revoked. This confirms status support is not yet live. Production deployment and lead import remain pending.


Read-only live target check reported zero leads and available required lead/lock attributes. Import preflight now performs bounded concurrent reads, while writes remain sequential and journaled. VPS checkout identity requested for compatible deployment planning.


Prepared a VPS operator handoff requiring the actual deployed checkout identity, focused release review and migration gates. The public main branch does not contain the CRM tree, so no release baseline has been assumed.


User supplied deployed detached commit 6456c0d and reported four dirty/untracked documentation paths. Prepared focused candidate e6417be based on that commit; local typecheck, 194 tests, build and scoped mobile status filter passed. Candidate pushed to codex/espo-compat, not deployed.


Staged per-record use of existing CRM lead and staff-access locks, with synthetic lost-ack coverage. Import remains sequential; public intake does not share these locks and must be coordinated. No live write or release.


Added bounded retries for definitive lock conflicts and safe stop on persistent contention; synthetic checks cover transient/persistent busy and unknown failures. Live target and deployment remain pending.


Added read-only aggregate source-export comparison, with synthetic tests and a self-comparison of the 5,433-row export. A fresh export and any changed-record handling remain pending; no target records changed.


The user requested descriptive branch names without the agent prefix. GitHub branches and local checkouts renamed to crm-workspace and espo-compat; the local mobile branch is mobile-staff. Added aggregate-only progress reporting to staged import, with unconfirmed writes excluded. No import or deployment.


Interrupted work resumed: journal now records run ownership and per-record begin before acquiring locks. Read-only inspection identifies pending phase and ownership of importer, lead and staff locks; local HTTP lost-ack test passes. No live import or automatic recovery.


Full live read-only importer preflight stopped before completing, without writes. A ten-row sample passed; a full diagnostic was started. Corrected the dry-run failure message to avoid implying that a journal necessarily exists.


Optimized read-only owner/contact checks to run concurrently per lead; write ordering and locks remain unchanged. Synthetic tests pass; the earlier diagnostic uses the prior loaded code and remains in progress.

Read-only full diagnostic command session 90613 was confirmed still running; poll that same handle if available rather than restarting on a timeout. It loaded the earlier importer code. No lead writes performed.


The original full diagnostic completed with 5,433 ready, zero conflicts and no writes. A bounded target scan/cache was added to reduce preflight time and detect legacy unindexed contacts; a new full live read-only preflight also returned 5,433 ready and zero conflicts. Live deployment, fresh export, actual import and reconciliation remain pending.
