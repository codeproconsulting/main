# VPS handoff for Espo follow-ups

**1 January 2027 · awaiting a fresh measurement.** Send [the fenced read-only command](HERMES-ESPO-REMEASURE.md) with its instructions. The initial check stopped at a shell syntax error before measuring the frozen release. The protected original verification record matched. Only a new measurement can establish the current candidate. The existing CRM continues to serve traffic and counsellors still use Espo. Fida manages Hostinger backups independently.

Hermes coordinates with Fida Ali as duty administrator. The Mac is the sole migration host. Use [the all-fields catch-up runbook](ESPO-CATCHUP.md) there. Keep exports, mapping, journals, lock markers, review values and recovery evidence private on that host.

## Release identity

Nginx, PM2 `proconsulting-crm` and the listener on loopback port 3001 identified `286c3663`. All 766 serving inputs matched. The original compiled release has no authoritative build manifest. Preserve that working release for immediate rollback and preserve `6456c0d8` with its four documentation changes.

Hermes reported a successful isolated build from the [pinned kit](https://github.com/codeproconsulting/main/blob/425f4c9211915136c550f4caac7bcb4ae888caa0/docs/HERMES-ESPO-RELEASE-PROMPT.md). The administrator accepted the signer and verified its signature and five files. The isolated builder passed type checking, 1,178 tests, compilation and synthetic web and Staff reads. The following are **candidate** fingerprints.

| Artifact | Expected SHA-256 |
| --- | --- |
| 767 source entries, listing | `94fb599221d8348437a2d4a2a68904c047bad20ca0324060ef2d9af86fd4d3b5` |
| Source content | `dc90e153c69e3d5b2cc934bafad139793a8c45e373dd3d7cba7bbf200ab80dab` |
| 357 compiled files | `3aa5d3792dce40ef0e08991d191bcf6209f55be9bc47db26d96d1821bbdd6a2d` |
| Verification record with its trailing newline | `e593d2cd7a9bd115b26d255407a861c771bc139fd05e062bfb3d67ecd726e2f2` |

The [preparation helper](../scripts/prepare-espo-candidate.mjs) measures source and compiled bytes. Preserve the separately frozen dependency tree and trusted runtime. The signed [builder](../scripts/stage-espo-reader.sh) and [synthetic reader checks](../scripts/check-espo-reader.mjs) have already run. No new checkout, controller, mirror or build is needed for this check. The workspace's migration reports, priority sorting and operator batch tools are separate from the frozen CRM. See [delivery boundaries](../deploy/DELIVERY.md).

## Supported input history

| Exact clean source revision | Verified change | Local evidence |
| --- | --- | --- |
| `286c36632482667c9e6022f6adf05ed7d3957288` | [Current serving source with correction history, stage aliases, notes, PKT scheduling and pinned dependency fixes](../deploy/patches/espo-reader-286c3663.patch) | 1,178 tests and both Staff client versions. This release omits the optional list priority control. |
| `6456c0d87181c81d35532859c1f963ce4b34b601` | [Original CRM plus statuses and response history](../deploy/patches/espo-history-6456c0d8.patch) | Older application, 197 tests |
| `e6417beef8ab37f1dad3173f54b7885c95b743dc` | [Status-compatible CRM plus response history](../deploy/patches/espo-history-e6417bee.patch) | Identical application and tests to the preceding candidate |
| `67e9ae439b94329cce43150e9ba110e68a84dc28` | [History and current-page priority](../deploy/patches/espo-enquiry-lists-67e9ae43.patch) | Newer application, 1,223 tests |

Historical trees may contain private runtime records. Never check out or publish an old tree, archive the entire revision or stack patches. The four accepted inputs produce three distinct source manifests. Each passed a frozen install with lifecycle scripts off, type checking and build. The approved fallback applies only to the exact clean source. Keep the independent VPS evidence outside the releases.

Use the current serving revision above. A different source, locally edited application, unrecognised runtime, evidence of a later patch or failed check requires re-evaluation. A controller installation, promotion, schema change, native distribution or import must be considered separately.

## Handoff order

1. **Remeasure only.** Hermes compares the frozen files to the original record and checks the current serving identity. On HOLD, preserve all evidence and return the stage and reason without sensitive details. On PASS, report readiness. Neither result permits a switch.
2. **CRM only, after explicit approval.** Follow the [promotion checklist](#crm-only-promotion-checklist). A working login alone does not prove which build is serving. Obtain acceptance of the compatible reader before migration.
3. **Separate writer coordination.** The 31 December proposal expired. A proposed 1 January 23:00–23:30 PKT slot would be 18:00–18:30 UTC. It requires fresh confirmation and expires unused if unconfirmed. Agree a new window when necessary. Inventory and drain writers on every host, including site intake, staff devices with queued offline changes, retries, scheduled jobs and import processes. Keep Espo available. Obtain explicit acknowledgements and application and queue evidence. A point-in-time count of zero connections is insufficient. Grant the Mac exclusive access for the agreed interval. Do not infer approval from the clock.
4. **Mac only.** Refresh the unfiltered all-fields export and keep the prior snapshots. Revalidate target, source, ownership, confirmed entry and original lock ownership. Only in verified exclusive maintenance, reconcile the original journal and matching locks, then review the new proposal. Run bounded supervised batches with a stop time that leaves readback and handback time. Keep a completed receipt for every batch. Never start a second importer or a retry after an uncertain response.
5. **Handback.** Agree on a final Espo editing cutoff before the final export. Require a zero-change comparison, count and permission checks, earlier and current responses, original statuses, notes, tasks, assignments and healthy services. If incomplete, keep Espo authoritative and protect partially imported records. Hermes and Fida explicitly decide how and when to resume each writer, monitor queued retries and release staff. A technical pause cannot authorise handback.

## CRM-only promotion checklist

This checklist applies after a fresh PASS and explicit authorisation from Fida for the exact frozen candidate. It carries no import, maintenance, Staff distribution or backup authority.

1. Confirm the serving listener, PM2 definition and rollback path still match the reviewed deployment. Keep all previous releases and private configuration. Use the approved promotion mechanism for a fresh, dedicated release path. Never copy files over a running release.
2. Preserve the approved frozen source, build and dependencies, remeasure on the destination before use and keep secrets separate. Stop on any change to those inputs or uncertainty about the runtime. No Git pull, package install or rebuild. Keep workers and scheduled writes disabled on the isolated instance. Use the established CRM host settings and a private spare loopback port for a preflight. Avoid concurrent writers.
3. With the existing forwarded HTTPS and host headers, require a private, uncached 200 on `/admin/login` and a 401 on an unauthenticated GET to `/admin/mobile/v1/workspace` with the existing Staff API enabled. Use [the deployment guide](../deploy/CRM-DEPLOYMENT.md) for routing. Never use preview logins on production. With an approved test session and designated records check current and earlier answers, one Converted status, note and PKT scheduling controls, list privacy and denial for another counsellor. If a role check cannot be performed, report it explicitly. Do not modify real leads to demonstrate a feature.
4. Switch only the existing CRM service. Preserve the public site, Ghost, Nginx routing, Appwrite, unrelated workers and Staff distribution. Confirm PM2, the active listener and served artifact identity, private login and API denial again through HTTPS. Confirm the site remains healthy. If verification fails, restore the previous CRM service and verify recovery. Report the served base plus measured candidate digest, checks, rollback readiness and unresolved items. Report no customer data, credentials, paths, session material or logs.

Do not depend on a webhook for the historical copy. See [ongoing sync](ESPO-ONGOING-SYNC.md) for the separate arrival reader.
