# REMIND-08: appointment reminder timing

Approved basis: implementation plan section 8 specifies configurable appointment reminder offsets, initially 24 hours and one hour. REMIND-07 task offset source is accepted at de74fe0; mobile 22b6cbe is local only. This feature remains planned until connected acceptance passes.

## Existing behavior and scope

The shared appointment policy currently supports one hour only. The worker scans one-hour upcoming booked appointments; the inbox and optional staff-email adapter recompute the same trigger. Appointment booking is in `appointment-booking.server.ts`, lifecycle changes in the existing operations services, calendar scope/conflicts in `calendar.server.ts`. Preserve booking conflicts, versioning, handoffs, cancellation, access scope and legacy notification identity.

Implement bounded one-hour/one-day choices. Enabled default is both, while a disabled feature retains existing one-hour behavior. Management may override an appointment's reminder times through reasoned, versioned edits; ordinary staff cannot inject management settings through booking or lifecycle endpoints. New native controls must depend on API capabilities. Persist one canonical optional string; malformed settings fail closed. Rescheduling invalidates old-version notices and preserves settings.

Reuse current lead/staff/calendar locks and audit conventions. Never grant appointment access from a reminder. Worker horizon must be bounded to one day, and each notice must bind recipient, source/version, actual appointment and selected offset. Preserve old one-hour notice identity. Completed/cancelled/moved/changed sources invalidate notices. Advance settings must not create provider sends in this work; existing one-hour optional Resend behavior remains separately gated and compatible. Document how missed windows and restart dedup behave before implementation.

## Acceptance

- Pure validation and trigger-window boundaries, legacy one-hour compatibility and malformed settings.
- Manager role/reason/version protections, booking retry binding, reschedule/handoff preservation and stale reminder suppression.
- Worker bounded query and offset dedup, inbox acknowledgement, web/native controls, old-server compatibility and uncertain-write/draft/cache guards.
- Required CRM checks and native typecheck/lint/tests/exports, synthetic rendered workflows. Physical-device acceptance is separate.

Optional schema/config must remain unapplied/default-off until source and coordinated release acceptance. No infrastructure changes, provider sends, native tooling, deployment, APK or OTA publication.

## Implemented source and local acceptance evidence

Shared finite settings/trigger helpers, source-only optional appointment metadata, canonical manager booking retry binding, reasoned versioned settings edits and current-manager revalidation are connected. Reschedules/handoffs preserve settings; closed meetings reject reminder edits. Lost patch acknowledgements are read back, unknown writes/audit failures fail closed. Web work forms and native booking/detail controls advertise capability only to global management; counsellor injection is denied by shared services.

Worker default remains one-hour-only with the flag off. Enabled scans stop at one day and revalidate the source under lead locks. Offset-specific trigger timestamps distinguish one-day from legacy one-hour notice identity. Inbox validates selected offset, version, ownership and current meeting window. Before a meeting starts, a restart may deliver the configured one or two eligible notices once each; after start neither is current. This is bounded catch-up, not a historical backfill. One-day notices do not enqueue provider email. Existing one-hour Resend behavior stays unchanged and separately gated.

Connected service/API/policy/worker/inbox checks: 72 tests passed in `/tmp/proconsulting-appointment-offset-connected-final.log`; earlier regression including handoffs passed 98 tests. Rendered web `/tmp/proconsulting-web-appointment-offsets.log` and actual Expo Router native `/tmp/proconsulting-native-appointment-offsets.log` pass reason/version payload, uncertain reload, capability hiding and canonical booking retry. Screenshots inspected. Initial web fixture used the wrong Save button label and was corrected to the existing Save changes label; a malformed generated object literal was caught by typecheck and fixed before acceptance.

Final general/native results and checkpoint references are recorded in the session wall. No schema was applied, no customer records accessed, no real provider sends or deployment/publication performed. Keep the flag default-off pending separately approved coordinated release and physical-device acceptance.
