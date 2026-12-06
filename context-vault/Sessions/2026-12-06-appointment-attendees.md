# CAL-ATTENDEES-01 — appointment attendees

The approved calendar plan includes attendees. A standalone helper validates up to ten attendee names and optional email addresses, normalizes emails and rejects malformed or duplicate values. One synthetic test and general CRM verification passed. The helper is not connected to storage or clients; no attendee data is yet stored or displayed. [[Feature Ledger]]

Next: additive optional schema and default-off, scoped/versioned writes; connect web and native creation/editing, with retry-safe booking and privacy-preserving audit. Validate each end-to-end flow before release. No provider invitation, production schema, deployment or OTA action occurred.

An optional attendee attribute is now defined in the setup schema and the appointment type; it has not been provisioned. Stored-data parsing treats legacy missing values as empty and rejects malformed values. No caller reads or writes it yet.
