# VPS handoff for Espo follow-ups

**30 December 2026.** The migration is authorised. The last successful source review covered a full Leads export with three numbered custom response columns. The Mac has the protected inputs and the previous interrupted journal. No live lead count can be inferred from the export, an older journal, the login page or a successful build.

Use [the current Hermes prompt](HERMES-ESPO-RELEASE-PROMPT.md) for VPS checks. Use [the all-fields catch-up runbook](ESPO-CATCHUP.md) on the authorised import host. Preserve the earlier migration journal and backup evidence. Never run competing writers.

## Release identity

Hermes verified connectivity and reported that the serving CRM differs from the newer release. The Mac independently verified the three migration collections, contact indexes and private document permissions by GET. It checked the schema for the older releases, including all 21 of their collections. Actual runtime identity, recovery assurance and writer isolation are separate.

The [preparation helper](../scripts/prepare-espo-candidate.mjs) takes an approved Git root and the exact full serving revision. With no third argument it only identifies the release. With an absent output path inside private scratch it extracts just the application allowlist and checks the final source against the tested manifest. It does not accept dirty application files as a new baseline. Check those separately on the server. It never provisions, promotes or touches the live directory. See [delivery boundaries](../deploy/DELIVERY.md).

| Exact clean source revision | Verified change | Local evidence |
| --- | --- | --- |
| `6456c0d87181c81d35532859c1f963ce4b34b601` | [Original CRM plus statuses and response history](../deploy/patches/espo-history-6456c0d8.patch) | Older application, 197 tests |
| `e6417beef8ab37f1dad3173f54b7885c95b743dc` | [Status-compatible CRM plus response history](../deploy/patches/espo-history-e6417bee.patch) | Identical application and tests to the preceding candidate |
| `67e9ae439b94329cce43150e9ba110e68a84dc28` | [History and current-page priority](../deploy/patches/espo-enquiry-lists-67e9ae43.patch) | Newer application, 1,223 tests |

The two earlier revisions contain a private runtime path. Do not check them out, publish a ref to them or archive the entire revision. The helper selects a single patch by commit, validates the patch checksum, and compares the materialised manifest before and after the change. All three outputs passed a frozen install with lifecycle scripts off, type checking and a build. Both resulting applications passed the scoped Staff client and four browser widths with fictional leads. The old list can use the updated Staff app without showing the optional count.

Keep a previously approved six-file follow-up release if it already serves the required detail correctly. Do not apply two patches together. For a different SHA, a locally edited application, a stale build, a failed check or an equivalent application under a different commit, confirm the exact runtime before choosing any release. Use a separate tested promotion for broader workspace features.

## Handoff order

1. Recheck Appwrite availability after recovery. Check public HTTPS and an authenticated read using the existing approved service. Return only aggregate status.
2. Identify the serving CRM and its rollback path. Verify a tested, compatible release including all Espo statuses, current and earlier text and role checks. Keep the public website and Ghost separate.
3. Agree on the short maintenance window for CRM/Appwrite writers. Confirm recovery evidence, stop and drain requests, coordinate the supervised historical recovery and issue one migration operator the all-clear. Do not stop Espo prematurely.
4. Only the migration operator reconciles and writes. All newer snapshots need the earlier checkpoints and completed receipts. Validate the final export with an agreed source cutoff. Reopen writers deliberately after comparing lead, follow-up, owner and status evidence. Keep source history available until accepted.

Do not depend on a webhook for the historical copy. See [ongoing sync](ESPO-ONGOING-SYNC.md) for the separate arrival reader.
