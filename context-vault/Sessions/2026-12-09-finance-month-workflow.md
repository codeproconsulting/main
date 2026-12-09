# Mobile finance month workflow

Native Finance stages previous/next month navigation through the existing unsaved-draft guard, a device-local today shortcut for expense dates, and an explanation when the entered date is outside the displayed month. After a successful save it selects the expense's actual month so the owner can load the relevant entries. Synthetic tests cover year boundaries, invalid month navigation and a cross-month expense. The device clock is advisory and the date remains editable; the server validates the final date. Actual device and release acceptance remain pending. [[../Feature Ledger]]

Read-only unauthenticated probes returned HTTP 200 for CRM login and Appwrite version, and HTTP 401 for the correct mobile monthly/yearly Finance routes. Authentication is required, so these responses do not prove Finance is provisioned or operational. No target data or configuration changed.

Native typecheck, lint and 308 tests passed. The focused interaction covers a December-to-January navigation and saving an expense dated in a different month; real navigation guard, device clock and device behavior remain pending.

A focused interaction using the actual navigation guard confirmed that an unfinished expense triggers a discard prompt before changing month; cancelling retains the draft, and confirming loads the adjacent month. Device behavior remains pending.
