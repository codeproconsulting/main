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
