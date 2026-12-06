# CAL-ATTENDEES-01 — appointment attendees

The approved calendar plan includes attendees. A standalone helper validates up to ten attendee names and optional email addresses, normalizes emails and rejects malformed or duplicate values. One synthetic test and general CRM verification passed. The helper is not connected to storage or clients; no attendee data is yet stored or displayed. [[Feature Ledger]]

Next: additive optional schema and default-off, scoped/versioned writes; connect web and native creation/editing, with retry-safe booking and privacy-preserving audit. Validate each end-to-end flow before release. No provider invitation, production schema, deployment or OTA action occurred.

An optional attendee attribute is now defined in the setup schema and the appointment type; it has not been provisioned. Stored-data parsing treats legacy missing values as empty and rejects malformed values. No caller reads or writes it yet.

## Existing booking edits

A default-off, versioned update service checks current staff and enquiry scope under lead, staff and calendar locks. Audit stores appointment/version metadata rather than attendee data; uncertain writes or audit completion retain locks for reconciliation. Existing booked appointments now have web and native attendee editors. The mobile API and UI require both shared and mobile feature gates. Synthetic service coverage includes role revocation, reassignment, stale version, lost acknowledgment and audit privacy. Native component, typecheck, lint and 142 tests plus CRM general verifier passed. Native `12d4881` is local only.

Adding attendees during booking, dedicated web/mobile API coverage, actual browser and device tests, target schema capacity and coordinated release remain open. The optional attribute is not applied. No invites are sent.
