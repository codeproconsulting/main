# Find and acknowledge reminders

[[../Session Wall]] · [[../Feature Ledger]] · [[2026-12-28-follow-up-return]]

## Scope

Complete W042 and M015. Find the next older page with accessible unread reminders without marking anything. Preserve ordinary paging, scoped team review and the current list after a failure. Make a single read acknowledgement distinct from opening or completing the underlying work. Keep keyboard focus predictable when a row disappears. Preserve the existing endpoints for older Staff builds.

## Implemented

Each search checks up to four subsequent stored pages. It examines only notices addressed to the authenticated account, ignores read and obsolete work, and returns a page reference. Current authorisation is checked again, including inside the read acknowledgement. Acknowledging the same current notification twice does not update it twice. A filtered web row that disappears moves focus to a remaining row or to the status line. Direct enquiries, tasks, bookings, application details and team tracking can carry the permitted inbox return.

Staff main `a49986cc` uses the normal list reply as the first page on older servers. Personal and team access remain separate. The saved acknowledgement remains visible across a failed refresh and only the list is retried. The previous page stays available on an empty last result.

## Verification and recovery

The [earlier CRM run](https://github.com/codeproconsulting/main/actions/runs/52258719639) for `5d9f7584` timed out at the reopening date field. The previous test waited for the success text before the new version was necessarily loaded. The lead management form now disables edits while its update is pending. The preview checks both the new version and whether the form accepts input. No timeout was increased for this test.

The focused checks covered repeated IDs, expired notices, previously read pages, the four-page boundary, revocation while reading, role separation and malformed replies. Existing escalation checks exposed a change in error ordering. Current-source conflicts now retain their original response, with the final access check still blocking writes. The synthetic staff record used in a duplicate-move test now supplies its actual test scope. The CRM typecheck, all 1,255 tests, and build passed.

Staff typecheck, lint, 712 tests, Android compatibility and both platform exports passed. On the isolated API 36 emulator, the initial cold launch needed another Expo intent. The launcher now retries this specific startup action and keeps both ADB mappings exclusive. The sample Owner role showed four unread items. Search skipped the middle page. After a successful read, an intentionally failed list GET showed the receipt and retry. Retry changed the older page from two unread items to one. The task was still open, Android Back returned to the older page and Today showed three unread.

## Release boundary

See [[../06 Deployment]] and [the operator checklist](../../deploy/CRM-DEPLOYMENT.md#older-unread-reminders). These results do not prove target role configuration or signed handset delivery. No release, real CRM data, worker or outbound message was involved.

The final synthetic route run included the previously timed-out reopening step. Lead and task return, draft protection, acknowledgement via keyboard, same-row and next-row focus, empty page, mobile-width links, layout (476 views, 8,400 measurements) and paired preview passed. See [[../Changes/2026-12-28]].
