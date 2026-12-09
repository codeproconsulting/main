# CRM-LEAD-TIMELINE-CHANGES-01

The scoped enquiry timeline projects validated before/after owner, stage and priority from completed lead update and round-robin audit events. Pending requests, unchanged fields and malformed values are omitted. Web resolves staff labels using its existing scoped directory; mobile resolves them on the server, falling back to a generic label without returning staff IDs. Historical events without compatible details remain unchanged. This is not a historical workload report.

Focused synthetic projection and authenticated mobile API tests passed. An initial API compatibility assertion caught an added empty field; projection now omits it on entries without changes. Target/browser/device and release acceptance remain pending. Espo import and retained locks remain unchanged. [[../Feature Ledger]]

CRM verifier passed typecheck, full tests and build; native typecheck, lint and 278 tests passed. Native commit `f287c9b` remains local. No target or real-client acceptance has occurred.
