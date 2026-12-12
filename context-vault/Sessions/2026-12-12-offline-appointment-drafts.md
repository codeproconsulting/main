# Offline appointment drafts — 12 December 2026

## Objective and boundaries

Allow staff to prepare an appointment offline and explicitly review and book it online. A saved draft is not a reservation. Enquiry access, ownership, availability and calendar conflicts require fresh server checks. No automatic background booking.

## Source staged, workflow incomplete

The appointment service optionally checks an expected enquiry version under the existing locks, gated by `CRM_OFFLINE_APPOINTMENT_DRAFT_ENABLED`; the mobile endpoint requires that flag and `CRM_MOBILE_OFFLINE_APPOINTMENT_DRAFT_ENABLED`. Legacy online bookings remain unchanged. Native source stages account- and origin-bound SecureStore drafts, with two-bank writes, five-draft capacity and immutable attempted submissions. Native commit `cf76274` is local only. The draft model currently covers basic booking fields only; attendees, reminder settings and override reasons must be preserved before integrating with the existing form.

## Evidence and next action

The synthetic mobile API test verifies disabled-gate rejection, malformed/stale versions, successful version-pinned booking and idempotent replay. Native typecheck, lint and two synthetic storage tests pass. No creation or review UI, capability advertisement, submission/recovery integration, real-device or target acceptance exists. Continue with the files in [[../Session Wall]]; do not enable the flags or deploy this incomplete feature.

## Connected source continuation

Native commit `3f360a8` is local only. The native appointment form can explicitly save a private device draft, including attendees, reminder choice and override reason. Account review supports edits and an explicit online booking after fresh access, capability and version checks. Before sending, it stores an immutable attempted state; failures retain the exact payload for a same-ID retry and warn that the outcome may be unconfirmed. The server advertises the capability only when both flags are enabled. No booking happens on draft save.

Synthetic tests cover draft save without booking, attendee preservation, stale-enquiry refusal and immutable same-payload retry. Native typecheck/lint passed; the full native suite passed 419 tests before the added focused creation test, which also passed. Target/distributed locking, actual Router/background/account lifecycle, physical device, deletion and release acceptance remain pending. Drafts may remain in secure device storage until explicitly removed, including after sign-out; the stored access cannot be revalidated offline. Previous basic-only staged draft data is incompatible with the expanded model; neither version has been released.

Creation currently starts from an online-loaded enquiry; cold-offline creation from a saved enquiry has not been implemented. Offline review/edit of an already saved draft is staged.

## Cold-offline preparation continuation

Native commit `74b51d6` is local only. The gated workspace can now provide one short-lived, account-bound preparation form per eligible saved enquiry. The native Account screen can create a blank local draft while offline, with no booking. The form identifier is consumed in the same two-bank commit as the draft and remains unavailable after draft deletion until the form expires. Session, workspace expiry and capacity are checked; booking still requires fresh online authorization, unchanged enquiry version and calendar checks. The workspace may omit forms if its secure storage budget is exhausted.

Synthetic tests cover scope/expiry, atomic consumption, failed writes, inability to reuse a deleted form, offline preparation without booking, and the gated workspace response. Native typecheck/lint and the full 424-test suite passed, followed by focused storage tests after adding the final expiry check. Device, Router lifecycle, cleanup, target concurrency and release acceptance remain pending. No feature flags were enabled.
The first CRM checkpoint typecheck failed because the list projection does not include duplicate metadata. The preparation path now rechecks each candidate through scoped enquiry reads; the focused API test and subsequent CRM typecheck, tests and build pass. Actual target read cost and concurrent changes still need acceptance.

## Lifecycle continuation

Native commit `0c98344` is local only. A synthetic delayed booking exposed a foreground return race: the review screen could retain its busy state or stale draft after an operation crossed a background transition. The native screen now re-reads the device draft after interrupted operations before unlocking, and ignores stale operation results. Synthetic tests cover returning before a delayed booking response and backgrounding during access review before a booking is sent. Actual Router, account switch, device and target acceptance remain pending.

## Draft cleanup continuation

Native commit `3169a05` is local only. Added an explicit, confirmed action to remove unsubmitted appointment drafts while preserving unconfirmed booking attempts and consumed form identifiers. Workspace removal and sign-out now say that appointment drafts remain on the device. Fixed a removed draft reappearing in an open form after returning from the background. Synthetic tests cover confirmation, background cancellation, preserved unconfirmed attempts and consumed forms. Physical SecureStore cleanup, actual Router/device and target acceptance remain pending; drafts still remain after sign-out unless explicitly removed.
