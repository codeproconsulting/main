# Preferred language at enquiry intake

The main contact, education assessment, immigration contact and education blog enquiry forms now accept an optional preferred language. The existing lead details allowlist stores it without a new database attribute and retains retry consistency. When no communication-preference record exists, counselor routing and the initial staff preference form use that intake value. An existing preference record, including an explicitly blank language, takes precedence. This is not marketing consent. [[../Feature Ledger]]

Synthetic intake validation, stable retry, scope, stored-preference precedence and counselor matching pass. Real browser, target worker and release acceptance remain pending. No historical data was modified. [[../06 Deployment]]

Local checkpoint: CRM typecheck, tests and build passed, including synthetic routing-precedence and retry validation. Real public-browser, target worker and deployment checks remain open. [[../06 Deployment]]
