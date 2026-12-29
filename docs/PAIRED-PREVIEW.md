# Run the CRM and Staff app together

The paired preview uses the actual React Router build and the current React Native screens. The browser and Android emulator share one temporary set of fictional records. Changes move between the two clients when you refresh. No staff account, VPS, Appwrite credentials or Expo cloud build is needed.

## Open it on the development Mac

Open **Start Both.command** in the sibling `ProConsulting-Preview` folder. Alternatively run `npm run preview:paired` in the `main` checkout. Allow the emulator to finish booting. The role chooser opens at [the local CRM](http://127.0.0.1:4173/). Choose a role in each window. Keep Terminal open. Press Control-C there to stop both servers and clear the shared sample. The next run starts fresh.

An existing emulator stays open. If a ProConsulting emulator is already running without a visible window, close that preview first. Only `ProConsulting_API_36` is eligible for ADB forwarding. The launcher never targets a physical phone. To run just the browser, use `npm run preview:paired -- --web-only`. If the Android SDK or Expo Go is missing, the web address still works while the terminal stays open.

## Check a private saved view

With Owner on both clients, apply Education and Italy on web and save a private view. On Staff open Leads → Saved views → Refresh. Verify the field names, open the result and check its count. Rename on Staff and refresh web. Confirm the other role cannot see it. Remove only this sample view and check that the active filters remain applied. Test with the private preview and its disposable storage.

For the paired Android build, the launcher waits for the role chooser to render. A resumed Expo window alone can still be loading. Only the temporary development project sends a local readiness signal. The launcher can restart Expo Go in an emulator it just created after an error. It leaves an existing emulator’s process alone.

## Schedule and verify follow-ups

Choose Owner. In Staff use **Leads → Select enquiries**. Select the first sample page and choose **Schedule follow-ups**. Enter a title, choose Tomorrow at 10 am PKT, then select an advance reminder. Confirm the excluded unassigned row. Review and schedule once. Open Tasks. On web refresh Tasks. Match both names and references under the same title and date. Check that the original reminder and any earlier open task are intact. The launch process lets Expo initialise before retrying a stalled Android intent once.

## Try these handoffs

1. Choose **Owner** twice. Open **Finance** in the browser and **More → Finance** in Staff. The starting month shows PKR 13,000 spent against PKR 15,000. Add PKR 2,500 rent for today's date on Android, then save the draft. Refresh the web page. The total still excludes the draft. Review the saved draft and press **Record expense online**. In this preview the online service runs on this Mac. Refresh the web page to see one rent entry and PKR 15,500 total. Change the web budget to PKR 18,000. Reload the month in Staff and check PKR 2,500 remains.
2. Sign out on Android. Choose **Editor → Open blog studio → Studying in Germany → Edit article blocks**. Change the heading, preview and save. Select **Publishing → Submit for review** and confirm. Choose **Publisher** in a fresh browser tab at the preview root. Open **Blog studio** and inspect the updated article in review. Leave the public provider unchanged.
3. A **Counsellor** sees one assigned enquiry. The **Team manager** sees the team calendar and applications. Compare these with the owner, who can review three enquiries and consultation credits for Germany and Italy. Only the owner can see Finance.
4. **More → Pending work** separates device drafts and unconfirmed submissions. Check a queue before sending and refresh the destination after a change. Stop the preview only when finished with these temporary examples.

## Try the enquiry list

Run `npm run preview:leads` after the web build. A separate loopback-only fixture adds 44 fictional records for page two, focus restoration, edits and manager access. It exits automatically. In the normal paired owner preview, follow [the enquiry workflow](LEAD-WORKSPACE.md) to select the first two enquiries and set priority to High. Only one requires a change. Return and refresh the other client.

## Test sign-out and local removal

Choose Owner, open Account and updates, and review the saved workspace. Cancel the first removal to retain the copy. Confirm a second removal, wait for the workspace to stay removed, then explicitly refresh to save a new copy. Pending work and expense drafts stay separate. After signing out choose Editor. Finance, enquiry records and another account’s pending work must be absent. If the device reports incomplete removal, unlock it and retry before switching users.

The developer launcher uses fresh isolated storage keys on each run. To test a cold reopen with the same saved copy, keep the original Terminal running and relaunch the current preview on the same emulator. Stopping the launcher resets the sample. Do not use the Wi-Fi launcher for these operations.

## Prepare a second Mac

Keep the checkouts in sibling directories named `main` and `Proconsulting-App`. Use Node 24. Install the locked dependencies with `npm ci` in each clean checkout. Run `npm run build` in `main`. The paired Android path uses Android Studio's SDK, the named API 36 emulator and SDK 58 Expo Go. No generated Android directory is needed. Run `npm run preview:check` in `main` to test the current mobile API client against a new temporary server with its own records. It exits automatically.

If the CRM build is missing or older than the source, rebuild before opening. If 4173 or 8091 is in use, stop your earlier preview. No occupied ports or existing ADB mappings are taken over. If the browser goes to the ordinary staff login page, return to the local root. Never type real credentials into a preview.

## Boundaries

- The two servers bind to loopback. The CRM runs with an isolated configuration, a random test store port, an outgoing request restriction and in-memory identities. No production startup script, worker, import or migration runs. The role selector exists solely in the test harness. The temporary mobile tree has a distinct app identity, a private cache and an isolated secure storage prefix. It is removed on normal shutdown.
- These examples exercise real application routes with a limited in-memory substitute for storage. They cannot validate real Appwrite indexes, scanner infrastructure, Ghost migration, provider delivery, real-device lifecycle or signing. Use fictional information only. An unsupported service may return an error.
- The standalone sample APK and offline HTML files are independent demonstrations. They do not share the temporary workspace. **Start Staff on Wi-Fi.command** opens the connected development client instead. It requires a real staff login and can modify the live CRM. Never use that launcher for synthetic writes.
- Keep preview scripts, servers and archives off the VPS, out of PM2 and outside any public web root. For actual release steps see [the operator guide](../deploy/HAMY-CRM-HANDOFF.md), [CRM deployment](../deploy/CRM-DEPLOYMENT.md) and [PKR adoption](../deploy/FINANCE-PKR.md).

## Check icon and text alignment

After a CRM build, run `npm run preview:layout` with local Chrome or Playwright Chromium installed. The check launches its own disposable server and six fresh browser contexts. Only loopback preview requests are allowed. It covers the role menus, a sample lead form, keyboard dismissal and seven viewport widths from 320 to 1366 CSS pixels. It reports split control labels, icon alignment, clipping and page overflow without saving lead details. Individual role permissions and larger user text still need a review on the target devices.

On the Android preview, open Leads, the first sample enquiry and Follow-ups. Schedule a task using the calendar and clock. Confirm the PKT summary and save once. Choose Add another follow-up for a distinct task. Log a follow-up note and check the CRM timeline, then reopen Staff from the same running preview. Edit the stage and search for Converted. One complete tappable choice should stay visible above the keyboard. Cancel the edit. Check the compact menu via More, including the Reports sheet and the Finance search result for Owner.

## Rehearse Android recovery from the browser

The paired chooser offers six roles. Try **Administrator** for team access without Finance and **Owner** for the complete sample. With the launcher still running, open [Test Android recovery](http://127.0.0.1:4173/__preview/connection) in another tab. These controls affect only the paired mobile service. The browser CRM still works, so you can independently check the result. Never use real applicant or financial information here.

| Choose | Try on the Android preview | Verify |
| --- | --- | --- |
| Take Android offline | Refresh a previously saved workspace, then queue a follow-up. | The saved view remains available within its existing access window. Choose **Online** and retry pending work. Check the timeline once. |
| Slow access checks | Put Staff in the background and return. | The previous private screen stays covered while access is rechecked. |
| Lose one expense reply | Record a reviewed expense once. Refresh web Finance before doing anything else. | If the phone cannot confirm delivery, check the saved expense status and resolve the matched draft. Check for one entry in the ledger. |
| Lose one follow-up reply | Submit a follow-up. Check the timeline on the web, then retry the same pending item. | One update appears. The pending entry clears on confirmation. |
| Lose one application reply | Open a case, change its stage and save. Check the same case in web CRM. | The new version is visible there. Reload the phone before another edit. A stale replay conflicts. |
| Deny one checklist read | Open an application’s document checklist. | The read is denied once. The case and checklist remain unchanged. Reopen with the correct role. |
| Deny one access check | Background and return to Staff, or refresh the workspace. | The old account closes. Select **Editor** and check that no previous enquiries or Finance data appear. |

Lost replies are simulated **after** a successful save. Do not create a second item. The denial and lost replies are each consumed once. Select **Refresh status** to see what is still active. **Online** resets the simulation immediately. Other settings expire after ten minutes. The offline setting simulates an unavailable service, without changing the Mac or phone network. Keep all preview controls on this Mac.

## Espo arrivals

The local preview creates its own fictional blocked Espo comparison outside the checkout. As an owner or admin, open Review lead CSV and expand Comparison details. The four new arrivals and two historical gaps are synthetic. Other roles cannot retrieve the report. Preview starts no sync reader and has no access to a real migration journal.

## Check follow-up navigation and recovery

After building the CRM, run `npm run preview:paired -- --task-pages` from the web checkout. The extra pages, enabled task options and example assignments exist only in the local preview process. Close the normal preview first. The automated web check is included in `npm run preview:leads`.

1. Choose the sample owner in Staff. Open **Overdue**, filter by **Email**, go to the second page and open a sample task. Use **Open enquiry follow-ups** and then Back. Confirm the same day, selected filters, row and page. Try hardware Back with unsaved text and keep editing.
2. Complete one sample task. In the local preview browser open **Test Android recovery** and choose **Fail one task list read** before closing the editor. Return to the list. The confirmation and **Retry list** should appear together. Retry once. Verify the total fell by one, the task left the page and its recorded outcome appears once in history.
3. On the web, use a filtered page, visit an enquiry, then use browser Back. Compare the focused link and scroll position. Repeat using a task, its linked enquiry and the labelled Back link. Check a completed record separately.
4. Stop the launcher with Control-C. This discards sample writes. The exercise never grants access to a live account or starts an importer.

## Rehearse older unread reminders

Run `npm run preview:paired -- --reminder-pages` after the current build. Sign into the isolated Owner role on the web and Android previews. The first page has two unread reminders and the middle page has only a read reminder. The last page has two unread reminders. The other stored references have no current task.

1. Open the unread summary on Today. Use **Find older unread**. Confirm that the older page has two reminders and Previous reminders returns to the last page visited.
2. In the browser's **Test Android recovery** panel select **Fail one inbox refresh**. In Staff, mark one reminder read. Check the success message and use **Retry inbox**.
3. Confirm one older unread reminder remains, switch to All and open the linked task. Its status must still be Open. Android Back should return to the older page. Today should show three unread reminders.
4. Web keyboard checks, same-page focus and older results also run under `npm run preview:leads` on fresh fictional data. This fixture cannot enable the production worker.

### Personal overdue preview

Run `npm run preview:paired -- --digest-pages` for disposable overdue items and older unread reminders. Choose the owner, open the unread list from Today, find older reminders, then preview the overdue digest. Open a task on page two and go back. Verify the same page and row are indicated. Complete the task, go back and check that the changed row has left the page. Return to the older unread list. This is a local fixture. It neither activates a worker nor sends email. The automated browser counterpart runs with `npm run preview:leads`.

## Appointment rehearsal

Use a current web build and the sibling Staff checkout. Run `npm run preview:paired -- --agenda-pages` from the CRM checkout. This option adds fictional appointments to the disposable in-memory server. It includes a meeting in progress, an ended meeting, a cancellation, multiple pages, a midnight crossing and a long title. Use a sample owner, never a live staff identity.

- Open the ongoing meeting from Today, return to the list and compare Upcoming, Past and All records. Switch scope and use a second page. Open a record, view its linked enquiry and return twice. Confirm the same page and row or a change notice.
- In the weekly calendar choose a day and create a booking. Search for the sample enquiries. An unassigned record must not be bookable. Choose an assigned enquiry, verify the date and book an unused slot. Read it back from the other surface. A booking makes no email request. Do not infer reminder delivery from this exercise.
- Check the restricted manager separately. No organisation-wide scope or create shortcut is offered. Use the existing dedicated team calendar on Staff.
- On Staff, return to Today after a confirmed booking and inspect the personal agenda. A booking for another counsellor belongs on that counsellor’s agenda. Offline, use the existing saved copy and check the partial coverage and expiry text. No saved result reserves an appointment.

`node scripts/check-appointments.mjs` runs the browser version on an ephemeral port. It is included in `npm run preview:leads`. It uses synthetic roles and asserts the exact search and booking submissions.

## Case queue and checklist

After building the CRM, run `node scripts/open-paired-preview.mjs --case-pages` from the CRM repository. Add `--web-only` for browser checks without Android. This uses the synthetic provider and separate Staff preview. The fixture includes more than one page of overdue applications, a future pair for the same enquiry, a former reviewer, partner results and matching checklist requirements. Start a new preview to reset it.

Use the owner role. Follow an overdue entry on page two, cancel a proposed template, then apply a matching one and check the return focus. Check reminder eligibility before and after withdrawing one of the future cases. Verify the second course is still visible. As a restricted manager, check that scope and new-record actions stay restricted. `node scripts/check-cases.mjs` runs the browser scenarios in isolation and `npm run preview:leads` includes them. No preview authorizes a production change or sends a customer message.

In the same case test, save two lines of conditions, schedule an internal follow-up and open it. The task's return link should keep the case page, application filters and selected application. The next-action note alone must never schedule work.

## Consultation credit and return

After a current CRM build, run `npm run preview:paired -- --consultation-pages`. Add `--web-only` for a browser session without the emulator. The preview seeds 37 fictional sessions. Owner sees all 37. The restricted manager sees 36 on the team web report. Counsellor sees 34 on enquiries still assigned to them. For 1 through 8 February 2026, select Preview Counsellor. Check Germany 5 and Italy 3, with Germany 2 for Preview Adviser when the staff filter is removed. The personal Germany count is 4.

Open a session from an Italy group and return. Check that session date, filters, selected row, summary and original page remain reachable. On a personal report compare the second page of 9 with the total of 34. Cancel any share prompt. The disposable browser rehearsal `node scripts/check-consultations.mjs` uses an ephemeral local server and checks both authenticated CSV responses.
