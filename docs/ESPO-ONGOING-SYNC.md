# Stop repeating EspoCRM exports during cutover

**For the historical lead copy and edited responses, follow [Espo catch-up](ESPO-CATCHUP.md).** The arrival reader checks the latest accepted source revision when available. Its original immutable fingerprint continues to identify previously imported leads. Same-time edits still need a full snapshot comparison. Use [a read-only source snapshot](ESPO-CATCHUP.md#refresh-from-a-read-only-espo-account) or Espo’s all-results CSV export to include edited follow-ups. The snapshot reader never submits an import.

**Implemented in source, disabled in production by default.** The one-shot reader and guarded importer are available as `npm run espo:sync`. This work did not install a service, configure an inbound webhook or run against live systems. The local CRM has a [separate migration and recovery workflow](ESPO-LEAD-MIGRATION.md). Leave its files, locks and pending requests intact. Do not point Espo at an ordinary lead intake form or the mobile API.

For enquiries collected outside Espo, see [direct lead intake](LEAD-SHEET.md). Avoid sending the same enquiry through both sources.

## Recommended approach

For a temporary overlap between CRMs, start with one small, read-only API client on the VPS. Every five minutes is a reasonable proposed interval. Import **new IDs only** after the initial comparison and operator release. This needs no inbound public webhook URL. The same reader can catch up after an outage, discover leads missing from the CSV and run a final comparison before cutover.

A future receiver could use `Lead.create` as an optional signal to that reader. Subscribe to `Lead.update` only if later changes are needed. Updates can contain just the changed attributes. The built-in job normally runs every five minutes, so verify its actual schedule first. Events can come in arrays and may be retried. Past leads need a separate read. See [Espo webhooks](https://docs.espocrm.com/administration/webhooks/) and [record retrieval and list queries](https://docs.espocrm.com/development/api/crud/).

## First message for Hermes on the VPS

Copy this block for discovery before any release. If this checkout has not been updated, review the latest pinned source separately. There is no need to paste a key, a CSV or a lead into chat.

> Check the existing ProConsulting and EspoCRM installations in read-only mode. Return a short, aggregate-only report. Do not fetch, pull, deploy, restart, install, configure a hook, run an import, create an account, unlock anything or modify either database. Preserve all local files. Do not print any environment settings, credentials, session headers, webhook addresses, raw payloads, person details or lead IDs.
>
> 1. Confirm the actual CRM PM2 checkout, revision and whether the working tree contains changes. Treat the website as a separate release. Identify the installed Espo version and whether Administration exposes Webhooks and API Users. If it is not accessible, mark it unknown.
> 2. Check whether Espo cron and Process Webhook Queue are enabled, the interval and last successful run. Confirm whether incoming leads are normal Espo-created records and whether the current intake path suppresses hooks. Do not submit a lead to test.
> 3. Check whether an existing approved read-only integration identity can list all required Lead records, including assigned and unassigned scopes, custom follow-up columns, status, owner identity and dates. Report permissions, total counts if available and any restrictions only. If no approved identity exists, stop that check and report the missing access. Never use the admin browser session for a background reader.
> 4. Confirm whether there is an existing reviewed migration manifest, stable source namespace, field and owner mapping, protected journal, unresolved locks or an uncertain write. Report presence and counts only. Separate current evidence from hearsay. Identify any other processes writing leads. Do not start, stop or drain a writer.
> 5. Recommend a protected location for future checkpoints and a supported read-only API path from the CRM host. State whether periodic API reads alone are feasible or an optional signed webhook would reduce delay. Return blockers and evidence needed before a private dry run. Stop there.

## How it works

The bridge runs as a one-shot server command. Its left side uses the [Espo API user key](https://docs.espocrm.com/development/api/) with HTTPS GET only. Configure the exact API root, including any installation subdirectory and ending in `/api/v1`. It refuses credentials in the URL, redirects, unbounded responses and arbitrary record links. Each HTTP read has a timeout. Only transient Espo reads retry, up to three attempts. The reader has no write method.

It lists IDs and creation and modification timestamps twice, in pages of up to 100. It compares the complete sets and versions. Count-disabled lists must show a terminal page. Unstable pages, repeated IDs, inaccessible rows or a missing requested attribute stop the run. This bounded scan is intentional. It covers backdated leads, ties and service interruptions without relying on a timestamp cursor. It is not an atomic snapshot. Changes after the second comparison will be seen on a later run. Independently verify that the API role covers the whole business, including brand-new unassigned records.

The original CSV and mapping fix the source namespace, historical IDs and provenance. A missing historical record is **never** created by the bridge. A separate private mapping links API attributes to the same CRM contract. The reader fetches up to 200 complete new records per invocation. Staff edits to existing records survive. Source version changes are counted for manual review only. A version comparison does not infer equivalence between the CSV and API formats. Related calls, activities, attachments and separately stored notes are outside this adapter.

### Preparation for an authorised staging rehearsal

1. Confirm the operator has the reviewed historical CSV, its mapping, the latest journal and recovery evidence. A past comparison matched 4,611 of 5,433 records. Those figures are historical. Preserve every file and check the current target independently. Do not make a new baseline from a partial export.
2. Use a protected directory outside the repositories, release folders, public roots and shared temporary storage. The three input files must be ordinary owner-only files, separate from the state directory. Use mode 0600 for files and 0700 for the state directory. Use canonical absolute paths without symlinks. The command checks ownership and mode. It neither alters input permissions nor opens spreadsheets.
3. Give only the isolated reader the names `ESPO_API_BASE_URL`, `ESPO_API_KEY`, `APPWRITE_ENDPOINT`, `APPWRITE_PROJECT_ID`, `APPWRITE_DATABASE_ID` and `APPWRITE_API_KEY` through the protected service environment. Use separate scoped integration accounts and rotate any previously shared secrets. Preview needs reads for Lead, staff, CRM leads and locks. Keep writer privileges out of the initial preview. No browser, public website or Staff bundle needs the reader credentials.
4. Create the API mapping in private storage. Translate the actual Espo API attribute names and source owner IDs, never display-name guesses. Use the following **synthetic structure**. Indexes start at one. Preserve all historical mapped columns and all numbered follow-up levels. Add any required fields to the field list before preview. If the reviewed source has other levels, the example alone is insufficient.

```json
{
  "fields": [
    "id", "name", "status", "assignedUserId", "createdAt", "modifiedAt",
    "emailAddress", "phoneNumber", "source", "cCountry", "cService", "cFollowUp1", "cFollowUp3"
  ],
  "mapping": {
    "sourceSystem": "same-reviewed-namespace",
    "columns": {
      "id": 1, "name": 2, "status": 3, "owner": 4, "createdAt": 5, "updatedAt": 6,
      "email": 7, "phone": 8, "source": 9, "country": 10, "service": 11
    },
    "statusMap": { "Example": "New" },
    "ownerMap": { "exampleSourceStaffId": "exampleTargetStaffId" },
    "allowUnassigned": false
  }
}
```

The first eight attributes are required and may be reordered with their exact column references. `assignedUserId` must be a mapped source ID or a known null under the reviewed unassigned policy. A restricted response that omits a field is rejected. Use scalar contact values. Optional metadata accepts text, numbers, booleans or lists of strings. Arbitrary objects are rejected. Timestamps are interpreted as UTC. Confirm the installed endpoint uses that convention. Mapped fields and private source details must fit existing CRM limits.

### Read-only preview

Set shell variables pointing to **paths only** in the operator's private shell. Run from the reviewed CRM checkout. Do not supply secrets on the command line.

```sh
npm run espo:sync -- \
  --file "$REVIEWED_CSV" --mapping "$REVIEWED_MAPPING" \
  --api-map "$API_MAPPING" --state "$SYNC_STATE"
```

Add `--delimiter semicolon` or `--delimiter tab` only for that historical CSV format. Each run reads the current source and target. Preview only writes private local evidence. With a retained migration lock or missing history it still reports the later arrival count. An inaccessible source, invalid response or unstable window returns a failure instead of a partial success. No live system was queried in repository tests.

- `status.json` holds aggregate counts, last check time, mode and state. A failure with no trustworthy counts does not report zeros.
- `review.json` is private. It lists the checked new target IDs and issue codes. Contact matches and invalid owners require review. Never paste the file into chat or a spreadsheet. The command does not return IDs.
- `checkpoint.json` binds the historical input hashes, source and target configuration, mapping and confirmed additional fingerprints. An API mapping amendment needs a fresh successful preview. Missing confirmed records or altered provenance block another creation. Preserve the directory across deployments. A changed baseline or target requires independent reconciliation.
- Exit 0 means a successful preview, current comparison or applied batch. Exit 2 means blocked, paused or uncertain. Exit 1 means invalid configuration, an interrupted run or failed reads. Check the report age as well as the process exit. A process that did not obtain the reader lock cannot replace another run's report.

### Who sees the result

After deploying the compatible CRM, configure only `CRM_ESPO_STATUS_FILE` for the report path. If the app and worker have different OS accounts, have the operator copy only the aggregate report atomically into an app-owned, mode 0600 `status.json` outside the checkout. Do not grant access to the bridge directory or integration keys. The web feature requires `CRM_CSV_REVIEW_ENABLED`. Staff also requires `CRM_MOBILE_CSV_REVIEW_ENABLED` and the compatible Staff source. Leave execution, staging and deletion permissions unchanged.

In **Settings → Review lead CSV**, active owners and admins see Espo leads, new arrivals at the start of the comparison, gaps from the original import, valid rows or verified creations, and expandable counts. The next page load marks reports older than 15 minutes out of date. Both clients recheck staff access. No import, resume or unlock button exists on this panel. Counsellors work with normally assigned leads through their established permissions.

### Controlled creation after the historical release

**Do not run the write step while historical recovery is unresolved.** Use the [original recovery procedure](ESPO-LEAD-MIGRATION.md). Confirm historical coverage, previous journals, writer isolation, target backup recovery and compatibility before enabling new intake. A fresh successful preview, a reviewed API mapping and operator approval are required. First rehearse with disposable data. The preview approves the mapping and scope. Each subsequent invocation discovers the current missing IDs, including later arrivals.

The operator must explicitly enable both `CRM_ESPO_IMPORT_ENABLED` and `CRM_ESPO_SYNC_ENABLED` for the isolated writer and supply `--apply` to the same command. Keep Espo read-only. The writer uses the shared historical import lock, fresh owner and contact checks and the existing lead and staff locks. Each batch writes a private `batch-*` directory containing `delta.csv`, `mapping.json` and `journal.jsonl` before mutations. The CSV is machine input. Never open its untrusted values as spreadsheet formulas. Each creation is read back and verified against its original source before confirmation. There is no automatic overwrite, deletion, notification or outbound sync to Espo.

For a supervised pilot, compare the preview and applied counts, open a synthetic assigned lead with a numbered follow-up in both clients, check a denied role, edit a CRM field, and repeat the comparison. The repeat must show no new creation and retain that edit. Complete a second batch if arrivals remain. Only after the pilot should an operator run the command periodically under the existing VPS scheduler. Use one instance, ensure the prior run has exited and alert on a nonzero exit or report age over 15 minutes. No scheduler is installed by this change.

### Pause, failure and cutover

- Create an empty `pause` file in the private state directory. An in-flight request finishes before the next record. Wait for a stopped process and check the report. Removing only that pause marker after review allows a later comparison.
- For uncertainty or a crash, preserve `reader.lock`, the batch, its journal lock and all target locks. Do not retry, unlock or remove a marker by age. Stop competing writers, verify quiescence and inspect the affected batch with `npm run espo:inspect-journal -- --file "$BATCH/delta.csv" --mapping "$BATCH/mapping.json" --journal "$BATCH/journal.jsonl"`. Resolve the precise run using the supervised recovery guide. Historical and batch journals are never interchangeable. The bridge performs no recovery. After operator reconciliation archive the resolved private run evidence and re-preview before resuming.
- A conflict blocks that batch. Review private issue codes, repair an incorrect mapping or resolve the specific source/target conflict under supervision and re-preview. Never edit a fingerprint, leave an assigned owner blank, change the source namespace or delete the checkpoint to get past a guard.
- Limits are 10,000 source IDs, 10,000 target leads, 64 MiB of target scan data and 200 new details per run. Oversized data, missing attributes and inconsistent pages stop processing. Expand limits only after measuring on staging.
- At cutover stop duplicate intake at its origin, complete a final stable comparison, reconcile post-import edits, check the remaining queues, archive the private state under the retention policy and revoke both dedicated credentials when done. Disable the worker and remove the status file setting. Keep the independent Ghost delivery path unchanged.
