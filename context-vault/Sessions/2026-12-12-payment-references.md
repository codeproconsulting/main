# Customer payment references

Initial owner-only server service and source-only private collection schema are staged behind `CRM_PAYMENT_REFERENCES_ENABLED`, default off. Records contain a reference and status; no amount or payment processing. Create uses a deterministic ID; ambiguous writes retain locks. Status change uses versions and stores the latest reason in the private record. Audit activities omit reference and reason. Gated owner-only web and native lead interfaces are source-staged; per-version private history is source-staged. Target authorization, failure recovery and private schema remain unverified.

Synthetic test checks owner restriction, validation, duplicate form, stale version, revocation and audit privacy. No production data or infrastructure changed.

Read-only owner payment inspection is separately gated by `CRM_PAYMENT_REFERENCE_INSPECTION_ENABLED` and, for mobile, `CRM_MOBILE_PAYMENT_REFERENCE_INSPECTION_ENABLED`. It reads a single record and history version plus at most 100 lead activities. Evidence may be incomplete or stale and does not prove an earlier write has stopped. It never modifies records or releases locks; supervised recovery remains unfinished.
