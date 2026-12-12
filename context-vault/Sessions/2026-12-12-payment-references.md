# Customer payment references

Initial owner-only server service and source-only private collection schema are staged behind `CRM_PAYMENT_REFERENCES_ENABLED`, default off. Records contain a reference and status; no amount or payment processing. Create uses a deterministic ID; ambiguous writes retain locks. Status change uses versions and stores the latest reason in the private record. Audit activities omit reference and reason. Gated owner-only web and native lead interfaces are source-staged; per-version private history is source-staged. Target authorization, failure recovery and private schema remain unverified.

Synthetic test checks owner restriction, validation, duplicate form, stale version, revocation and audit privacy. No production data or infrastructure changed.

Read-only owner payment inspection is separately gated by `CRM_PAYMENT_REFERENCE_INSPECTION_ENABLED` and, for mobile, `CRM_MOBILE_PAYMENT_REFERENCE_INSPECTION_ENABLED`. It reads a single record and history version plus at most 100 lead activities. Evidence may be incomplete or stale and does not prove an earlier write has stopped. It never modifies records or releases locks; supervised recovery remains unfinished.

Native source now stores a minimal owner- and lead-bound attempt marker before a payment write, confirms secure storage, and restores read-only inspection after reopening. It does not store reference or reason in this marker. The marker clears only after a confirmed write; explicit supervised disposition and real-device lifecycle acceptance remain unfinished. Synthetic account, overwrite, lost acknowledgment, concurrency and restart interaction checks pass.

Follow-up source validates marker fields strictly, remounts the payment workspace on account or lead changes, and permits navigation after an uncertain attempt while keeping new payment writes blocked. Synthetic tests and typecheck/lint pass; physical device and supervised marker disposition remain pending.

The owner-only payment recovery queue is gated by `CRM_PAYMENT_RECOVERY_QUEUE_ENABLED`; native access additionally requires `CRM_MOBILE_PAYMENT_RECOVERY_QUEUE_ENABLED` and the existing mobile payment/inspection gates. The queue needs the source-defined activity event and payment-history state indexes, which are not provisioned. Results are bounded live evidence; overlapping or moving rows are possible. It never modifies records or releases locks.
