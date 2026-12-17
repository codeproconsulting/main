---
tags: [session, mobile, implementation]
updated: 2026-12-17
---
# Native staff dashboard implementation

## 17 December · Current handoff

[[../Changes/2026-12-17#Signed Staff and light sign-in]] supersedes earlier build and installer status. Keep [[../Session Wall]] as the active task list. See [operator procedure](../../deploy/STAFF-ANDROID.md) for the CRM and Android rollout. A signed internal installer exists. Physical pending work, remaining interruption tests and production acceptance stay open.

[[../Session Wall]] · [[../Design/Mobile Dashboard Execution]] · [[2026-12-15-mobile-dashboard-review]] · [[2026-12-15-mobile-baseline]]

## Native source checkpoint

Current native source `841d16b` follows D6 `20ecafb` and the original `3bdbe7f` on local `mobile-staff`. The Expo project has no Git remote. The approved native source replaces the earlier design-only state. Installation, signed binaries, real-device acceptance, cloud builds, provider operations and OTA publication remain separate.

| Scope | Source and observed behaviour | Remaining evidence |
|---|---|---|
| D1 opening, tabs and Today | `src/ui/Theme.tsx`, `Kit.tsx`, `TabBar.tsx`, `use-tab-request.ts`, `daily-work.ts` and `TodayAgenda.tsx`. Restoration starts behind the short original logo on white. Warm navigation skips the intro. Ready tabs open immediately. Current actions prioritise a current or imminent appointment and overdue work. | Signed launch and platform accessibility matrix. |
| D2 owner Finance | Ledger, amount and calendar, yearly totals, budget and receipt controls, saved device drafts, server period validation and confirmed-void cleanup. Earlier ref lint failures resolved. | Disposable target and signed device for real storage, currency adoption, receipts, recovery and role isolation. |
| D3 records | Search, pipeline, contact context, creation, workload and owner review. Explicit assignment leaves historical consultation attribution independent of current ownership. | Historical credit and uncertainty paths passed local checks. Target-backed permissions and restoration still need a device. |
| Offline work | Both lists show account-specific pending status. Review is reachable after restoring the workspace and on reconnect. Unknown delivery preserves the submission. Only confirmation removes the open item. | Repeat the corrected review and sync flow on a signed client when that gate resumes. |
| D4 daily operations | See [[#Daily work and reminders]]. | Signed and target checks are separate. |
| D5 management | See [[#Reports and settings]]. | Optional template fields need the upgraded CRM. |
| D6 publishing and recovery | [[#Publishing and pending work]]. Versioned editor preview and review, role boundaries and scoped queues passed local checks. | Target flags and real storage remain separate. |
| D7 acceptance | [[../Changes/2026-12-17#Android recovery and shared CRM]]. Android lifecycle, recovery and role changes verified against disposable records. | Case and document interruptions, physical upgrade, spoken accessibility, iOS and backend acceptance remain. |

## Evidence

- In a copied, isolated Expo Go 58 harness the ProConsulting Android emulator used synthetic calls and an owner role. At approximately 411dp and default type, inspected Today in Light, Navy and Monochrome, completion via keyboard, promotion of the next task, PKR expense views and calendar, enquiry creation, pipeline stage return, discard interruption and workload reassignment. The synthetic unassigned count moved from one to zero while the total stayed three. At 320dp with 130% type, Leads, More and Finance stacked without a clipped action. No live staff or applicant records were used.
- A cold offline restore showed a prepared follow-up. After queueing, the earlier Today action still offered to queue it. The secure queue already blocked a duplicate token. Added the shared status index, duplicate-task protection across fresh forms and direct review. `tests/saved-task-roundtrip.test.mjs` mounts the native components, simulates storage restart and a lost response, then confirms one recorded mutation after retry. It also checks spent forms, different accounts and unavailable storage. This corrected path was checked in the renderer, separate from the emulator captures.
- Mobile `npm test` passed 527 checks. Lint identified a clock read during render. Moved expiry handling to the timer and resume listener. Typecheck, lint and 38 connected checks then passed. An earlier stub failed to load the shared case component and now uses the real shared kit.
- The Android and iOS exports include 101 and 98 asset references respectively. All paths matched the archived export. No synthetic API fixture was included. The source ZIP, 13-screen offline gallery and bundle ZIP passed checksum validation. See `../Proconsulting-App/docs/MOBILE-1.0.5.md`. A 1.0.4 install needs a matching newer signed app before it can receive 1.0.5 updates.

CRM verification at this checkpoint passed TypeScript, all 1,126 tests and the production build. The 35 route IDs match the Expo files. The internal link audit and comparison of eight prior mobile acceptance records, 229 external observations and 225 historical risks passed. Four obsolete risk instructions were rewritten as historical evidence.

## Enquiry attribution and recovery

Native `7c57d5d` extends `3bdbe7f` on the local `mobile-staff` branch. Open an enquiry, choose consultation history, review the recorded counsellor and destination, then explicitly save. The read-only receipt is usable after a lost response. The same-tab web recovery and the native protected marker both guard against a changed retry. Country totals open dated events. A synthetic transfer kept five Germany and three Italy credits on the original counsellor. Scoped reads, interrupted assignment, lead contact links, pipeline and return paths have local coverage. A full real-device role matrix remains pending.

## Customer document requests

The approved CRM follow-on adds a default-off checklist preview, explicit permission confirmation, duplicate-safe queue, cancellation and scoped status to both clients. The API shares the eligibility rules with the Resend worker. Synthetic tests exercised contact withdrawal, account and document changes, invalidated previews, time windows, duplicate and interrupted requests, cancellation after worker selection, provider retries and delivery events. The manual request log remains independent.

Native type checking and lint passed, 61 focused checks and all 539 tests passed. Local Android and iOS exports matched their archived bundles. The source archive contains 547 entries. The 13-image gallery remains evidence for the earlier synthetic dashboard only. An initial native lint failure was corrected by resetting report state at the account boundary. An initial CRM regression run rejected inconsistent team-manager fixture data. The fixture now reflects the current role and includes explicit denial after scope changes. No production, account, payment, import or distribution operation took place.

## Daily work and reminders

Mobile 0b54ea2 passed type checking, lint and 555 tests. The 15 daily workflow checks include reminder to closed history and back, cross-midnight overlaps, rescheduling, cancellation, lost responses, wrong IDs and versions, checklist holds and manager conflicts. Two expiry boundaries are independently covered. CRM passed type checking, 1,151 tests and production build. Isolated Chrome verified the escalation review, case type, deadlines and snooze preview. Staff can see selected-day and partial-page coverage, estimate a snooze, compare a conflicted escalation, and review meeting and case changes before saving. The online case editor keeps details separate from progress and no longer resets its unsaved fields when a child holds the form. Reconnecting is required to refresh the saved view after a write. See [[../Changes/2026-12-16]].

## Reports and settings

Native ffae01b passed type checking, lint and 571 tests. Full CRM verification passed type checking, 1,155 tests and production build. Offline isolated Chrome exercised field insertion, review, validation, stale drafts, blocked handoff, changed enquiry versions and anchored deadline navigation. Source checks cover complete, partial and zero bases, changing filters mid-read, access after backgrounding and preserving settings drafts. The workspace retains applied reporting periods, selected deadlines and current partner search. Checklists, partners and templates use an explicit review. Unknown acknowledgements retain the draft and stop retries. Custom fields validate choices and role restrictions. Timezone examples share one instant. No sending or production changes.

## Publishing and pending work

Native `20ecafb` and this CRM checkpoint connect private article changes, review and publisher decisions. The D6 branch also includes role-restricted team views, pending work across six account-bound stores, finance defaults on the Karachi office calendar and Android keyboard handling. The real API and preview are separate. [Paired setup](../../docs/PAIRED-PREVIEW.md) · [[../Changes/2026-12-16#D6 and the paired preview]] · [[../Session Wall]].

The app and CRM are ready for local review. Earlier gallery or project version references above describe their original checkpoints. The [device checklist](../../../Proconsulting-App/docs/DEVICE-ACCEPTANCE.md) and [[../Design/Mobile Dashboard Execution#D7 release evidence]] own the remaining tests. No main-branch promotion, live rollout or installed Staff update is implied.
