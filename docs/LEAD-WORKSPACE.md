# Working through enquiries

## Find a record and return to it

On the web open **Leads & enquiries**. In Staff open **Leads**. Apply the search and any filters, then open an enquiry. Browser Back, **Back to results** and Android Back return to the same applied search and page. Staff retains the scroll position and highlights the record. A saved change can move the enquiry out of the result. A notice explains when the lead is no longer on that page. Check the count before starting the next action.

Free text stays in temporary screen memory and goes in a read-only POST. The web shortcut in history contains a location reference. A full reload, new tab, sign-out or change of access can start a fresh search. Use saved views for supported structured filters. If refresh fails use the results retry control. Check the current scope before editing. A saved offline page does not provide online bulk actions.

## Review several changes

1. A manager with permission can check individual rows or select up to ten from the current web page. In Staff choose **Select enquiries** to review the current results online. If the server still shows the older **Update enquiries in bulk** action, search and select inside that tool. A fresh page is required if the selection changed.
2. Choose **Edit selected** or proceed to changes in Staff. Set a stage, priority or counselor. A blank choice keeps that value. Enter a reason for assignment or a change that requires a closure reason. Round robin is a separate assignment for eligible, unassigned enquiries.
3. Check each name and reference. Read the old and new values. Unchanged rows are omitted. Return to edit to correct a choice. Apply once. The count refers to the proposed writes, never every match in the CRM.
4. Review each outcome. The operation is not atomic. Saved changes stand. Refresh anything skipped or changed. Check the enquiry history before retrying any uncertain result. The service stops on lost access or an uncertain write and marks subsequent rows unattempted. Never resend the entire selection blindly.

## Release and rollback

Use the [CRM release guide](../deploy/CRM-DEPLOYMENT.md) and [signed Staff procedure](../deploy/STAFF-ANDROID.md). Keep the public site, Ghost delivery and import workers unchanged. No new database fields, background job or native modules are required for this flow.

- Deploy and exercise the CRM first. Preserve existing permissions and feature flags. Manager access and the existing `CRM_MOBILE_BULK_LEADS_ENABLED` flag govern Staff bulk edits. Optional filters keep their own gates. The server advertises `bulkLeadPageAvailable`, accepts a read-only POST to `leads-bulk-page` and accepts an optional filtered view on `leads-bulk`. Existing clients can continue using the earlier request shapes.
- In a controlled trial use synthetic leads. Confirm the target can sort by creation time and reference, return to a contact on page two, exclude a concurrent edit, change just one row in a mixed selection and deny a counselor bulk access. Check both an older client and a matching new one. After rollback refresh the workspace so capabilities reload.
- On the development Mac run `npm run session:verify`, `npm run preview:leads`, `npm run preview:check` and `npm run preview:layout`. Follow [paired preview](PAIRED-PREVIEW.md) for an isolated manual check. In Staff run typecheck, lint, tests, both bundle exports and `node scripts/check-android-update.mjs`. A matching fingerprint is only a prerequisite. Publishing and physical-device acceptance are separate.
- For rollback restore the prior CRM build, refresh Staff and use the previously verified update for the same runtime if necessary. Review ambiguous writes in the CRM. Changing code does not undo saved changes.

## Local preview

[Desktop queue](previews/lead-queue-desktop.png) · [Phone-width queue](previews/lead-queue-compact.png). Both use fictional records.
