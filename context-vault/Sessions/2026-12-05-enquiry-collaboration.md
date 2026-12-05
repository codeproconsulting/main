# CRM-COLLAB-01 — handoff notes and mentions

Implement the approved enquiry handoff notes and staff mentions across web and native. Inspect existing note and ownership/notification security first; recipients must have current access. Target, deployment and device acceptance remain separate.

Default-off scoped web/native handoff note and single eligible recipient mention are implemented, using deterministic note/notice IDs and current-access checks. Synthetic tests cover scope, revocation and lost acknowledgements. Recipient discovery considers the first 100 active staff. Next: integrate handoff with ownership transfer and support multiple recipients while preserving safe retries; target/browser/device acceptance remains pending.

Continuation: multi-recipient handoffs now validate up to 10 eligible recipients before writing and create deterministic individual notices. Web assignment can open the separate note after a successful save; native guides the user through reload and the separate note. These writes are not atomic. Synthetic partial-delivery, retry and assignment failure checks pass. The first-100 staff picker limit and target/browser/device acceptance remain.

Recipient discovery now pages raw active staff in bounded groups of 100 rather than stopping at the first page. Web and native preserve selections across pages; native checks enquiry version and keeps drafts on paging failures. Synthetic >100-staff and native paging tests pass. Target active-staff cursor query, browser and physical-device acceptance remain pending.

Web interaction tests now cover cross-page selections and controlled note preservation, empty pages, fetch errors, stale enquiry and access loss. React test renderer is a development-only dependency. Browser/device and target active-staff cursor acceptance remain separate.
