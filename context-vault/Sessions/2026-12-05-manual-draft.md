# MOB-MANUAL-DRAFT-01 — durable manual enquiry draft

The approved mobile backlog records process-death recovery for manual enquiries as unfinished. Implement an encrypted, account-bound draft retaining the original submission ID and immutable attempted payload, with explicit user review and submission. Do not store applicant data in tests or documentation. Offline/device and production acceptance remain separate. [[Feature Ledger]]

CRM-TAGS-FILTER-01 remains staged and default-off; target query/load, coordinated writer deployment and browser/device acceptance remain open. [[2026-12-05-tag-filter]]

Native local commits `a5985ef` and `9e99a08` stage encrypted one-draft storage, online-issued form recovery, offline edits, explicit submission and immutable uncertain retries. Synthetic storage and component tests cover account isolation, corruption, lost storage/server acknowledgments, offline editing, background discard and definite validation rejection. Native typecheck/lint/136 tests and CRM verifier pass. A 350 ms debounce plus best-effort background flush can lose the most recent edit on sudden process death; explicit save is available. Actual Router, device, process-death and target acceptance remain pending.

Native `2aa6336` keys the form by session and blocks delayed sends after background/unmount. Native `aa85fdd` preserves retry mode when the attempted marker completes during background. Synthetic component and actual navigation-guard checks plus native typecheck/lint/139 tests and CRM verifier pass. Actual Router, device/process-death and target acceptance remain pending; the debounce window is unchanged.
