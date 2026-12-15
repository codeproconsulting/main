# Mobile priority · 15 December 2026

Historical native evidence · [[../Session Wall|Current session]] · [[../Design/Mobile Dashboard Execution|Mobile design]]

This checkpoint covered native functionality in the shell, Today, More and Account. Web W0/W1 was paused. Its outstanding checks remain in the suspended web record.

The native Account screen now asks for confirmation before removing the saved read-only workspace. Cancel and background transitions do not call removal; the explanation distinguishes pending drafts. A focused synthetic interaction test covers cancel, background and confirmation. Initial lint identified an effect rule violation; it was corrected and lint and the focused test subsequently passed. Typecheck and full suite are being checked separately. This does not establish native visual, screen-reader, process-death or target acceptance.

The functional checks below were performed in the native workspace. No deployment, publication or live record change was part of the review.

Verification checkpoint: native typecheck and lint passed, and the complete native test suite passed 481 tests. Mobile commit `d98c5bd` is local only; no mobile remote is configured. The correction is implemented, not visually accepted or published. Native device acceptance remained open at this checkpoint.

## More menu continuation

The More menu had a separate immediate saved-data removal shortcut, bypassing Account confirmation. The shortcut now opens Account for review, where the confirmed removal flow is used. The owner/admin/manager menu separates reports from management/setup, content is grouped, the external browser link is labelled, and sign-out has its own section. Existing role and capability conditions are unchanged in source. Native `6ea611a` is local only; typecheck, lint and 481 tests pass. No real Router, device, visual or assistive-technology verification was performed. Verify menu access, navigation and the review/cancel path on a synthetic device before acceptance.

## Today direct access

Native Today now shows up to three overdue follow-ups before the upcoming list and provides direct actions for listed meetings and applications. The actions open the existing native detail components, which load records using the current session; they are disabled for stale offline data. Existing full-list links, partial-list explanations and role-based editorial landing remain. Mobile commit `442fb2c` is local; typecheck, lint and 481 existing tests pass. The current suite does not specifically exercise these new Today actions; add focused navigation/role/offline tests and verify on a synthetic device before accepting M002. No OTA, target or deployment occurred.

Today action follow-up: extracted the overdue, meeting and application action into a shared native row whose accessible label includes the item subject. The row rejects activation while disabled, including when a stale workspace disables its action. A focused component test checks both blocked and enabled activation and accessible subject; native typecheck, lint and 482 tests pass. This does not test actual Router navigation, role scope, device or screen-reader operation; those remain pending. Mobile commit `166da3f` is local only.

Today ordering: overdue follow-ups were taken in server order, so the three shown could omit older work. They are now sorted oldest first without mutating the snapshot; upcoming rows use the same subject-labelled, stale-disabled action as other Today items. A focused ordering/immutability test passes; native typecheck, lint and all 483 tests pass. Mobile `8a1ba58` is local only. The view still describes the loaded page, not a global list, and actual Router/device acceptance remains pending.

## Android emulator sign-in baseline

Started the existing ProConsulting API 36 Android emulator and Expo Go against the local development bundle; inspected unauthenticated sign-in using the user's previously authorised ADB method. The observed pre-change screen used placeholder-only fields, so labels disappeared on entry. Native source now renders persistent username/email and password labels. Typecheck, lint and 483 tests pass; native commit `a95311a` is local only. A subsequent reload still showed the old cached bundle or returned to the emulator launcher; the updated screen was not visually confirmed. No credentials were entered, no target data used, and no physical phone or OTA acceptance claimed. Emulator and preview server were stopped. Next reproduce a fresh bundle on the emulator, verify persistent labels while typing and keyboard overlap, then proceed to synthetic authenticated Today navigation.

### Fresh Android sign-in check

A fresh API 36 emulator boot and cleared local Metro cache loaded mobile commit `a95311a` in Expo Go. The username/email and password labels were visible above their fields. After entering synthetic text in the username field, its label remained visible and the password field and sign-in control remained above the open keyboard at the emulator's default display settings. No authentication request was submitted. This resolves the prior stale-bundle observation only; small widths, larger fonts, password input, screen reader and authenticated roles remain pending. The Expo Go development overlay is not product UI. Emulator and Metro were stopped after the check.

## Today overdue filter scope

Today derives its overdue count from the loaded task snapshot without the task screen's type, priority or owner filters. Its Review tasks shortcut previously reused those filters when requesting overdue work, potentially narrowing the result unexpectedly. The shortcut now clears those three filters for both online and saved-data paths; the online reset is applied only after the filtered request succeeds. Native typecheck, lint, six relevant existing tests and all 483 tests pass. Those tests do not exercise the shortcut itself; synthetic Router, earlier-filter and offline interaction acceptance remain pending. Native commit `0177987` remains local, and server-filtered results may cover more records than the loaded Today page.

## Saved Today agenda entries

When workspace data is stale, Today now opens the selected saved appointment or application deadline in a read-only saved-agenda detail rather than offering a disabled live action. The selected item is resolved only from the current saved snapshot; the screen shows the snapshot sync time, warns it may have changed online, handles missing items and returns to the full saved agenda. Selection is in memory and bound to the current session token; normal saved-agenda entry resets it. Online Today actions retain the live native detail path. Focused synthetic component tests cover selection, missing item and return callback; native typecheck, lint and 484 tests pass. Native commit `223958f` remains local. Actual Router, account-switch/background lifecycle, device, access-expiry and target acceptance remain pending. No additional data is saved and no live write or OTA occurred.

Saved-agenda scope hardening: a selected saved item is now bound in memory to the current session and the snapshot's sync time and expiry. A changed account, refreshed/replaced snapshot, removed snapshot or expired snapshot cannot reuse that selection; snapshot clearing also clears it. Focused synthetic tests cover these cases, and native typecheck, lint and all 485 tests pass. This is source and pure/component evidence; actual Router, background lifecycle and device acceptance remain pending. Native commit `fa6428c` is local only.

## Offline Today follow-up entry

Today now offers the existing prepared follow-up queue form directly for eligible overdue and upcoming items when offline. It revalidates the saved form against the current account, role, non-delegated task and expiry when rendering and again when tapped. Unprepared items remain disabled, and copy states that a queued update is not sent until reviewed and synced. Online actions continue to load the live follow-up. Focused synthetic tests cover account, role, task, delegated and expiry cases, and existing queue component checks pass. Native typecheck, lint and all 486 tests pass. Native commit `bafe40b` is local only; actual Router, background, physical device and target release acceptance remain pending. No automatic sync, target or OTA operation occurred.

## Synthetic Android Today navigation

Using an isolated temporary copy of mobile commit `bafe40b`, an API 36 emulator and Expo Go, a test-only JavaScript fixture intercepted every fetch and supplied synthetic counsellor, workspace and record responses; no request was sent to the CRM. Actual native UI sign-in reached Today. Tapping its overdue follow-up opened the matching follow-up and Back returned to Today; tapping the application and appointment items opened their respective native detail screens with the matching synthetic records. No write was attempted. The fixture does not model actual server authorization, offline state, lifecycle, other roles, pending write or permission changes. Android emulator and Metro were stopped. Offline prepared follow-up and saved-agenda navigation, account switch, expiry and real target remain pending. Temporary fixture/screenshots contain synthetic values only and are not release artifacts.

## Synthetic offline Today review

The isolated API 36 Expo Go fixture intercepted all fetch and simulated loss of workspace access after an initial synthetic sync. Today showed Offline; its saved deadline opened the matching read-only snapshot and View all returned to the saved agenda. A prepared synthetic follow-up opened its offline queue form; no update was submitted. The form incorrectly labelled its return as saved follow-ups when entered from Today; native `4730643` provides the contextual Today label. The saved agenda deadline filters also overflowed on the emulator; source now wraps them. Native typecheck, lint and five relevant component tests pass. The post-fix layout was not rechecked on-device; actual sync, account-switch, expiry, accessibility and target acceptance remain pending. No CRM traffic or production data was used. User directed that future sessions prioritize connected missing features and avoid repetitive polish/testing. Move to the next unfinished approved mobile feature; leave M1 acceptance open and return when needed.

## Search saved agenda

The native saved agenda now searches the current snapshot locally by meeting title or application institution/country/stage, sorts visible dated entries chronologically, retains the existing deadline filters and partial-list warnings, and labels invalid/missing deadline dates as unavailable instead of upcoming. Search can be cleared and does not make a network request or modify the snapshot. Focused search/filter/immutability and component checks pass; native typecheck, lint and all 489 tests pass. Mobile commit `5fc311c` remains local. Actual device keyboard, larger text, lifecycle and release acceptance remain pending; search is limited to already-saved records and not a live CRM search.

## Open any saved agenda item

The saved agenda list now opens a selected appointment or deadline in its existing read-only snapshot view, including items outside Today's first three. On selection the shell requires the foreground, current unexpired session and unexpired snapshot, and binds the selected ID to that session and snapshot; the stale appointments-list entry routes to saved agenda. Returning to the list preserves local search and filter state while the component remains mounted. Focused component tests exercise selecting a searched deadline, read-only detail and retained search; native typecheck, lint and 490 tests pass. Native commit `18697b1` is local only. Actual Android Router, account-switch/background, expiry timing and device acceptance remain pending. No new data storage, network writes, deployment or OTA occurred.

## Saved application detail

The existing offline applications list now opens each saved application into a read-only detail with institution, type, destination, course, intake, stage and deadline from the existing snapshot. Returning retains search and stage filter while mounted. Selection is bound to the session and snapshot and checks expiry before opening; no extra fields are cached or fetched. Component tests cover search retention, account changes and expired selection; native typecheck, lint and all 491 tests pass. The initial lint attempt rejected render-time clock reads; it was corrected to use the shell's snapshot time, with tap-time expiry checked separately. Native commit `389b3c8` is local only. Android Router, actual expired lifecycle, accessibility and device release remain pending; no target or OTA changes occurred.
