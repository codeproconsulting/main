# Espo lead copy and follow-up history

[[2026-12-30-studio-review|Previous checkpoint]] · [[../Session Wall]] · [[../Delivery Review]] · [Operator runbook](../../docs/ESPO-CATCHUP.md)

## User objective

Keep numbered follow-up responses visible in web and Staff, preserve corrected text and move the full lead population to Appwrite. The user authorised the migration. Espo remains the working system until the last changes have been compared. No account creation, automatic cutover, production flag change or rollout is part of the source checkpoint.

## Confirmed

[Read-only snapshot refresh](../../docs/ESPO-CATCHUP.md#refresh-from-a-read-only-espo-account) is implemented and rehearsed with protected exports and a simulated Espo API. The comparison verified 146 pages and 2,059 detail reads without a mismatch, including an edit with the original timestamp. Browser export remains the available live source until an approved read-only integration is configured. Keep every intervening snapshot.

Chrome exposed the numbered fields on the lead, separate from Stream, tasks and activities. A separate Leads tab cleared its date filter, selected all results and completed a CSV export of all fields. The existing tab kept its original filter. Both protected snapshots remain outside the repository. The newer export preserved every historical source identity. The journal ends at a confirmed record, before cleanup. Its count is historical evidence only.

The [web and Staff workflow](../../docs/LEAD-WORKSPACE.md#numbered-espo-follow-ups) projects a checked series of source changes. UI tests used fictional records. A private in-memory rehearsal reconstructed only journal-confirmed source rows and replayed the latest snapshot. See [[../Changes/2026-12-30]] for the aggregate checks. It made no live lead writes.

## Resume

1. Check [the current Hermes handoff](../../docs/ESPO-VPS-HANDOFF.md) and the protected Appwrite endpoint. Verify serving build, rollback, schema, access, restore evidence and delayed requests. A 502 from the public endpoint and from authenticated reads prevented a fresh target inventory.
2. Keep every source export and completed receipt. Use the original private journal, the same reviewed mapping and all intermediate snapshots. Inspect before recovery. Only an authorised operator in a drained maintenance window can release the prior writer through the recorded recovery procedure.
3. Use [the catch-up procedure](../../docs/ESPO-CATCHUP.md). If the last snapshot is older than the handoff, export all fields again and compare. Confirm every lead identity, response, owner, status and retained CRM edit. Check a second pass proposes zero writes. Preserve original history and separately assess related entities.
4. Verify the compatible CRM with an approved staff account. Staff source `3d88b0b` is on its own main branch. A tested source change does not publish a mobile update. Confirm the correct channel and signing identity separately.

Keep prior deployment, safety and release evidence in place. No new CRM lead count has been established from a login page or an offline report.

## Interruption handling

The [pinned handoff](../../docs/HERMES-ESPO-RELEASE-PROMPT.md) uses the unchanged patch on workspace `b1205ffa`. A separate import-host improvement covers a later interruption. Read [the supervised procedure](../../docs/ESPO-CATCHUP.md#if-a-later-catch-up-is-interrupted) only if a later catch-up stops. Use the older recovery procedure for the actual original journal. Keep source snapshots and receipts in order and protect earlier confirmed revisions. Reconnect the approved browser for a fresh all-fields export before cutover. See [[../Changes/2026-12-30]] for verification.
