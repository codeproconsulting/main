# CRM-INACTIVITY-01 — inactive enquiry review tasks

The approved CRM plan section 8 calls for an internal review/nurture task when a lead is inactive. The existing aged-enquiry report explicitly measures only record updates and must not be represented as last contact or complete inactivity.

## Starting point

Not implemented. Inspect activity events, contact attempts, task/appointment updates, existing first-contact and reminder workers, role settings, private indexes and worker checkpoints. Define activity conservatively from verified evidence; avoid silently treating a missing or incomplete activity stream as inactivity. Do not contact customers or infer consent.

## Source acceptance

- Management can configure or disable the inactivity period and identify responsible staff; the feature and worker remain default off.
- A bounded, retry-safe worker creates at most one appropriate internal review task per inactivity cycle, rechecks current owner, open stage and activity under shared locks, and skips uncertain or incomplete evidence.
- Web/native staff can see the reason and source of a generated task; management can inspect health/recovery. Concurrent activity, reassignment, closure, revocation, retries and ambiguous writes are tested.

Target schema/index, worker activation, production deployment and browser/device acceptance remain separately deferred. Do not label an arbitrary lead update timestamp as actual inactivity.
