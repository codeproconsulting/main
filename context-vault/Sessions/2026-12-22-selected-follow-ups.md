# Schedule follow-ups for the current selection on web and Staff

Use [[../Session Wall]] for checkpoints. Only fictional data is used for local checks. See [[../06 Deployment]] for the separate release boundary.

## Result

The [workflow](../../docs/LEAD-WORKSPACE.md) now lets a manager review the assignees and exclusions for up to ten selected enquiries, schedule one task per eligible lead and verify each result. Staff main `9a84613` matched upstream. [Android review](../../../Proconsulting-App/docs/previews/staff-schedule-confirm.png) · [Result](../../../Proconsulting-App/docs/previews/staff-schedule-outcome.png) · [Labelled task queue](../../../Proconsulting-App/docs/previews/staff-schedule-tasks.png).

## Verification

- Chrome exercised a selection on page two, two exclusions, a PKT reminder, draft dismissal, Back and no duplicate POST. The earlier Escape case was fixed using an explicit draft decision.
- Paired local CRM and real Staff client verified permission checks, old contracts, invalid dates, scope conflict, duplicate replay and an earlier task. The emulator launch collision was resolved. Expo Go scheduled two permitted items for the same time and the web list showed each matching name and reference.
- CRM typecheck, 1,209 tests, build, 62 role and page combinations, 434 views and 7,665 controls passed. Staff typecheck, lint, 655 tests, bundle exports and native fingerprint passed for Staff 1.0.5 (7), preview.
- An installed phone, delivery worker, live CRM and Appwrite were not used. No update published. Preserve separate import recovery evidence and live acceptance gates.
