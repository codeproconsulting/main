# EspoCRM lead migration: staged tooling

**For the current all-fields export, use [Espo catch-up and verification](ESPO-CATCHUP.md).** It handles the interrupted baseline, edited and cleared responses, and later snapshots. The original create-only procedure below cannot reconcile edits to existing source IDs.

For a new seven-column marketing sheet without Espo IDs, use [direct lead intake](LEAD-SHEET.md). Keep an existing Espo snapshot, mapping, journal and reconciliation separate.

For new arrivals while Espo remains in use, see the [one-way bridge and read-only Hermes check](ESPO-ONGOING-SYNC.md). Keep the current snapshot and its journal separate from future API deltas.

This document describes review, import and reconciliation tooling. The user-authorized import of the reviewed Espo snapshot stopped after a pause and resume; cutover and production recovery acceptance remain outstanding. Do not start another importer until the retained locks and delayed requests have been reconciled. It does not migrate attachments. Keep EspoCRM authoritative until the complete migration and final reconciliation have been reviewed.

Export the complete lead list from EspoCRM as UTF-8 CSV, including the original record ID, all relevant fields, owner, status and dates. Related notes, tasks, communications and documents may need separate extraction. Keep the export and mapping files outside this repository and restrict access. Do not paste customer rows, credentials or raw files into Git, logs or the context vault.

The CSV review accepts a regular file up to 50 MiB and prints only aggregate counts. It does not send data to a server. Specify the delimiter if it is not a comma:

```sh
npm run espo:review -- --file /absolute/private/path/leads.csv
npm run espo:review -- --file /absolute/private/path/leads.csv --delimiter semicolon
```

To count missing or duplicate source IDs, missing names, unmapped statuses/owners, unrecognized date formats, timestamps without offsets and duplicate contact **candidates**, create a private UTF-8 JSON mapping file outside the repository and supply it with `--mapping`. Column numbers are **one-based positions** from the CSV header; `id` and `name` are mandatory. Other supported column keys are `email`, `phone`, `status`, `owner`, `createdAt`, `updatedAt`, `service` and `country`. Do not include names, emails or other customer data in the mapping. Status and owner keys refer to the source's status and staff labels; target owner IDs must be existing Appwrite staff IDs or an explicitly reviewed empty string for unassigned. No mappings or defaults are inferred. Dates are checked for recognizable ISO-style shape only; the review does not infer a timezone or convert timestamps.

```json
{
  "columns": {"id": 1, "name": 2, "status": 3, "owner": 4},
  "statusMap": {"Example source status": "New"},
  "ownerMap": {"Example source staff": "example-staff-id"}
}
```

```sh
npm run espo:review -- --file /absolute/private/path/leads.csv --mapping /absolute/private/path/mapping.json
```

The example is illustrative; choose the actual column positions and mapping only after inspecting the export privately. Duplicate email or phone counts are review hints, not proof that records should be merged. A zero unmapped count has meaning only when the corresponding column is mapped. The review does not compare existing target records, verify staff IDs against Appwrite, validate attachment ownership, or claim that the export contains every lead. Do not run an import until the staged import and reconciliation workflow has passed target and recovery acceptance with a reviewed mapping.

## Source-side planning module

`scripts/espo-lead-plan.mjs` supplies an internal in-memory planning function for a later importer. It requires an explicit stable `sourceSystem`, status-column mapping and either an owner column or an explicit unassigned policy. It derives deterministic target IDs from the source system and exact source ID, blocks every duplicate source ID in the file, and preserves the raw row and original values in private memory for a later provenance design. It does not create target records or persist a plan. Its return value contains private source data: never print it or save it into the repository.

The planner currently accepts at most 10,000 rows per input and a bounded amount of in-memory source-row data. Splitting a larger export without a separate cross-file duplicate check would miss duplicates; do not do that as an import procedure. The actual import must additionally check duplicate candidates already in the target, verify staff IDs and role access, journal uncertain writes, preserve source provenance securely, and reconcile counts and changes made during cutover. None of those guarantees is provided by the current read-only planner.

## Read-only target comparison

After reviewing a private mapping, `npm run espo:target-review -- --file /absolute/private/path/leads.csv --mapping /absolute/private/path/mapping.json` compares the plan with the configured Appwrite database using the existing `APPWRITE_ENDPOINT`, `APPWRITE_PROJECT_ID`, `APPWRITE_API_KEY` and `APPWRITE_DATABASE_ID` environment variables. It makes only read requests and reports aggregate counts for occupied deterministic IDs, matching normalized email or phone indexes, and invalid mapped owners. It does not print source values or change records. Do not place private exports or mappings in the repository.

This is an advisory live scan, not a snapshot or import authorization. Historical contacts with missing normalized keys, concurrent changes and related activity are not covered. Mapped roles and current activity are checked, but team visibility, source-system identity, schema readiness and any ambiguous writes still need separate acceptance. A zero count does not guarantee absence of duplicates. If a required query or index fails, the entire review fails rather than treating that result as clear. Import and reconciliation are staged; production acceptance remains incomplete.

## Staged create-only engine

`scripts/espo-lead-import.mjs` contains a synthetic-target create-only engine. It preserves the full source row in lead provenance, refuses a blocked plan or preflight conflicts, checks again before each creation, does not overwrite existing records, and stops after an uncertain write. The write command is staged behind an explicit gate and must not be used against production before its acceptance requirements are met. Its checks are not a transaction: concurrent writers, durable intent and recovery, audit records, target schema and permission verification, source changes, and reconciliation need implementation and acceptance before live import.

The user requested preserving Espo status values and username-based counselor accounts. Source now stages those additional status choices and a default-off `CRM_USERNAME_LOGIN_ENABLED` mapping for usernames on web and mobile. Username accounts would use non-deliverable internal identifiers; email-based password recovery is unavailable until a real email is configured. No username account has been provisioned or enabled, and no credentials file exists. Test authentication, staff scoping, account recovery, ownership mappings and the 23-stage pipeline before release.

The staged import engine now accepts source records that share contacts when each already-created match is verified as part of the same source batch. Other matches stop the batch. A private, exclusive append-only journal implementation records intent and confirmation and retains its lock on an uncertain write. This is not a complete production recovery protocol: global coordination across different journal paths, target-side locking, host-crash durability and reconciliation remain unverified. A create-only Appwrite adapter and gated CLI are staged, but production acceptance is incomplete. Imported source fields are staged for display on scoped web and mobile lead details; email consent flags are preserved as source data but are not automatically applied to communication permissions.

The Appwrite create-only adapter and bounded matching-query checks have synthetic coverage. The production import is stopped with retained locks; its completion and recovery acceptance have not been established.

## Staged operator commands

`npm run espo:import -- --file /private/path/leads.csv --mapping /private/path/mapping.json` performs read-only preflight. `npm run espo:reconcile -- --file /private/path/leads.csv --mapping /private/path/mapping.json` reports aggregate matched, missing, identity-conflict and post-import change counts; it does not overwrite target data. Both require a fully mapped source file and target read access. Reconciliation is a live scan, not a database snapshot, and does not verify linked tasks, activities or attachments.

A write path is staged behind `CRM_ESPO_IMPORT_ENABLED=true`, `--apply --journal /private/path/new-journal`, and one explicit source choice (`--latest /private/path/current-export.csv` or `--accept-reviewed-export`), but is **not production-ready**. The Appwrite lock only coordinates other importers using the same source identity; existing intake and other CRM writers do not participate. A crash or ambiguous write retains the target lock and may retain the private local lock. Do not delete either until the original process and delayed requests are stopped and the journal and target records are reconciled. Local journal existence blocks automatic replay; its host-crash durability and operator recovery remain unverified. Before use, verify release of the exact source statuses, permissions and schema, consent handling, a stable source and target, pre-existing and concurrent duplicates, backup, dry run and recovery against a disposable target. The interrupted import requires supervised recovery; this procedure does not establish that cutover or recovery acceptance is complete.

If a write acknowledgement is lost, stop the original importer and ensure no in-flight request can still complete. `npm run espo:inspect-journal -- --file /private/path/leads.csv --mapping /private/path/mapping.json --journal /private/path/journal` validates the journal sequence and source/mapping fingerprints, then reports only aggregate pending-target state. A missing target record is an observation, not proof that a delayed request cannot arrive. This command never changes a record or releases a lock. Do not remove locks or resume until the target, journal, and any delayed request have been reconciled by an operator. Non-comma exports are not yet supported by this inspection command.

A disposable local HTTP fixture verifies normal import, same-contact distinct leads, preservation of later edits and a lost write acknowledgement. This does not establish real Appwrite schema, permissions, lock behavior, target timing or host-crash recovery.

During each staged write the importer also acquires the CRM's existing per-lead lock followed by its shared staff-access lock, rechecks the mapped owner, and retains locks when the outcome is uncertain. This coordinates with CRM operations using those locks, but public intake and other writers that do not participate can still race the import. Recovery may require reviewing three retained target locks (import, lead and staff access), plus the private journal lock. Stop the owner and reconcile the journal and target before any operator removes verified stale locks; no automatic lock clearing is implemented.

A definitive HTTP 409 while acquiring a per-lead or staff-access lock is retried briefly. If the lock remains busy, the run stops with an aggregate `busy` count after releasing only locks it owns; confirmed earlier writes remain intact and require reconciliation before a new journal and rerun. Timeouts, network failures and non-409 responses are not treated as harmless lock conflicts and may retain locks for operator review. Target behavior is still unverified.

## Source choice before apply

The preferred gated apply command uses `--latest` pointing to a separate current export with the same header and source IDs as the reviewed `--file`. Before opening the journal, connecting to the target or writing records, it compares complete rows and stops if any were added, removed or changed. The same file, including a hard link, is rejected. Files remain private and only aggregate or generic failure information is printed. A copied old export can still pass; the operator must obtain a fresh export and coordinate source changes. The check is not a source snapshot, backup, production authorization or substitute for target, recovery and release acceptance. The user has explicitly accepted importing the previously reviewed export without another export. For that choice, use `--accept-reviewed-export` instead of `--latest`; it does not check for changes in Espo and must never be described as a fresh comparison. The options are mutually exclusive.

## Cooperative pause for future runs

A newly started import may opt in with `--pause-file /absolute/private/path/pause.request`, using an initially nonexistent path separate from all inputs and the journal. To request a pause, create that marker file. The importer checks only between records: it completes the current record, its journal entry and owned lead/staff locks, releases the importer lock, and returns aggregate output with `paused: true`. Wait for that result and inspect the journal before starting a new run with a new private journal and pause path. Source reconciliation and target rechecks still apply; creating a marker is not proof the process has stopped. Uncertain writes, I/O failures or process crashes still require manual reconciliation and can retain locks.

**The import formerly in exec session `15117` started before this option existed and has stopped with retained locks.** It did not observe pause markers. Use the recorded recovery procedure; do not start another importer until delayed requests and retained locks have been reconciled.

## Compare exports before cutover

Export all lead fields again from Espo before final reconciliation, with the same columns and order. Keep both files private. The following read-only command prints only aggregate counts of added, removed, changed and unchanged source IDs:

```sh
npm run espo:compare-exports -- --before /private/path/first.csv --after /private/path/latest.csv --id-column 1
```

Use the actual one-based source ID column; for non-comma files specify `--delimiter semicolon` or `--delimiter tab`. Matching requires identical headers, unique nonblank IDs and consistent CSV format. Any change to a field counts as changed, including timestamps; row order does not matter. This is not a snapshot guarantee, a complete audit of Espo history or a delta importer. It does not make target changes. Review added, changed or removed records and take a final controlled export before cutover; no automatic updates or deletions are performed.

During review and import, the command emits aggregate progress to standard error. `processed` counts completed reviews or confirmed, released import steps; an uncertain write is reported separately and is not counted as processed. The final JSON result is printed to standard output. These progress messages do not include lead fields or IDs and do not replace reconciliation.

The current journal records an opaque run owner before target locking and a per-record begin marker before attempting either CRM lock. Read-only inspection reports the pending phase and whether each importer, lead and staff lock belongs to that run, another owner, or is absent. It supports the same delimiter options as the import. It does not prove that a stopped network request cannot complete later, identify a live process, delete locks or resume automatically. Journals from the earlier staged format are rejected for manual review.

The staged preflight scans up to 10,000 existing target leads (64 MiB maximum) and indexes both stored and normalized contact fields in memory; it caches owner reads and uses at most six lead workers. It fails closed if pagination or bounds are unsafe. Each actual write repeats live owner and indexed contact checks under the existing locks and journal. The scan is not a transactional snapshot, and public intake and other non-participating writers still require coordination. No source or target records are printed.

## Private detailed reconciliation

For a read-only record-level report, run:

```sh
npm run espo:reconcile -- --file /private/path/leads.csv --mapping /private/path/mapping.json --report-file /private/path/reconciliation.json --inventory-target
```

The report path must be absolute, outside the repository and not already exist. The file is created with owner-only permissions. It contains source and mapping checksums, source record ordinals (not physical CSV line numbers), generated target IDs, match status and names of changed fields; it does not contain source names, contact details or field values. Console output stays aggregate-only. Keep the report and source files private. A failed target read produces no report; an interrupted local report write can leave an incomplete file, so use a new path after checking it.

`--inventory-target` performs an additional bounded scan of at most 10,000 target records and 64 MiB. It counts target records with self-consistent provenance claiming this source but absent from the supplied export, and separately flags malformed or inconsistent claims. These are review hints, not proof of deletion or identity; the inventory and record comparison are live reads, not a transaction. Coordinate writers for an exact reconciliation, verify actual Appwrite pagination and permissions, and review discrepancies before any manual action. The command never modifies Appwrite, provisions infrastructure or releases locks.


For a private read-only recovery evidence report, run `node scripts/espo-recovery-evidence.mjs --file /private/path/leads.csv --mapping /private/path/mapping.json --journal /private/path/journal.jsonl --report-file /private/path/recovery-evidence.json` with the existing secure service environment. The report contains aggregate journal/target results and input checksums; it cannot verify process or delayed-request stoppage and does not release locks or authorize a retry. It uses live reads, which are not a transactional snapshot.

A staged operator-only recovery command supports a pending `confirmed` journal entry whose target record matches. It can also handle pending `begin` or `intent` entries with a matching or absent target record only when the operator supplies `--acknowledge-unconfirmed-write`. In every case the importer lock must be owned by that run and no foreign lead/staff locks may be present. It requires the separate recovery gate, a new private audit file, `--confirm-stopped-and-requests-drained`, and `--confirm-exclusive-maintenance`. An operator must independently establish those facts before using it; Appwrite lock deletion is not atomic compare-and-delete. The tool releases only verified owned target locks, leaves the journal intact and does not start a new import. An absent unconfirmed record is not proof that an in-flight write cannot complete; stopped and drained requests and exclusive maintenance must be independently established first. An ambiguous or failed deletion stops immediately; preserve the audit and inspect all locks before any manual next step. It has not been accepted on a disposable target and must not be run on the live import until acceptance and quiescence are established.

Read-only reconciliation retries transient target read failures at most twice per request and reports a generic failure category without record data. A failed scan never produces a successful partial total. This does not prove a consistent snapshot, target quiescence or import readiness.
