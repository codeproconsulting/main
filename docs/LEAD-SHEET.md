# Import a seven-column lead sheet

For an owner or administrator entering **new enquiries**. The same file works on the CRM and Staff after both are updated. This path uses existing lead storage. No new database fields are required. The [migration guide](ESPO-LEAD-MIGRATION.md) covers full Espo exports with original IDs and history. The [Espo bridge](ESPO-ONGOING-SYNC.md) covers new records still entering Espo.

## Prepare the file

Save as UTF-8 CSV. The blank template is available from **Settings → Review lead CSV → Download blank CSV**. The usual comma delimiter, semicolon or tab is supported. Retain phone numbers as text, including leading zeros. Use quotes around addresses containing the delimiter or a line break.

```csv
Name,Phone,Email,Source,Country,Address,Last Qualification
```

The seven headings can be reordered. Capitalisation, spaces, hyphens and underscores in headings are normalised. Keep exactly these seven headings for automatic detection. Extra or different columns open the advanced mapping form. If it asks for a source ID, check the header, delimiter and deployed CRM version.

| Column | CRM destination | Rules |
| --- | --- | --- |
| Name | Lead name | Required. Repeated names are fine. |
| Phone | Phone and matching key | Required. Removes an initial `p:` for display and matching. A leading international `00` and `+` match. Keeps local digits intact. |
| Email | Email and matching key | Required. Email comparisons ignore case and surrounding spaces. |
| Source | Lead source | Required. The campaign source stays intact. |
| Country | Destination | Required. Used as the proposed target country on an empty education profile. The destination does not determine the phone country code. |
| Address | Address on the lead | Optional. The original value is preserved. |
| Last Qualification | Last qualification on the lead | Optional. Suggested on an empty education profile. A counsellor reviews and saves it. |

All seven original values remain together on the authorised lead detail. The original values are retained even if a counsellor later corrects a field. The sheet has no previous notes, timeline, follow-up dates, assigned staff, source creation time or Espo record ID. Import time is shown as the import date. Normal priority and an empty next follow-up apply at creation.

## Review and import

1. Open **Settings → Review lead CSV** on web or **More → Management and setup → Review lead CSV** in Staff. Use a trusted device. The review requires an online owner or administrator session.
2. Select a CSV and choose **Inspect columns**. This sends it to the CRM for in-memory inspection. A recognised sheet shows **7 columns matched**. File limits are 20 MiB and 10,000 data rows. The reverse proxy may impose a lower limit.
3. Check the phone warnings. Row numbers count records with the header as row 1. Correct local phone numbers in the sheet only when the country code is known. Review repeated phone or email, missing fields and invalid rows. Both members of a duplicate pair are blocked. Up to 20 affected row numbers are shown per list. Reselect the corrected file.
4. Choose a starting status, service and counsellor. Suggested values are **New**, **Education** and **Unassigned**. These apply to the whole batch. Only active counsellors are eligible. Unassigned records need assignment before a counsellor can work them. Use separate batches for different owners or change assignments afterwards.
5. Choose **Validate mapping**, then **Check existing target leads**. Changing the choices clears the previous check. A changed file needs a new inspection. Existing exact imports are skipped. A conflicting contact or a changed original row blocks the batch. Inspect the matching record privately. Never edit phone or email to force it past the check.
6. If all rows already exist, stop. Otherwise choose **Stage private import job** when available. This is the first step that stores the uploaded file on the server. Check the job reference and choose **Check job status**. If the response was lost, find the original reference and check its state before taking another action.
7. Review the staged count, confirm the reviewed batch, then use **Request import**. A queued job awaits the authorised worker. Check status again and run reconciliation. Confirm every source row matches, with no missing or mismatched records. Open a sample from the assigned counsellor's view and verify address, qualification and follow-up access. An unconfirmed response must be investigated using the existing job.
8. Remove the temporary selection on the device. This leaves the original in its original location. Follow the operator's retention policy for the private staged copy.

**Review only** means a capability is unavailable on that server. A successful file validation alone gives no evidence of target matches or database writes.

## Prevent duplicates during the transition

Use only one entry path per contact. When an enquiry has already been entered in Espo, let the reviewed migration or bridge handle it. Keep an interrupted historical migration and its evidence separate. No concurrent writers or operator lock recovery should be started by this procedure.

The sheet uses a dedicated source identity derived from both the normalised phone and email. Reordering rows or columns does not create new contacts. An identical upload skips the existing lead even if its live status changed. Revised values on the original row require a review. If both contact keys change, or a local number is spelled differently, an automatic match may be impossible. Use the CRM search and review potential matches before creating another lead.

## Operator handoff

Use the [deployment guide](../deploy/CRM-DEPLOYMENT.md#lead-csv-mapping-review-source-only). Keep web and the worker on the same tested revision. Preserve the current public site, private configuration, operator notes, job files and retained locks. This guide grants no permission to change production settings.

- Review uses `CRM_CSV_REVIEW_ENABLED`. Staff also needs `CRM_MOBILE_CSV_REVIEW_ENABLED`. The existing lead comparison uses `CRM_CSV_PREFLIGHT_ENABLED`. This bounded scan supports up to 10,000 target records and 64 MiB of selected fields. Exceeding a limit stops the check.
- Job storage needs a private canonical directory outside the checkout, with restricted access, encryption, backup and cleanup. Use the existing `CRM_CSV_JOB_DIRECTORY`, `CRM_CSV_STAGE_ENABLED` and `CRM_CSV_STAGE_IDEMPOTENCY_ENABLED` controls. Enable discovery and reconciliation on the release under test. Authorised execution requires the CSV execution and Espo importer gates and a supervised worker. A code push never enables a worker.
- Rehearse first using fictional data on a disposable project. Confirm the owner can stage and discover the job, another administrator cannot operate it, and an assigned counsellor can open the result. Check one duplicate, a changed row, a revoked owner, a repeated submission and an interrupted reply. Keep real data out of preview systems.
- The integration run `npm run preview:check` uses a temporary directory, local HTTP provider and an isolated child to exercise the full job path. The ordinary interactive preview intentionally disables persistent jobs. Actual storage, permissions, backups, rollback, execution and live contact matching require separate confirmation.
- If anything is uncertain, pause further requests. Preserve the original CSV, job reference, journal, lock and progress files privately. Never delete or retry an uncertain write to make the queue appear empty. Reverting application code does not undo created leads.
