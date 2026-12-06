# CAL-ATTENDEES-01 — appointment attendees

The approved calendar plan includes attendees. A standalone helper validates up to ten attendee names and optional email addresses, normalizes emails and rejects malformed or duplicate values. One synthetic test and general CRM verification passed. The helper is not connected to storage or clients; no attendee data is yet stored or displayed. [[Feature Ledger]]

Next: additive optional schema and default-off, scoped/versioned writes; connect web and native creation/editing, with retry-safe booking and privacy-preserving audit. Validate each end-to-end flow before release. No provider invitation, production schema, deployment or OTA action occurred.

An optional attendee attribute is now defined in the setup schema and the appointment type; it has not been provisioned. Stored-data parsing treats legacy missing values as empty and rejects malformed values. No caller reads or writes it yet.

## Existing booking edits

A default-off, versioned update service checks current staff and enquiry scope under lead, staff and calendar locks. Audit stores appointment/version metadata rather than attendee data; uncertain writes or audit completion retain locks for reconciliation. Existing booked appointments now have web and native attendee editors. The mobile API and UI require both shared and mobile feature gates. Synthetic service coverage includes role revocation, reassignment, stale version, lost acknowledgment and audit privacy. Native component, typecheck, lint and 142 tests plus CRM general verifier passed. Native `12d4881` is local only.

Adding attendees during booking, dedicated web/mobile API coverage, actual browser and device tests, target schema capacity and coordinated release remain open. The optional attribute is not applied. No invites are sent.

## Booking and connected checks

Web and native booking now accept optional attendee entries. The native retry identity includes normalized attendees and rejects changes on the same submission; web creation verifies a lost acknowledgment and retains locks on uncertain outcomes. Synthetic web/service and mobile API tests cover gate, scope, stale edits, changed retry and privacy; a native interaction test checks retry payload remains unchanged. CRM verifier and native typecheck/lint/143 tests pass. Native commit `59a5e93` is local only.

Source remains default-off and the optional schema unapplied. Target capacity, real browser/device behavior, concurrency and recovery acceptance and coordinated release are deferred. No email invitations, deployment or OTA publication occurred.
