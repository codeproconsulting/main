# Mobile finance draft queue

Status: native source implemented and synthetically tested; target, device and release acceptance pending. Native commit `0847713` remains local.

The owner may retain up to five encrypted device expense drafts and review or explicitly record them independently. Each has its own stable submission ID. Existing single drafts are read without changing their IDs, attempted drafts remain immutable until their outcome is checked or the same request is retried, and creating a new draft cannot overwrite an existing ID. The two-bank manifest scheme preserves previously committed drafts if a replacement write fails. Starting a prepared blank form consumes its token before saving, as in [[2026-12-10-mobile-finance-offline-preparation]]. The UI blocks new recording when device draft storage cannot be checked.

A single saved draft retains the legacy storage shape. Multiple drafts require the new array format, which older clients cannot read; do not roll back to an older client while multiple drafts exist without a tested recovery procedure. Drafts stay on the device until individually submitted, confirmed and cleared, or discarded if not attempted. Restored session and existing owner checks still apply; changes to permissions cannot be checked offline.

Synthetic storage and component tests cover single-draft migration, five-draft capacity, same-ID collision, partial bank failure, individual removal and recording one draft while another remains unconfirmed. Native typecheck/lint and 355 tests passed; the added interrupted-bank test passed afterward. CRM session verifier typecheck/tests/build passed. Real device/process-death, downgrade, Appwrite target, OTA and deployment acceptance remain pending. No import action occurred.
