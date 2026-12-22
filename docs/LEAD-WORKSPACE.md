# Working through enquiries

## Find a record and return to it

On the web open **Leads & enquiries**. In Staff open **Leads**. Apply the search and any filters, then open an enquiry. Browser Back, **Back to results** and Android Back return to the same applied search and page. Staff retains the scroll position and highlights the record. A saved change can move the enquiry out of the result. A notice explains when the lead is no longer on that page. Check the count before starting the next action.

Free text stays in temporary screen memory and goes in a read-only POST. The web shortcut in history contains a location reference. A full reload, new tab, sign-out or change of access can start a fresh search. Use saved views for supported structured filters. If refresh fails use the results retry control. Check the current scope before editing. A saved offline page does not provide online bulk actions.

## Reopen a private view on either device

1. Apply the stage, priority, country, service and other supported filters you need. Open **Saved views** in Leads. Only applied criteria appear. Unsubmitted filter edits, free-text search, local sort and the page number are excluded. Communication filters need separate support. Clear an unavailable criterion explicitly.
2. Check the criteria and use **Save current filters** on web or **Save current view** on Staff. With naming enabled, give it a descriptive private name such as *Italy · Autumn intake*. Use up to 64 characters and omit personal or contact details. Existing views have automatic labels until named. One set of filters needs only one view. Use **Rename** to change its label.
3. Open Saved views on the other device and refresh the list if needed. Find a view by name or criterion when the search box appears. **Open view** loads page one using the current account permissions. **Active** means the applied filters match and there is no extra text search. Current matching records may change over time.
4. Removing a view asks for confirmation. The action only removes that private shortcut. Saving, renaming and removing leave the current results intact. An unavailable team, assignment, permission or changed view can prevent opening. Refresh and check with the administrator if access changed. Staff offers the original request for retry after a lost response. Check saved views first if unsure. View management requires an online connection.

[Phone-width web preview](previews/private-views.png)

## Review several changes

1. A manager with permission can check individual rows or select up to ten from the current web page. In Staff choose **Select enquiries** to review the current results online. If the server still shows the older **Update enquiries in bulk** action, search and select inside that tool. A fresh page is required if the selection changed.
2. Choose **Edit selected** or proceed to changes in Staff. Set a stage, priority or counselor. A blank choice keeps that value. Enter a reason for assignment or a change that requires a closure reason. Round robin is a separate assignment for eligible, unassigned enquiries.
3. Check each name and reference. Read the old and new values. Unchanged rows are omitted. Return to edit to correct a choice. Apply once. The count refers to the proposed writes, never every match in the CRM.
4. Review each outcome. The operation is not atomic. Saved changes stand. Refresh anything skipped or changed. Check the enquiry history before retrying any uncertain result. The service stops on lost access or an uncertain write and marks subsequent rows unattempted. Never resend the entire selection blindly.

## Schedule one follow-up per enquiry

1. While online, select up to ten enquiries on the same filtered page. Choose **Schedule follow-ups**. A manager may have permission to schedule without having access to bulk edits.
2. Review the names, references and assignees. The scheduler skips unassigned enquiries and those marked Lost, Not eligible or Archived. Assign a counselor or resolve the status first where appropriate.
3. Enter one title, choose the date and time in Pakistan time (PKT) and, if enabled, choose an advance reminder. Review the exact time, reminder and count. Only the final confirmation creates tasks. Each eligible enquiry gets its own internal task for its current counselor. This action sends no customer message.
4. Read the outcome for every enquiry. For a conflict, reopen current data first. If confirmation is missing, check **Tasks** and that enquiry’s history before trying again. A new selection starts a new request and can create another task. Leave confirmed tasks alone.
5. Back in Leads, the next open task and the manually set reminder are separate. Earlier tasks stay visible first. **Check tasks** means the summary is incomplete. Open the enquiry for its task list. In online Tasks, match the name and reference to tell repeated titles apart. A reassigned, restricted or delegated record can omit that label. Confirm access before recording an outcome.

## Release and rollback

Use the [CRM release guide](../deploy/CRM-DEPLOYMENT.md) and [signed Staff procedure](../deploy/STAFF-ANDROID.md). Keep the public site, Ghost delivery and import workers unchanged. The filtered list and follow-up scheduler need no new database fields or native modules. Optional private names require the additive field below.

- For private view names, review the [scoped Appwrite change](../deploy/CRM-DEPLOYMENT.md#private-lead-views). Keep naming off until the field is available. Existing filters and old clients remain usable.
- Deploy and exercise the CRM first. Preserve existing permissions and feature flags. Manager access and the existing `CRM_MOBILE_BULK_LEADS_ENABLED` flag govern Staff bulk edits. Optional filters keep their own gates. The server advertises `bulkLeadPageAvailable`, accepts a read-only POST to `leads-bulk-page` and accepts an optional filtered view on `leads-bulk`. Existing clients can continue using the earlier request shapes.
- For scheduling use the existing `CRM_BULK_FOLLOW_UPS_ENABLED` switch and, for Staff, `CRM_MOBILE_BULK_FOLLOW_UPS_ENABLED`. The app checks `bulkFollowUpPageAvailable` separately. The existing `CRM_TASK_REMINDER_OFFSETS_ENABLED` switch controls optional offsets. Confirm the reminder worker and delivery separately. An entry in Tasks proves only scheduling. Older Staff clients keep their original request shape. The new Staff app keeps its earlier scheduler on older servers.
- In a controlled trial use synthetic leads. Confirm the target can sort by creation time and reference, return to a contact on page two, exclude a concurrent edit, change just one row in a mixed selection and deny a counselor bulk access. Check both an older client and a matching new one. After rollback refresh the workspace so capabilities reload.
- On the development Mac run `npm run session:verify`, `npm run preview:leads`, `npm run preview:check` and `npm run preview:layout`. Follow [paired preview](PAIRED-PREVIEW.md) for an isolated manual check. In Staff run typecheck, lint, tests, both bundle exports and `node scripts/check-android-update.mjs`. A matching fingerprint is only a prerequisite. Publishing and physical-device acceptance are separate.
- For rollback restore the prior CRM build, refresh Staff and use the previously verified update for the same runtime if necessary. Review ambiguous writes in the CRM. Changing code does not undo saved changes.

## Local preview

[Desktop queue](previews/lead-queue-desktop.png) · [Phone-width queue](previews/lead-queue-compact.png). [Follow-up review](previews/lead-schedule.png). All use fictional records.
