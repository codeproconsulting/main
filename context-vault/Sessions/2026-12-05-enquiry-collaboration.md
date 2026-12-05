# CRM-COLLAB-01 — handoff notes and mentions

Implement the approved enquiry handoff notes and staff mentions across web and native. Inspect existing note and ownership/notification security first; recipients must have current access. Target, deployment and device acceptance remain separate.

Default-off scoped web/native handoff note and single eligible recipient mention are implemented, using deterministic note/notice IDs and current-access checks. Synthetic tests cover scope, revocation and lost acknowledgements. Recipient discovery considers the first 100 active staff. Next: integrate handoff with ownership transfer and support multiple recipients while preserving safe retries; target/browser/device acceptance remains pending.
