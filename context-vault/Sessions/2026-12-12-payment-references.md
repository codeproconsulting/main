# Customer payment references

Initial owner-only server service and source-only private collection schema are staged behind `CRM_PAYMENT_REFERENCES_ENABLED`, default off. Records contain a reference and status; no amount or payment processing. Create uses a deterministic ID; ambiguous writes retain locks. Status change uses versions and stores the latest reason in the private record. Audit activities omit reference and reason. The service is not connected to web or mobile and does not maintain full status history. Target authorization, failure recovery and private schema remain unverified.

Synthetic test checks owner restriction, validation, duplicate form, stale version, revocation and audit privacy. No production data or infrastructure changed.
