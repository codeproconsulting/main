# Espo leads and follow-up history

Use this runbook for a full export taken while counsellors continue working in Espo. The operator manages the VPS. The migration operator keeps the source snapshots, historical mapping, journals and recovery audit together on the authorised machine. Keep the website, Ghost and any scheduled writer separate.

## What the counsellor sees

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

A second or later comparison must repeat `--checkpoint` for each intermediate all-fields file, oldest first. Include the first reviewed all-fields download even if it was only rehearsed and a newer file arrived before the first write. Each successful or cooperatively paused catch-up also supplies a separate `--receipt` with its completed journal. Keep those inputs on subsequent passes so a previously confirmed record cannot be silently recreated after a database rollback. A receipt with a pending event or lock marker requires investigation.

## Read-only production assessment

Ask the VPS operator to follow [the current handoff](ESPO-VPS-HANDOFF.md). A working HTML login page alone cannot establish database health. Confirm the intended project and database through the server configuration without copying values into logs. Check collection privacy, document access, the name, contact, stage, version, details, staff and lock fields, contact indexes, available capacity, backup and restore evidence. Run the read-only schema checker if the approved operator key has metadata access. No setup or repair is implicit.

```bash
node scripts/espo-catchup.mjs "${inputs[@]}" > "$RUN/assessment.json"
```

Only GET requests run without `--apply`. A blocked preview can exit 2 with an aggregate report. A transport failure exits 1 and an empty or incomplete report is unusable. The preview checks every lead, including unrelated records that share a contact. It never treats a failed scan as zero leads. Scan limits cover 10,000 source and 10,000 target documents and 64 MiB of target data. One source file is limited to 50 MiB, all protected inputs to 256 MiB and one details value to 65,536 bytes.

| Observation | Required response |
| --- | --- |
| `matched`, `matchedResponses`, `matchedEarlier` | Verified current source claims and response totals. Check CRM differences separately. |
| `create`, `update` | Missing identities and reviewed source changes eligible for a write. No delete or owner transfer. |
| `preservedCRMEdits`, `localOwnerDifferences`, `localStageDifferences` | Compare legitimate local changes privately. Preserved differences do not permit overwriting a CRM edit. |
| `identityConflict`, `outsideExport`, `missingConfirmed` | Stop. Check target selection, provenance, accidentally filtered exports and possible rollback. |
| `contactConflict`, `contactRestrictions`, `invalidOwner`, `localConflict` | Review the source and local CRM. Do not assume consent, auto-merge, reassign, replace conflicting work or bypass a closure reason. |
| `locked`, `requiresRecovery`, `inspection` | Reconcile the original writer and all locks first. Preview remains read-only. |

Preview is advisory until maintenance is established. Use aggregate figures outside the private machine. Do not share the review value, private paths, raw bodies, environment dumps or migration files.

## Supervised recovery of the original run

The earlier run ended with a confirmed write and incomplete cleanup. The journal count is not a live row count. The migration operator must inspect the exact journal, verify the pending document and confirm that any held source, lead and staff locks belong to the same stopped run. Unknown owners, missing confirmed documents, incomplete evidence or possible delayed requests stop recovery.

1. Coordinate a maintenance window for Appwrite CRM writers with the VPS operator. Stop and drain old import processes, workers, retries and pending requests on all hosts. Confirm exclusive access and a recoverable backup. Keep Espo as the active source until the final handover. An Appwrite lock alone cannot exclude all external writers.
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

Review every count and reason before continuing. If there are no proposed writes, move to verification. A review value appears only on an unblocked, nonempty proposal. For an authorised write, enable the import flag for only the isolated process. Choose a new output and a separate, absent pause file. Keep the operator present.

```bash
review=$(node -e 'const a=require(process.argv[1]); if(a.blocked||!a.review)process.exit(1); process.stdout.write(a.review)' "$RUN/review.json") || exit 1
node scripts/espo-catchup.mjs "${inputs[@]}" --apply --exclusive-maintenance \
  --review "$review" --write-journal "$RUN/catchup.journal" \
  --pause-file "$RUN/pause.request" > "$RUN/result.json"
```

The review binds the snapshots, target identity and proposed changes. A new assessment runs under the import lock. Each write reacquires the CRM lead and staff locks, rechecks ownership and current values, records intent, writes once, reads the document back, then confirms and releases. A version increase invalidates older edit forms. Local reminders, tasks, priority, non-source notes and unrelated edits remain in place. The command does not message any customer.

- To pause, create the designated pause file. Allow the current record and lock cleanup to finish. A clean pause returns a partial result. Supply the finished journal with `--receipt` on a fresh review and use new output filenames.
- On an uncertain response, lost connection, interrupted process or unknown lock, stop. Keep all evidence. Run `node scripts/espo-catchup.mjs "${inputs[@]}" --inspect "$RUN/catchup.journal"` with exactly the same snapshots. A current match, an earlier valid prefix, absence and a foreign claim have different meanings. None authorises a retry or lock removal. Generic create-only recovery is unsuitable for a partially updated revision.
- Require matching source totals and response counts, an expected preserved-edit summary, no unresolved conflicts, no retained locks and a second review with zero proposals. Compare with a fresh Espo export while counsellors continue working. Use a brief agreed source write freeze for the last export and comparison. If writes continue, record the time and keep Espo authoritative until the last difference is accounted for.

```bash
node scripts/espo-catchup.mjs "${inputs[@]}" --receipt "$RUN/catchup.journal" > "$RUN/verified.json"
```

Check assigned and denied access in both clients. Check all three levels, multiline text, edited and cleared wording, one newly arrived enquiry, current stage, owner, manual notes, reminders and existing tasks. Keep source snapshots and a restore path until final operator acceptance. A rollback to older code can show the first snapshot again. Avoid edits to imported leads from an older build. Reconcile application rollback and data rollback separately.

The [read-only API bridge](ESPO-ONGOING-SYNC.md) can detect new arrivals and compares record modification times against the latest accepted source revision. It does not replay edited fields automatically. Use full snapshots for same-timestamp changes. No listener or worker is activated by this release.
