---
tags: [mobile, evidence, historical]
status: historical-evidence
---
# Mobile source and visual baseline

**Read as evidence only.** [[../Session Wall]] tracks active work. [[../Design/Mobile Dashboard Execution]] contains all mobile design decisions and delivery steps. Results below describe their own builds. No local test confirms the current installed version or production behaviour.

## November 2026

The 390 × 844 synthetic React Native Web preview showed navigation occupying most of the initial height, filters above lead results, competing actions, a permanent browser shortcut and unrelated tasks mixed inside long lead forms. Browser checks did not establish Android behaviour.

Implemented primary navigation, grouped role-aware More rows, secondary destination selection and shared draft protection. Parent lead navigation includes nested creation/note drafts, and application/appointment edits protect tab changes, reloads and return to paged lists. Four role menus and connected synthetic interactions passed. Mobile typecheck/lint, 17 tests and both platform exports passed. Acceptance details and retained previews live in the mobile checkout’s `docs/NAVIGATION-ACCEPTANCE.md`.

Top-level file-route integration is now implemented and locally accepted. The persistent workspace owner remains above the installed Router Navigator; destination screens use removal prevention and a single-active-destination policy. Incoming push/navigation actions become replacements so dirty forms cannot be hidden without the removal guard. Direct role routes, retained session/search, busy and uncertain saves, offline destination changes, and compact sign-in passed with actual Expo Router in a synthetic browser harness. Twenty mobile tests and both exports passed.

Phase 5 source lifecycle/recovery is locally accepted, including non-destructive transient storage errors, startup retry, account cache reread/removal and expiry. Phase 6 source role workflows are locally accepted: consultation report filter/return scope, focused owner Finance with preserved background drafts and denied-access clearing, and personal reminder triage/acknowledgment protection. Mobile acceptance notes document rendered fixtures and limits. Phase 1 native navigation and phase 5/6 real handset/update delivery remain deferred. The redesign is not declared fully accepted or published.

The recorded Android 1.0.4 preview used version code 5 and runtime 1.0.4. The installed phone and its effective update are unverified in this checkpoint. [Runtime compatibility](https://docs.expo.dev/eas-update/runtime-versions/) and [update mechanics](https://docs.expo.dev/eas-update/how-it-works/) were references for that review. Hardware Back, keyboard, safe areas, large text, lifecycle and real device updates remained open.

## 13 December 2026

At native revision `405c75f` the inventory included 34 Expo destinations and one layout. Of 138 top-level TSX modules, 59 contained `StyleSheet.create` and 85 contained inline object styles, with overlap. The following observations came from 22 historical synthetic PNGs under `docs/previews` at reduced scale. They do not measure current device clipping.

| Historical preview stems | Observation |
|---|---|
| navigation-signin-compact, navigation-counselor, navigation-owner, navigation-offline | Brand and connection text repeat above every destination. More groups are legible but management grows vertically. |
| today-populated, role-reminders | A boxed count, boxed task and separate open buttons compete. Empty reminders still show paging controls. |
| discovery-compact, manual-lead-discovery-compact, saved-views-discovery-compact, leads-long-name | Adding views and creation pushes results down. Edit occupies an entire row within a result. |
| lead-owner-filters, saved-lead-views, lead-assignment, contact-enquiries | Similar blue rectangles mean a value, navigation, selection and submission. |
| manual-enquiry-retry, follow-up-snooze | Important recovery copy competes with a dense form. Short time choices read like independent submits. |
| application-time, appointment-time | Date, time and status controls repeat across consecutive rows. |
| role-finance, role-finance-compact | Back, year, month text, load and mode controls precede the ledger. Compact view barely reaches the modes. |
| role-report, account-updates | Reports lead with explanation and buttons. Update and restart have near-equal treatment. |

## 15 December 2026

Account saved-workspace removal first received an explicit confirmation with cancellation. The focused synthetic test passed. [[../Sessions/2026-12-15-mobile-priority]]

M003 source continuation: More groups management/setup, reports and session separately and labels the external browser destination. Its saved-data shortcut now enters Account's confirmation flow instead of deleting immediately. Native typecheck, lint and 481 tests pass; synthetic-device role, navigation and visual acceptance remain pending. [[../Sessions/2026-12-15-mobile-priority]]

M002 source continuation: Today exposes up to three overdue follow-ups and direct native meeting/application actions when online. Stale snapshots do not enable record-opening actions. Existing suite passes; dedicated navigation/offline tests and synthetic device/accessibility acceptance remain pending. [[../Sessions/2026-12-15-mobile-priority]]

M002 action rows now include the item subject in their accessibility labels and reject disabled activation; a focused component test passes alongside 482 native tests. Full Router/role/offline and device acceptance remains pending. [[../Sessions/2026-12-15-mobile-priority]]

M001: an Android API 36 Expo Go baseline showed placeholder-only sign-in fields. Source now renders persistent labels; native typecheck, lint and 483 tests pass. The post-change emulator reload showed cached content or the launcher, so updated visual/keyboard acceptance remains pending. [[../Sessions/2026-12-15-mobile-priority]]

M001 Android continuation: a fresh API 36 Expo Go bundle displayed persistent labels; the username label remained visible with synthetic text and the default keyboard open. Password field and sign-in control remained visible in that state. Other widths, password keyboard, screen reader and authenticated roles remain pending. [[../Sessions/2026-12-15-mobile-priority]]

M002 offline source continuation: a stale Today meeting or deadline now opens its selected read-only saved snapshot with sync time, change warning and a route back to the full saved agenda. Focused component and 484 full native tests pass; Router, account-switch, expiry and device acceptance remain pending. [[../Sessions/2026-12-15-mobile-priority]]

M002 offline follow-ups: Today now enters the existing prepared encrypted queue flow for eligible saved tasks and explicitly distinguishes queued work from server updates. Scope and expiry are rechecked at tap. Focused and full native checks pass; actual Router and device acceptance remain pending. [[../Sessions/2026-12-15-mobile-priority]]

M002 Android continuation: an isolated Expo Go fixture with every fetch intercepted opened the corresponding synthetic overdue follow-up, application and appointment from Today; follow-up Back returned to Today. Offline flows, role scope, lifecycle and device accessibility remain pending. [[../Sessions/2026-12-15-mobile-priority]]

M002 offline emulator: synthetic loss of connectivity opened a matching saved deadline and returned to saved agenda; a prepared follow-up opened its offline queue form without submission. Fixed the form's contextual Back label and wrapped overflowing saved deadline filters in source. Post-fix device, real sync, account-switch and accessibility acceptance remain pending. User prioritizes missing connected features before further polish. [[../Sessions/2026-12-15-mobile-priority]]

Saved agenda source now supports local snapshot search, chronological ordering and explicit unavailable deadline dates while retaining partial-snapshot warnings. Focused tests and all 489 native tests pass; actual device keyboard and accessibility remain pending. [[../Sessions/2026-12-15-mobile-priority]]

Saved-agenda lists now provide native entry to each selected read-only snapshot, including items outside Today. Search remains on return while the view stays mounted. Focused and 490 full native tests pass; Router, lifecycle and device acceptance remain pending. [[../Sessions/2026-12-15-mobile-priority]]

Saved applications now support read-only snapshot detail and return to the retained search/filter, with session/snapshot binding. Typecheck, lint and 491 native tests pass; Router and device acceptance remain pending. [[../Sessions/2026-12-15-mobile-priority]]

M002 timeline continuation: native `bc16498` combines loaded 24-hour follow-ups and meetings into chronological actionable rows. Overdue items, later meetings, deadlines, snapshot limitations and offline routing remain. Native typecheck, lint and 492 tests pass; actual Router, role, device and screen-reader acceptance remains pending. [[../Sessions/2026-12-15-mobile-today-timeline]]

M004 account continuation: native `4895779` places app updates and saved workspace before pending device work and working preferences; it retains confirmation and restart guards and points to expense drafts in Finance. Native typecheck, lint and 493 tests pass; actual device, draft lifecycle and screen-reader acceptance remain pending. [[../Sessions/2026-12-15-mobile-account]]

M001 shell continuation: native `8cf5760` adds selected tab treatment and a labelled restricted-team chooser, while falling back to calendar if current capability no longer permits the selected tool. Role filters, sign-out and navigation guards remain. Typecheck, lint and 495 tests pass; real Router, device, lifecycle and accessibility acceptance remain pending. [[../Sessions/2026-12-15-mobile-shell]]

M1 synthetic Android review: counsellor Today → More → Account and a restricted team chooser → Team applications worked with all fetch intercepted. The first default-size image showed an oversized introduction and overdue card. The later compact layout is recorded below. Capability revocation, accessibility and physical-device checks remain pending. [[../Sessions/2026-12-15-mobile-shell]]

M002 visual follow-up: native `a943204` compacts the overdue summary and retains meetings beyond the six-item timeline preview. Synthetic API 36 preview shows overdue summary, task and meeting without scrolling and Review opens Tasks. Typecheck, lint and 497 tests pass; other sizes, roles, accessibility and physical device remain pending. [[../Sessions/2026-12-15-mobile-today-compact]]

M005 source continuation: native `074246a` stages compact period selection, full-month spend and budget, filtered subtotal, dated expense rows and accessible action disclosures. Synthetic API 36 owner preview showed PKR totals and a first expense on the default screen; copy/receipt/void actions appeared after expansion. Typecheck, lint and 500 tests pass. 360×740, large text, full workflow, target and physical-device acceptance remain open. [[../Sessions/2026-12-15-mobile-finance-ledger]]

The uncommitted draft changes after `074246a` are outside that 500-test result. Their failed check is recorded in [[../Sessions/2026-12-15-mobile-dashboard-review]].

The earlier review used [Expo Native UI](https://github.com/expo/skills/blob/main/plugins/expo/skills/expo-native-ui/SKILL.md), mobile-app-ui-design and an adaptation of [Unslop by Damir Sokolovsky](https://heydamir.design/unslop), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
