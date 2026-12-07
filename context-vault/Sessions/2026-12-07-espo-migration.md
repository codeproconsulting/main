# EspoCRM lead migration

MIG-ESPO-01 is the user’s urgent priority. The user reports more than 4,000 Espo leads, but no export or field mapping has been supplied. Build safe private dry-run, reviewed mapping, idempotent import and reconciliation; do not write to production or treat a CSV as including related activities or attachments. [[Session Wall]]

Implemented bounded local CSV review, explicit mapping validation and an in-memory planner with synthetic tests. No customer export or Appwrite target was accessed. Next: implement idempotent import and reconciliation; validate the real export privately.

Read-only target comparison added for occupied IDs, indexed contact matches and active mapped staff. Synthetic checks pass; historical unindexed data, concurrent changes and real target remain unverified. Actual import remains unimplemented.
