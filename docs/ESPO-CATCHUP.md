# Espo leads and follow-up history

Use this runbook for a full export taken while counsellors continue working in Espo. The operator manages the VPS. The migration operator keeps the source snapshots, historical mapping, journals and recovery audit together on the authorised machine. Keep the website, Ghost and any scheduled writer separate.

**Deployment scope.** The [31 December candidate](ESPO-VPS-HANDOFF.md) supports current and earlier responses, notes and Pakistan-time scheduling on the existing server base. The optional current-page priority tools and comparison panel require a newer workspace release. Batch controls run on the Mac and need no release on the VPS. The signed Android build 7 client can read the corrected original enquiry after the compatible API goes live. Separate earlier-response presentation needs the newer Staff client. Neither a Git checkpoint nor this handoff publishes Staff.

## What the counsellor sees

[Prioritise enquiries on this page](LEAD-WORKSPACE.md#numbered-espo-follow-ups) with **No date first** on web or **Show first** in Staff. A number indicates current responses or earlier text only. A missing visible task date or reminder does not indicate completed work. The client suppresses live hints offline.

- On web open **Leads → enquiry → EspoCRM responses**. The count links directly to **Imported follow-ups**. **Earlier responses** opens wording replaced or cleared between accepted snapshots.
- On Staff open **Leads → enquiry → Follow-ups**, or choose **All responses** on Overview. Read-only history appears before task history. Older Staff versions with the existing numbered projection receive the latest text after the API release. An updated client adds earlier versions.
- **Log follow-up** records a new CRM note. **Schedule** creates a task. **Set reminder** manages a separate date. A numbered Espo field is a response slot. It does not establish a date, author, due time or completed task.
- Keep the originals. An all-fields lead export covers the values present on those leads. Edits overwritten between exports, deleted records, Stream posts, calls, tasks, meetings, attachments, messages and linked entities require separate evidence. No process here reads or writes those other entities in Espo.

## Authoritative source

1. In Espo open **Leads** in a separate tab. Clear date, stage, assignment and other filters. Record the total and export time privately. Use the dropdown beside the heading checkbox and **Select All Results**. The visible-page tick alone misses records.
2. Choose **Actions → Export**, **CSV** and **Export all fields**. Wait for success and put the download in an owner-only directory. Retain exact UTF-8 bytes. A spreadsheet save can change phone numbers, accents, quoting and dates.
3. Retain the original reviewed export, its mapping, its journal and its lock marker. Keep every later all-fields snapshot in order. Do not edit any of those files. Store them outside Git, shared folders, agent chats and the web root. Use absolute canonical paths and permissions 0700 for directories and 0600 for files.
4. Keep one original source namespace and the reviewed owner and stage mappings. Each existing owner name must map consistently to one source user ID and one active CRM counsellor. Changes in that relationship require review. Multiple Espo IDs can share a contact. They remain separate enquiries.

## Before connecting to Appwrite

Use Node 24 and the reviewed CRM workspace checkout. Use a private shell with tracing off. In the examples below, set the named shell variables locally to protected paths. `BASE` is the first export, `CURRENT` the most recent, `MAP` the reviewed mapping, `OLD_LOG` the original import journal and `RUN` a new owner-only recovery directory. Keep Appwrite credentials in the approved secret environment. The default shell below is Bash.

```bash
umask 077
inputs=(--baseline "$BASE" --latest "$CURRENT" --mapping "$MAP" --journal "$OLD_LOG")
node scripts/espo-catchup.mjs "${inputs[@]}" --offline
```

The offline mode never opens a transport. Confirm source totals and contact restrictions. A failed source check requires a corrected export or a reviewed mapping. The command rejects missing older IDs, repeated IDs, missing required columns, changed headers, backward versions, unknown owners, ambiguous identities and oversized records. It compares all field values even when modification times are equal. The immutable first row and each subsequent changed column remain in the existing private details attribute. The original fingerprints remain valid.

A second or later comparison must repeat `--checkpoint` for each intermediate all-fields file, oldest first. Include the first reviewed all-fields download even if it was only rehearsed and a newer file arrived before the first write. Each successful or cooperatively paused catch-up also supplies a separate `--receipt` with its completed journal. Keep those inputs on subsequent passes so a previously confirmed record cannot be silently recreated after a database rollback. A receipt with a pending event or lock marker requires investigation. Retain up to 64 intermediate checkpoints and plan batches to keep the chain within 128 receipts. The CLI reserves room for the next receipt. Keep completed receipts in their original order. They must match the exact target, source prefix, mapping, original journal and preceding receipts. For an offline source check without target settings, omit receipts. That check cannot validate the destination chain. When a protected receipt establishes a later revision, even a rollback to an earlier valid source row blocks another upload.

## Refresh from a read-only Espo account

Use this option when an approved Espo API role can see every lead and every reviewed field. The browser export above remains available without an integration account. This command needs no Appwrite connection and creates no worker or webhook. Use the approved HTTPS Espo API base and the read-only key through `ESPO_API_BASE_URL` and `ESPO_API_KEY` in the local secret environment. Never put a key in command arguments, a URL, a CSV or a report.

Set `ESPO_TOTAL` to the current **unfiltered** total shown in Espo and `NEXT` to a new absolute CSV path in a private directory. Use the same `inputs` array as above, including any intervening checkpoints. Leave out target receipts and writer options. Omit `--out` for a comparison without saving.

```bash
node scripts/espo-snapshot.mjs "${inputs[@]}" --expected-total "$ESPO_TOTAL" --out "$NEXT"
```

The reader requests the previous CSV's exact columns through the [Espo list API](https://docs.espocrm.com/development/api/crud/). It scans in stable ID order, checks every new or changed row against its individual lead detail, then compares all fields and identities on a second scan. A same-time edit still counts. Newly introduced fields outside the reviewed header require a fresh all-fields export and mapping review. These scans can detect movement during the read. They cannot capture edits made after a row's last read or reconstruct every intermediate version.

- Exit 0 means the comparison passed. Check `saved` and `checkedPopulation` before treating the file as a candidate. The destination must be new. Existing snapshots are never replaced.
- Exit 2 means review is required. Contact restrictions or previously populated cells becoming blank can reflect real changes or role masking. Review `clearedFields`, `rowsWithClears` and the numbered-response `cleared` count against the authorised source. A saved file in this state is evidence only. Confirm unexpected changes with the native export before using the candidate.
- Exit 1 means stop. Keep the earlier source. Check total, permissions, omitted fields, column types, owner changes and source movement. If Espo remains busy, use its own all-results export and take a final comparison at handover. Never fill in hidden data from a previous export.

After reviewing a new file, move the previous `--latest` into the ordered checkpoint list. Keep the earlier checkpoints. This example assumes the original baseline and one prior all-fields export, with no later receipts yet.

```bash
inputs=(--baseline "$BASE" --mapping "$MAP" --journal "$OLD_LOG" --checkpoint "$CURRENT" --latest "$NEXT")
node scripts/espo-catchup.mjs "${inputs[@]}" --offline
```

## Read-only production assessment

Ask the VPS operator to follow [the current handoff](ESPO-VPS-HANDOFF.md). A working HTML login page alone cannot establish database health. Confirm the intended project and database through the server configuration without copying values into logs. Check collection privacy, document access, the name, contact, stage, version, details, staff and lock fields, contact indexes, and available capacity. Fida handles Hostinger backups separately. Run the read-only schema checker if the approved operator key has metadata access. No setup or repair is implicit.

```bash
node scripts/espo-catchup.mjs "${inputs[@]}" > "$RUN/assessment.json"
```

Default comparison and `--inspect` use GET requests only. The separate `--resolve-audit` flag authorises supervised release of matching locks and cannot be combined with lead writes. A blocked preview can exit 2 with an aggregate report. A transport failure exits 1 and an empty or incomplete report is unusable. The preview checks every lead, including unrelated records that share a contact. It never treats a failed scan as zero leads. A missing document must carry the Appwrite document or row error type. Proxy errors, unknown document IDs, inconsistent page totals, gaps and missing collections halt the review. Scan limits cover 10,000 source and 10,000 target documents and 64 MiB of target data. One source file is limited to 50 MiB, all protected inputs to 256 MiB and one details value to 65,536 bytes.

| Observation | Required response |
| --- | --- |
| `matched`, `matchedResponses`, `matchedEarlier` | Verified current source claims and response totals. Check CRM differences separately. |
| `create`, `update` | Missing identities and reviewed source changes eligible for a write. No delete or owner transfer. |
| `preservedCRMEdits`, `localOwnerDifferences`, `localStageDifferences` | Compare legitimate local changes privately. Preserved differences do not permit overwriting a CRM edit. |
| `identityConflict`, `outsideExport`, `missingConfirmed` | Stop. Check target selection, provenance, accidentally filtered exports and possible rollback. |
| `contactConflict`, `contactRestrictions`, `invalidOwner`, `localConflict` | Review the source and local CRM. Do not assume consent, auto-merge, reassign, replace conflicting work or bypass a closure reason. |
| `locked`, `requiresRecovery`, `inspection` | Reconcile the original writer and all locks first. Preview remains read-only. |

Preview is advisory until maintenance is established. Use aggregate figures outside the private machine. Do not share the review value, private paths, raw bodies, environment dumps or migration files.

## Read-only migration report

On the approved Mac, set `SUMMARY_DIR` to a fresh private path outside the checkout. Use the same inputs as the private assessment. The report flag works in online preview only.

```bash
umask 077
mkdir -m 700 "$SUMMARY_DIR" &&
  node scripts/espo-catchup.mjs "${inputs[@]}" \
    --report-file "$SUMMARY_DIR/catchup.json" > "$SUMMARY_DIR/private-assessment.json"
```

A clean or blocked comparison can produce `catchup.json`. Check the exit code and comparison time. A failure cannot establish a clean target. Only that **aggregate** file is suitable for private dashboard delivery. The other output may include a review value and lock information. Keep it on the Mac with all original inputs.

In a later compatible release an administrator can place the aggregate in a dedicated private directory outside public and release trees. Use a single-link regular file named `catchup.json`, owned by the runtime account with mode 0600, and an absolute path in `CRM_ESPO_CATCHUP_STATUS_FILE`. Replace the served copy atomically on the same filesystem. Preserve historical reports elsewhere. The optional arrivals bridge uses a separate `status.json` and `CRM_ESPO_STATUS_FILE`. Neither setting nor a transfer is required for the frozen reader.

- Active owners and admins see **Review a lead CSV → Espo migration** with `CRM_CSV_REVIEW_ENABLED` enabled. Staff also needs `CRM_MOBILE_CSV_REVIEW_ENABLED` and a compatible client. Unconfigured reports stay hidden. Older clients and APIs keep their CSV screens.
- **Refresh report** reads the installed summary. It cannot connect to Espo, initiate a comparison, change a lock or import a lead. A comparison older than 15 minutes is marked stale. Repeat the private comparison and replace the summary for newer counts. The timestamp is the comparison time. Newer edits in Espo remain outside the selected export.
- Matched records and current and earlier answers measure exact matches to the selected export. Existing records needing corrections appear under updates. Recovery and review take precedence over a full bar. Even a fully matched report cannot authorise handback.

## Supervised recovery of the original run

The earlier run ended with a confirmed write and incomplete cleanup. The journal count is not a live row count. The migration operator must inspect the exact journal, verify the pending document and confirm that any held source, lead and staff locks belong to the same stopped run. Unknown owners, missing confirmed documents, incomplete evidence or possible delayed requests stop recovery.

1. Coordinate a maintenance window for Appwrite CRM writers with the VPS operator. Stop and drain old import processes, workers, retries and pending requests on all hosts. Obtain explicit confirmation of exclusive Mac access and the agreed end time. Keep Espo as the active source until the final handover. An Appwrite lock alone cannot exclude all external writers.
2. Read [the existing recovery procedure](ESPO-LEAD-MIGRATION.md). Only a matching pending confirmation with its owned import lock is eligible for the following operation. If a recovery has already happened, locate its original audit instead. Never improvise an audit, remove an old marker or run the recovery twice.
3. Only the authorised migration operator who verified the conditions may enable the recovery flag for that process and pass both attestations.

```bash
node scripts/espo-recover-confirmed.mjs --file "$BASE" --mapping "$MAP" \
  --journal "$OLD_LOG" --audit-file "$RUN/recovery.jsonl" \
  --confirm-stopped-and-requests-drained --confirm-exclusive-maintenance
```

Keep the audit and original journal. The catch-up verifies the recorded journal checksum, confirmed count, prior disposition and lock checks. It rechecks the actual target. A historical audit does not establish a current maintenance window.

## Supervised import and verification

After recovery validate the back-office release, including both current and earlier responses on an approved synthetic or designated record. Confirm the website, unrelated services and historical status choices are intact. Renew maintenance confirmation if any time has elapsed. This command has separate write controls. Neither a web release nor an OTA starts it.

```bash
inputs+=(--recovery-audit "$RUN/recovery.jsonl")
node scripts/espo-catchup.mjs "${inputs[@]}" > "$RUN/review.json"
```

Review every count and reason before continuing. If there are no proposed writes, move to verification. A review value appears only on an unblocked, nonempty proposal. For an authorised write, enable the import flag for only the isolated process. Choose fresh output paths and a separate, absent pause file for each batch. Set `LIMIT` to an integer from 1 to 10,000, counting confirmed creates and updates together. Set `STOP_UTC` to a future UTC instant in `YYYY-MM-DDTHH:MM:SSZ` form. Both flags are optional for the tool. Use both in short windows. Leave time after the stop point for outstanding work, verification and handback. Keep the operator present.

```bash
review=$(node -e 'const a=require(process.argv[1]); if(a.blocked||!a.review)process.exit(1); process.stdout.write(a.review)' "$RUN/review.json") || exit 1
node scripts/espo-catchup.mjs "${inputs[@]}" --apply --exclusive-maintenance \
  --review "$review" --write-journal "$RUN/catchup.journal" \
  --max-writes "$LIMIT" --stop-before "$STOP_UTC" \
  --pause-file "$RUN/pause.request" > "$RUN/result.json"
```

The review binds the snapshots, target identity and proposed changes. A new assessment runs under the import lock. Each write reacquires the CRM lead and staff locks, rechecks ownership and current values, records intent, writes once, reads the document back, then confirms and releases. A version increase invalidates older edit forms. Local reminders, tasks, priority, non-source notes and unrelated edits remain in place. The command does not message any customer. The private journal stores a digest of business fields before and after each planned write, the target and the input set. Sensitive values stay out of the journal.

- To pause, create the designated pause file. The importer checks for a cutoff or pause before taking the main lock, between leads and again after locked checks before recording intent. An in-flight write must finish readback and confirmation or retain evidence of uncertainty. Never kill a writer to meet a deadline.
- A cooperative pause returns exit 2 with `paused`, `pauseReason` (`operator`, `limit` or `cutoff`), `remaining` and `journalStarted`. The remaining count reflects the reviewed proposal. A pause cannot certify a final total. Exit 2 can also indicate a problem. If `journalStarted` is false the time expired before opening the file. Otherwise verify the journal closed cleanly, no pending event or marker remains and locks are clear. Supply that completed journal as the next `--receipt` on a **new** preview. Keep all prior receipts. Use the new review and fresh paths only under confirmed exclusive access. A receipt from another target, an omitted earlier batch or a reordered export fails closed.
- On an uncertain response, lost connection, interrupted process or unknown lock, stop. Keep all evidence. Run `node scripts/espo-catchup.mjs "${inputs[@]}" --inspect "$RUN/catchup.journal"` with exactly the same snapshots. A current match, an earlier valid prefix, absence and a foreign claim have different meanings. None authorises a retry or lock removal. Generic create-only recovery is unsuitable for a partially updated revision. Follow [the separate interruption procedure](#if-a-later-catch-up-is-interrupted).
- Require matching source totals and response counts, an expected preserved-edit summary, no unresolved conflicts, no retained locks and a second review with zero proposals. Compare with a fresh Espo export while counsellors continue working. Use a brief agreed source write freeze for the last export and comparison. If writes continue, record the time and keep Espo authoritative until the last difference is accounted for.

```bash
node scripts/espo-catchup.mjs "${inputs[@]}" --receipt "$RUN/catchup.journal" > "$RUN/verified.json"
```

Check assigned and denied access in both clients. Check all three levels, multiline text, edited and cleared wording, one newly arrived enquiry, current stage, owner, manual notes, reminders and existing tasks. Keep source snapshots and a restore path until final operator acceptance. A rollback to older code can show the first snapshot again. Avoid edits to imported leads from an older build. Reconcile application rollback and data rollback separately.

The [read-only API bridge](ESPO-ONGOING-SYNC.md) can detect new arrivals and compares record modification times against the latest accepted source revision. It does not replay edited fields automatically. Use full snapshots for same-timestamp changes. No listener or worker is activated by this release.

## If a later catch-up is interrupted

This procedure is for **a later catch-up made with the bound journal format**. The historical create-only journal uses [the original recovery procedure](#supervised-recovery-of-the-original-run). Never change the old journal or delete its marker.

1. Keep the interrupted journal, its marker and all earlier inputs. Reuse the exact ordered snapshot files, mapping, original audit, previous receipts and target. Use a new private directory for recovery evidence. An inspection can run while investigating the incident. Never paste the review code in chat.
2. Read the private report. Check the outcome, import, lead and staff lock ownership, bound input and target, and confirmation failures. A changed local priority, next reminder, assignment, access grant or other workflow field can invalidate the decision even if all source text matches.
3. Treat any unknown disposition, other lock owner, malformed evidence, missing confirmation, different target, error response or unavailable service as unresolved. Investigate any partial recovery audit before doing anything else. No automatic receipt, lock removal, acknowledgement, lead retry or lead deletion is permitted.

```bash
node scripts/espo-catchup.mjs "${inputs[@]}" --inspect "$INTERRUPTED" > "$RUN/inspection.json"
```

| Reported outcome | Meaning on the verified target |
| --- | --- |
| `applied` | The saved business fields and current source version match the planned result. The receipt will protect this revision from replay. |
| `unchanged` | The exact earlier record is still present, or a proposed new lead remains absent. A new comparison must determine what is still needed. |
| `between-records` | The log has no pending row. Verify all confirmations and the source lock. |
| `unknown` or an ineligible report | Stop and preserve the files for investigation. No supervised action is available. |

Only after confirming the agreed maintenance window, exclusive maintenance and drained requests on every host may the authorised operator proceed. Set the process-only recovery flag `CRM_ESPO_RECOVERY_ENABLED` to true. Use a fresh output path. This is a deliberate lock operation, never part of a CI release. The command repeats the review, verifies every confirmed revision and checks the pending state and all relevant lock owners again. It writes the decision and lock outcomes to a new owner-only file. It never writes a lead.

```bash
decision=$(node -e 'const r=require(process.argv[1]); if(!r.bound||!r.eligible||!r.review||r.verificationFailures!==0) process.exit(1); process.stdout.write(r.review)' "$RUN/inspection.json") || exit 1
node scripts/espo-catchup.mjs "${inputs[@]}" --inspect "$INTERRUPTED" \
  --exclusive-maintenance --confirm-stopped-and-requests-drained \
  --review "$decision" --resolve-audit "$RUN/resolution.jsonl"
```

After a completed audit, remove the recovery flag from the process environment. Add both files to all later checks. Keep the original marker as evidence. Never reuse the previous lead-write approval. A fresh proposal and review is required.

```bash
inputs+=(--receipt "$INTERRUPTED" --resolution "$RUN/resolution.jsonl")
node scripts/espo-catchup.mjs "${inputs[@]}" > "$RUN/review-after-recovery.json"
```

Return to [supervised import and verification](#supervised-import-and-verification). Verify the next source snapshot with the previous one as a checkpoint. Require zero unresolved rows and zero outstanding proposals before handover.
