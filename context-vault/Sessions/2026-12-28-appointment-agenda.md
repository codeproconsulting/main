# Daily appointments and saved agenda

[[../Session Wall]] · [[../Feature Ledger]] · [[2026-12-28-overdue-preview]]

## Scope

W044–W046 and M016–M017. Move from the daily agenda into current and past appointments, preserve the list and weekly calendar context and keep offline meetings in progress. Continue to respect account expiry and existing scopes. Separate booked changes from the attendee, reminder and service actions. Use isolated sample data and preserve older clients.

## Implementation

The CRM and Staff API share an access-checked list of 25 meetings. Upcoming uses the end time of booked meetings, Past includes ended meetings and All records retains creation order. The first page supplies the cutoff. A changed scope or expired window resets the reader. Date filters unavailable on a legacy store are identified explicitly. Return through a meeting or its enquiry preserves the selected week, day and origin.

Find an assigned enquiry by private request, confirm identity and edit the suggested time. The server checks access, record version when supplied and slot availability. Unconfirmed writes require reconciliation. Separate attendance, service and reminder forms protect edits. Closed meetings retain history. Staff checks the booking acknowledgement, keeps a working saved agenda through the end of a meeting and refreshes the schedule separately on return. A failed storage update is reported separately from a confirmed write.

## Evidence

- Fixed a nested picker type check, non-unique native keys, keyboard return timing and a duplicate type import before verification. CRM typecheck, 1,257 tests and build passed. `preview:leads`, `preview:layout` and `preview:check` passed. The synthetic browser exercised narrow and desktop views, private selection, one booking, second-page return, expired data, team visibility, midnight, keyboard focus and independent edits. Layout covered 476 views and 8,428 controls.
- Staff `f6590a7b` passed typecheck, lint, 724 tests, Android preview compatibility and both platform exports. Local API 36 covered booking, saved filters, meeting completion and returning to Today. The completed meeting disappeared without tapping Refresh. Automated checks include request replacement, viewer changes, storage failure and session expiry.
- See [operator notes](../../deploy/CRM-DEPLOYMENT.md#appointment-agenda-and-saved-meetings) for target query, signed client and rollout gates. No production write, deployment, import, send or update publication.
