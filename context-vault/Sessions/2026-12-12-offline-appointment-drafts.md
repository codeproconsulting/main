# Offline appointment drafts — 12 December 2026

## Objective and boundaries

Allow staff to prepare an appointment offline and explicitly review and book it online. A saved draft is not a reservation. Enquiry access, ownership, availability and calendar conflicts require fresh server checks. No automatic background booking.

## Source staged, workflow incomplete

The appointment service optionally checks an expected enquiry version under the existing locks, gated by `CRM_OFFLINE_APPOINTMENT_DRAFT_ENABLED`; the mobile endpoint requires that flag and `CRM_MOBILE_OFFLINE_APPOINTMENT_DRAFT_ENABLED`. Legacy online bookings remain unchanged. Native source stages account- and origin-bound SecureStore drafts, with two-bank writes, five-draft capacity and immutable attempted submissions. Native commit `cf76274` is local only. The draft model currently covers basic booking fields only; attendees, reminder settings and override reasons must be preserved before integrating with the existing form.

## Evidence and next action

The synthetic mobile API test verifies disabled-gate rejection, malformed/stale versions, successful version-pinned booking and idempotent replay. Native typecheck, lint and two synthetic storage tests pass. No creation or review UI, capability advertisement, submission/recovery integration, real-device or target acceptance exists. Continue with the files in [[../Session Wall]]; do not enable the flags or deploy this incomplete feature.
