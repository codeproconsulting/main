# Espo read-only reconciliation reliability

The last full live read-only reconciliation failed with an unspecified error; a later bounded 100-record diagnostic succeeded. The failure cause remains unknown.

The source now retries only idempotent target reads for transient HTTP 429/500/502/503/504, timeouts and recognized fetch failures, up to two retries with bounded delay. Authorization and other errors fail immediately. A failed scan produces no partial success; the CLI emits only a safe error category without source or target values. In-flight reads may complete after one worker fails; no writes are made.

Seven synthetic reconciliation tests pass, including bounded retry, exhaustion, authorization failure, private reporting and unchanged aggregate behavior. The actual target has not been rescanned with this change; wait for coordinated maintenance and verify full results before recovery/import. [[Sessions/2026-12-08-espo-source-guard]]
