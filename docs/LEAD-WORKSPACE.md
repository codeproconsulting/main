# Working through enquiries

## Numbered Espo follow-ups

**Leads** shows the number of current Espo responses, or earlier responses if all were cleared. Select the count on web or **More options → Open follow-ups** in Staff. Response text stays on the permitted enquiry. Staff hides the hint offline and on older servers.

**No date first** on web and **Show first** in Staff move assigned, active enquiries with current responses and no visible open task date or reminder to the top of the current page. This covers up to 25 results. It does not count the whole database or rule out delegated work or appointments. An incomplete task check cannot flag a lead as undated. Use **Restore order** to return to the server order. Your filters and web selections stay in place. After scheduling, refresh to confirm the flag has cleared.

Open a permitted lead. Select the EspoCRM response count to go to **Imported follow-ups**. Read current responses in field order. **Earlier responses** lists previous wording separately, including values cleared between accepted snapshots. Log a new follow-up note or schedule a task in the same section. The [migration guide](ESPO-CATCHUP.md) explains what a source export includes.

## Workload and enquiry age

Use **Reports → Enquiry workload** for current assignments. The assigned and unassigned counts add up to open enquiries. Open an owner or the unassigned queue and select an enquiry. Where you have permission, change the assignment with a reason. Return to the same owner page to see who still needs attention. A transfer moves work between buckets. The counsellor who recorded an earlier consultation keeps that credit.

- Owner pages show up to 20 owners each. Open enquiries are listed 25 at a time, newest first. A partial summary covers the first 10,000 records. An owner list can extend beyond it. An unavailable owner may have records that need review.
- **Enquiries not updated recently** groups open records by their last edit. Choose 30, 60 or 90 days. The same cutoff travels with each page and the enquiry link. After 24 hours the list starts again on page one. A call, note or task can be newer than the last edit. Use Activity or Follow-ups to check contact.
- **Time in current stage**, where enabled, uses a completed stage change. Unknown means the evidence was missing or ambiguous. Zero days means a verified change within the last 24 hours. Groups apply to the displayed page.
- On return, the selected item is highlighted if still present. A change to the assignment, stage, last edit or permission can move it away. Use **Previous** on an empty page to return to earlier results. The lists refresh online. Earlier servers can recalculate age per page or expose only the leading owners.

## Check a new contact before adding an enquiry

1. In **Leads & enquiries** choose **Add enquiry**. In Staff open **Leads** and start a new enquiry. Check the assignment shown at the top. A counsellor receives their own entry. An administrator or unrestricted manager starts with an unassigned entry.
2. Enter the customer's name, email, phone and service. Add the destination, notes and, for Education or Study Abroad when enabled, the **Study intake**. Use the same wording as the intake filter, for example `January 2028`.
3. Select **Check contact**. This searches the exact normalized phone and email within your access. The newest six distinct matches show the matching field, destination, service, stage and reference. A family can share a phone. A spelling variation or a different phone may hide a match. No match here does not rule out an enquiry held by someone else.
4. Inspect an existing enquiry before deciding. On the web it opens in another tab. If it is the same enquiry, use that record and leave the new form. On Staff, discard the saved draft from the edit screen once you know you no longer need it. For a genuinely different case select the separate enquiry option and confirm. This leaves the earlier record and its history unchanged.
5. If the contact list changes, check it again. If the connection drops after you send, keep the original form and retry. **Do not start another form** to resolve an uncertain result. The web keeps the request in the current tab while the page remains open. After a reload or lost tab search Leads first and ask an administrator to check the creation activity if uncertain. Staff keeps a protected draft on this phone. Reopen it under the same account, check the original and confirm. If an error refers to an existing education profile, have an administrator review the existing entry.

![Fictional web contact check](previews/contact-check.png)

### When Staff is offline

A previously refreshed account with offline entry enabled can keep a local draft. When queuing is available choose **Queue enquiry for later**. After reconnecting go to **More → Account and updates → Pending enquiries** and select **Sync pending enquiries**. Entries with matches pause for individual review. Open a match or explicitly confirm a separate enquiry for that item. A change in account access, a connection failure or a CRM without the required support can keep it pending. Never clear app data to resolve a pending submission.

### Pilot check

Use a test workspace with fictional entries. Add an Italy enquiry on web. On Staff use the same contact for Germany with a different intake. Open the existing match, return, check again and create the distinct case. Search by the two intakes. Verify one case per intake, the correct owner and an unchanged first record. Repeat offline with an existing contact and verify it pauses before creating anything. Check that another counsellor cannot see the first counsellor's records in contact checks.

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

## Enquiry reminders

A manual reminder is the next review date on one open enquiry. An assigned task has its own deadline, owner and completion state. Both can be due at the same moment. Closing, moving or clearing the reminder leaves the task alone. Imported notes remain separate from scheduled work.

1. From the dashboard or **Follow-ups → Enquiry reminders**, choose **Overdue**, **Today** or **Later**. Today starts at the displayed cutoff and ends at Pakistan midnight. Later includes midnight. The counts cover the current access scope across pages. A page holds up to 25 entries in date and ID order. Refresh for a new cutoff after an hour or when the office date changes.
2. Counsellors see assigned enquiries only. Owners, admins and unrestricted managers can switch between Everyone, Mine and Unassigned. Team-restricted managers and publishing staff do not have this workflow.
3. Open a row or select the reminder in an open enquiry. Check any separate task date, use the Pakistan office date and time picker or clear an existing reminder, enter a reason of up to 500 characters, review and confirm. Creating a reminder without a prior date starts on the enquiry. A required next action must remain covered.
4. To reopen a closed enquiry, choose an open stage in Lead management or Edit. If it needs a new next action, select the optional future reminder, enter a reason and confirm the date. The stage and date save together. Leaving the date blank preserves the prior reminder. The server still checks next-action policy.
5. Check the new date and the reason in activity. If another person has edited the enquiry, reload and compare their change before saving again. If the result is uncertain, reopen first. Do not retry a write until the result is known. Escalate a retained review lock to the operator.
6. On Staff, use Today, Tasks or the enquiry's Follow-ups. Changes need a connection. The app refreshes the matching saved copy after acknowledgement, retaining its expiry. If a copy cannot be refreshed, reopen the live enquiry before relying on it offline.

**Pilot before promotion.** Start with the [read-only aggregate check](../deploy/CRM-DEPLOYMENT.md#manual-dates-and-task-totals). Verify date queries against the target Appwrite version on a staging copy. Check the existing lead string field `nextFollowUp`, UTC formatting, stage and owner filters, date range counts and date/ID ordering for a counsellor and an unrestricted manager. Compare a seeded midnight boundary, an empty scope, multiple pages and one same-time task. Investigate unsupported date shapes or an index requirement separately. No historical rewrite, schema change, outbound message or background job is part of this feature. Deploy the compatible CRM before releasing the Staff change. Older clients keep the existing enquiry and task paths.

## Follow-up task counts

**Overview** and **Follow-ups** on web and **Today** and **Tasks** in Staff can show counts for all open tasks, overdue work and the next 24 hours. These are tasks. The independent enquiry reminder list uses the office day instead. Tasks due exactly at the displayed cutoff go into Overdue. The next window ends 24 hours after that cutoff, including the end instant.

- Open a count to review its queue. The same cutoff follows date-filtered pages. Use Refresh times on web or Refresh on Staff for a new clock. Refresh also picks up new assignments. The list can change while it is open.
- The queue applies active type, priority and permitted assignee filters. Opening from Today starts without those filters. Global management includes open records that may need an assignment repair. Counsellors see only tasks whose enquiry is still theirs or has a valid delegation. A page may be empty after an assignment change. Use Next when available.
- A plus sign means a minimum. The personal scan checks up to 1,000 matching task records including any no longer visible. It never exposes a count of inaccessible assignments. The list remains paged beyond this limit. If counts are unavailable use the list directly. Offline filters cover saved rows only.
- This path uses the existing server date-filter capability. Keep it disabled on unverified data. Follow the [deployment guide](../deploy/CRM-DEPLOYMENT.md) for the date-format preflight, query support and pilot. An older service keeps the previous navigation.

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

## Return to a follow-up list

Use **Follow-ups** on the web or **Tasks** in Staff. Select a time window and, where available, the owner, task type or priority. Open a task or its enquiry. Use the labelled Back control to resume the same page. The web list also restores keyboard focus on browser Back. On Android the hardware Back button honours the editor and its unsaved changes. A task opened from inside an enquiry goes back to that enquiry first.

- On the web, completed and cancelled lists, one enquiry’s history and a team queue each keep their own navigation. An open-work filter does not carry across to a different status. Staff retains the history page when returning to history.
- On the web, finish or discard your task draft before working on another outcome or delegation. Trying to leave offers **Keep editing** and **Discard and leave**. Use Escape to keep the text. Reloading or closing the page can lose an unsaved draft. Copy the text before refreshing a conflict.
- **Open enquiry follow-ups** requires independent enquiry access. Staff with task-only access see the permitted contact information only. If access changes, sign in again or refresh when prompted.
- A moved or completed task can leave the current page. Check the notice and use **Previous** if the page is empty. Returning to a date window older than a day restarts it on page one. New work can change the results within the window.
- When Staff confirms a save but cannot refresh, choose **Retry list**. This reloads the filtered page and Today. If the save itself is unconfirmed, reload the task to check its outcome before trying again. A full workspace refresh replaces the saved offline copy and resets list filters.

## Read a reminder without completing work

Open **Reminders & updates** or open the unread count on Staff Today. All and Unread apply to the current page. A reminder can disappear when the linked work is reassigned, rescheduled or completed. A team reviewer sees only current reviews for their active team.

- **Find older unread** checks up to four more stored pages. It skips read entries and work that is no longer current or accessible. When a page has no matches, the inbox tells you if older pages remain. You can search again from that point or page normally.
- Opening the linked item leaves its read status unchanged. Acknowledging an item changes only its own read status. It never closes a task, updates an enquiry or sends a message.
- On web, marking a row read in Unread moves keyboard focus to the next remaining reminder, the previous one at the end, or the page status when the list empties. The All view keeps focus on the same record. Newest reminders returns to the first page.
- On Staff, Previous reminders returns to the page you visited before a search. After **Reminder marked as read**, **Retry inbox** reads the list again. If the confirmation is missing, reload the list to check the record before acting.
- Follow-up counts include work that has already been acknowledged in the inbox. They will only fall when the task changes or leaves the selected scope.

### Reviewing overdue follow-ups from reminders

Open **Reminders → Preview overdue digest**. This is a live, personal list, even for a manager. Opening or refreshing it does not mark reminders read, send an email or change a subscription. A page checks up to 25 candidates. If some have moved or become inaccessible, use **Next page** even when the current page is empty. A temporary read failure offers a retry for that same page.

Select a follow-up. When task details are enabled this opens the task. Otherwise the CRM opens your enquiry at its follow-ups. A delegated task never gives extra access to the enquiry. Use the return link to restore your page and row. A completed, rescheduled or reassigned item may have left the page, in which case the page status explains the change. Back to reminders restores the original inbox page and unread filter.

Staff has the same preview under personal Reminders on a compatible server. Each row is one tap target. Back from a task rechecks its page and marks a remaining row **Last opened**. Email settings have their own explicit save, independent of viewing overdue work.

## Find and book an appointment

Open **Appointments** for **Upcoming**, **Past** or **All records**. Upcoming includes booked meetings in progress. Past includes meetings whose end time has passed. All records includes future cancellations. Use the weekly calendar for a specific office day. A meeting over midnight appears on both days. The office calendar follows Pakistan time. The detail view labels the staff display time. A date boundary is retained across pages for up to one hour. Refresh for a new boundary when a meeting starts or ends or the current list expires.

1. Choose your own appointments or the wider view allowed by your role. Team pages use reference order. The time sort, totals and conflicts shown on a limited page only describe that page. Restricted team managers cannot create a booking here.
2. Choose **Create appointment** in the list or weekly calendar. Search for a name, exact email, full phone number or a reference with the `ref:` prefix. Use at least three characters. Compare the reference, service, destination and stage. A contact match alone does not identify a person. Assign unowned enquiries first. For a duplicate, use the retained record.
3. Choose the matching enquiry. When starting from a specific calendar day, verify the suggested date and replace the default 09:00–09:30 PKT slot as needed. A suggested time does not reserve it. Check the assignee's availability, service, start, end and optional attendees. Review any visible reminder settings and supply the required reason. **Book appointment** submits one booking. Back returns to the originating list or week. If its filters exclude the new booking, use the appropriate scope and date to find it.
4. Use the linked enquiry to review history. Return to the same booking. Make a time change or record an outcome separately. End must follow start. Save or discard a draft before changing attendees, service or reminders. Closed records retain the original schedule and outcome. Adding an attendee does not send an invitation.
5. On a conflict, reopen the current record and reconcile the change. If a write could not be confirmed, check the current record and its history before trying again. Never create a replacement to work around a timeout. If a date view is unavailable, check **All records** and report the failed date filter.

On Staff use **Book a meeting** from the appointment list or week. Select an enquiry and confirm the slot in the native form. Local drafts, when enabled, reserve no time. **Saved agenda** is a read-only snapshot with a separate expiry. An ongoing meeting remains visible until its end. A partial list cannot establish that a time is free. After a confirmed booking or change, returning to Today or Saved agenda requests fresh data once. If that read fails, **Retry agenda** requests the latest data without resending the booking. A failed offline save needs **Refresh workspace** while connected.

## Application deadlines and returning to a case

Open **Applications & cases**. Start with your assignments or the permitted management scope. Use the stage and **All dates**, **Overdue**, **Due today** or **Next 7 days**. The latter two start at the instant printed above the list, ending at the next Pakistan midnight or after the seventh calendar day including today. Overdue means before that instant. Closed stages stay under All dates. A saved time boundary expires after an hour. Refresh starts again at page one. Access and case state are checked on each visit.

Each row shows the enquiry, case reference, institution or visa category, course, destination and intake when recorded. Compare the reference before selecting a case for someone with multiple applications. Following the enquiry, checklist, tracking or linked work and using the return action restores the view. If a changed case is outside that page, review the notice and refresh. Restricted managers stay in the team queue and have no access to the full enquiry.

To start a case, choose **Create application**, enter three or more characters and select a matching enquiry. Search text stays out of the address bar. A partner may prefill the institution. Confirm the destination, course and intake before creating the application. The directory return selects the same partner. A duplicate enquiry has to be resolved through the retained record.

Progress and reminder settings are separate saves. A missing reviewer requires a fresh selection or an explicit choice of no reviewer. Reviewer assignment does not grant case access. A closed case stops upcoming deadlines. A requirement checklist belongs to the enquiry. Compare the proposed categories before applying a matching template. Cancelling keeps the current requirements. Internal task creation does not contact the customer. Email review, queueing and delivery have separate controls.

Staff keeps search and filter position in memory. **Search this page** matches only the current page of the filtered results. On an older server, stage and deadline matching may also be limited to that page. Open **Case tool** for the available actions. Save or discard edits before switching. A failed or uncertain write needs a fresh read before retry. After a confirmed change, reopen Today or Saved to update the agenda. Saved views are read-only.

### Case tracking and linked tasks

Check the institution, course, intake and reference on the case before editing. Tracking details preserve line breaks. Saving the next action as text does not schedule a reminder. Open case follow-ups to set the task title and due time. The CRM can open the enquiry's other open tasks when that permission is available. A restricted manager uses the team tools. In Staff, opening a linked task retains its case page. If a new task is acknowledged, use **Open created follow-up** to inspect it. If confirmation fails, keep the draft and check history before retrying.

## Find consultation credit

In **Operational reports → Consultation tracking**, set the inclusive dates, destination or recorded counsellor. **Compare credit** groups completed sessions. If a counsellor held five Germany sessions and three Italy sessions, that is eight sessions even if a customer attended twice. A change of enquiry owner does not transfer credit. A team manager sees their team’s current enquiries.

Select **View sessions** and then an enquiry. The selected consultation is shown above history, even when it is older than the first page. **View enquiry** opens the full record. Use **Back to consultation report** to restore the filtered page. **Back to all matching groups** returns to the prior comparison. If ownership or access changed, refresh the report.

Counsellors use **My consultations → Summarize by destination** for their own credit on enquiries still assigned to them. This can be smaller than historical management credit. **Download summary CSV** covers the entire applied period. Personal files contain destination counts. Management files include counsellor names and references. Downloads require complete results and enabled access. Narrow the dates if the coverage warning appears.
## Compare conversion, applications and document readiness

Managers can open **Reports** and select a creation period of 3, 6, 12 or 24 months. Both cohort reports use UTC months up to the check time. The comparison action keeps the selected period when both reports are enabled. Totals can move between scans.

* **Converted-stage cohorts** counts current Converted enquiries. Source and campaign are two breakdowns of those same enquiries. Do not add the groups together. The top 20 labels are shown separately, with any remainder included. An empty campaign means no displayable consented attribution.
* **Application cohorts** counts enquiries with any linked case. Two enrolled education cases for the same enquiry count once towards enrolment and twice in the stage list. Unknown outcomes leave the enrolment denominator unless another case already confirms enrolment. A dash indicates an empty denominator.
* **Document readiness** groups required categories on each application by ready, missing, awaiting review and needs attention. A missing checklist or an inventory over 100 documents stays unassessed. Open an application, review the checklist and use Back to return to the same page and highlighted row. If access or order changed, review the refreshed page.

Cohort reports exclude marked duplicates, malformed duplicate markers and earlier, future or invalid dates. A partial scan hides rates and export. Document readiness totals and CSV apply **only to the current page**. This file includes institution names and application references. Share only with an authorised recipient. Refresh if a report changed before export.
