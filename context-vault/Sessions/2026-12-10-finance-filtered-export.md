# Mobile filtered finance export

A separately gated native Finance action shares the selected monthly search, category, payment-method and status filters. The owner-only server re-runs the bounded monthly report, validates filters, applies existing CSV formula escaping, rechecks owner/session access and audits the export count without recording the search text. The user confirms disclosure; results are a live re-read and may differ from the displayed view. The existing full-month export remains available.

Synthetic tests cover filter matching, invalid filters, formula escaping, owner/non-owner access, audit and native confirmation. Actual target query/load, share destinations and device acceptance remain pending. No production or original Espo import change occurred. [[../Feature Ledger]]

Local checkpoint: CRM typecheck, tests and build passed; native typecheck, lint and 317 tests passed. The initial full-export audit assertion exposed a compatibility change; unfiltered audit shape was preserved and the corrected focused tests passed. Actual target and device acceptance remain pending.
