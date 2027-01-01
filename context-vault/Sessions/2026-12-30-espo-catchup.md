# Espo lead copy and follow-up history

[[2026-12-30-studio-review|Previous checkpoint]] · [[../Session Wall]] · [[../Delivery Review]] · [Operator runbook](../../docs/ESPO-CATCHUP.md)

## User objective

Keep numbered follow-up responses visible in web and Staff, preserve corrected text and move the full lead population to Appwrite. The user authorised the migration. Espo remains the working system until the last changes have been compared. No account creation, automatic cutover, production flag change or rollout is part of the source checkpoint.

## Confirmed

[[../Changes/2026-12-31|The exact serving source]] matches `286c3663`. A [fourth reviewed input](../../docs/ESPO-VPS-HANDOFF.md) produces 767 files from its 766 verified inputs. Both Staff client versions and web passed on the compiled candidate. No production promotion. The older `6456c0d8` remains the rollback. Preserve its local changes.

After Appwrite returned HTTP 200, a fresh read found 4,611 existing leads, 4,399 unchanged, 212 eligible updates and 2,668 proposed creates. Nine owners resolved. The final confirmed historical record matches. Its lead and import locks belong to the prior run. The staff lock was absent. No lock was released. The in-memory simulation using read-only target data and metadata verified all proposals and reproduced every latest field. [[../Changes/2026-12-30]] records the checks. The [undated responses workflow](../../docs/LEAD-WORKSPACE.md#numbered-espo-follow-ups) also passed on Android and web. Staff `7b69313` is a source checkpoint.

[Read-only snapshot refresh](../../docs/ESPO-CATCHUP.md#refresh-from-a-read-only-espo-account) is implemented and rehearsed with protected exports and a simulated Espo API. The comparison verified 146 pages and 2,059 detail reads without a mismatch, including an edit with the original timestamp. Browser export remains the available live source until an approved read-only integration is configured. Keep every intervening snapshot.

Chrome exposed the numbered fields on the lead, separate from Stream, tasks and activities. A separate Leads tab cleared its date filter, selected all results and completed a CSV export of all fields. The existing tab kept its original filter. Both protected snapshots remain outside the repository. The newer export preserved every historical source identity. The journal ends at a confirmed record, before cleanup. Its count is historical evidence only.

The [web and Staff workflow](../../docs/LEAD-WORKSPACE.md#numbered-espo-follow-ups) projects a checked series of source changes. UI tests used fictional records. A private in-memory rehearsal reconstructed only journal-confirmed source rows and replayed the latest snapshot. See [[../Changes/2026-12-30]] for the aggregate checks. It made no live lead writes.

## Resume

[[../Changes/2027-01-01|Current evidence]] · The frozen CRM passed isolated VPS tests. The original record matched. A shell syntax error stopped the fresh comparison before it began. Staff `ca4653e` and the optional dashboard report are separate source checkpoints.

1. Supply only the [corrected verification block](../../docs/HERMES-ESPO-REMEASURE.md). On a fresh PASS follow [[../06 Deployment#Serving CRM and isolated reader|the operator sequence]]. Wait for a separate CRM-only authorisation and actual reader checks. Leave Hostinger backup management with Fida.
2. Take a current, unfiltered all-fields export and keep the 30 December file as the next checkpoint. Keep all mapping, snapshots and private journals. Check recent owner, stage and response changes before requesting a writer window.
3. Hermes coordinates stopped writers, queued work, cross-host retries and request drain. Only on explicit exclusive access can the Mac recheck the old confirmed entry and reconcile its own locks. Use the [batch procedure](../../docs/ESPO-CATCHUP.md). Review after each batch and keep receipts in order. Never retry uncertainty.
4. Use a final agreed source cutoff and complete comparison. Reconcile every identity, current and earlier response, owner and stage. Check assigned access and denials, CRM notes, PKT tasks and both clients. Hermes and Fida coordinate handback. Keep Espo authoritative through review. Staff publication remains separate.

## Interruption handling

The earlier six-file candidate came from `b1205ffa`. The [current handoff](../../docs/ESPO-VPS-HANDOFF.md) identifies the combined candidate. Use only a release verified against the actual running code. A separate import-host improvement covers a later interruption. Read [the supervised procedure](../../docs/ESPO-CATCHUP.md#if-a-later-catch-up-is-interrupted) only if a later catch-up stops. Use the older recovery procedure for the actual original journal. Keep source snapshots and receipts in order and protect earlier confirmed revisions. Reconnect the approved browser for a fresh all-fields export before cutover. See [[../Changes/2026-12-30]] for verification.
