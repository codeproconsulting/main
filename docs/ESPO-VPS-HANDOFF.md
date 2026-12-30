# VPS handoff for Espo follow-ups

**30 December 2026.** The migration is authorised. The last successful source review covered a full Leads export with three numbered custom response columns. The Mac has the protected inputs and the previous interrupted journal. No live lead count can be inferred from the export, an older journal, the login page or a successful build.

Use [the current Hermes prompt](HERMES-ESPO-RELEASE-PROMPT.md) for VPS checks. Use [the all-fields catch-up runbook](ESPO-CATCHUP.md) on the authorised import host. Preserve the earlier migration journal and backup evidence. Never run competing writers.

## Release identity

The focused [combined follow-up and list patch](../deploy/patches/espo-enquiry-lists-67e9ae43.patch) is prepared against the GitHub CRM release `67e9ae439b94329cce43150e9ba110e68a84dc28`. Hermes reports that the serving revision differs. Confirm its exact commit and any application changes before preparing a matching candidate. The historical detached checkout and status-only candidate were earlier observations. Neither is evidence of the current runtime. A signed source checkpoint on `crm-workspace` runs CI only. See [delivery boundaries](../deploy/DELIVERY.md).

The 16-file patch includes the earlier six-file change, the private response count on the current page, the Staff list and detail API, and synthetic checks. Apply only one candidate to its exact base. The earlier six-file release can serve the response detail without the optional list hint. It adds no database attributes, public routes, workers, credential changes, production data or mobile publication. Its SHA-256 is `35ed47673aebd766046e14450d4fb68c3dbe735cb3d04d733d3e6dfbc9e2110e`. A matching checksum alone does not authorise deployment. Use an isolated candidate built from the verified release. Keep any modified operating notes and the original rollback directory.

## Handoff order

1. Recheck Appwrite availability after recovery. Check public HTTPS and an authenticated read using the existing approved service. Return only aggregate status.
2. Identify the serving CRM and its rollback path. Verify a tested, compatible release including all Espo statuses, current and earlier text and role checks. Keep the public website and Ghost separate.
3. Agree on the short maintenance window for CRM/Appwrite writers. Confirm recovery evidence, stop and drain requests, coordinate the supervised historical recovery and issue one migration operator the all-clear. Do not stop Espo prematurely.
4. Only the migration operator reconciles and writes. All newer snapshots need the earlier checkpoints and completed receipts. Validate the final export with an agreed source cutoff. Reopen writers deliberately after comparing lead, follow-up, owner and status evidence. Keep source history available until accepted.

Do not depend on a webhook for the historical copy. See [ongoing sync](ESPO-ONGOING-SYNC.md) for the separate arrival reader.
