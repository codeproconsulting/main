# CRM-INACTIVITY-01 — inactive enquiry review tasks

The approved CRM plan section 8 calls for an internal review/nurture task when a lead is inactive. The existing aged-enquiry report explicitly measures only record updates and must not be represented as last contact or complete inactivity.

## Starting point

Not implemented. Inspect activity events, contact attempts, task/appointment updates, existing first-contact and reminder workers, role settings, private indexes and worker checkpoints. Define activity conservatively from verified evidence; avoid silently treating a missing or incomplete activity stream as inactivity. Do not contact customers or infer consent.

## Source acceptance

- Management can configure or disable the inactivity period and identify responsible staff; the feature and worker remain default off.
- A bounded, retry-safe worker creates at most one appropriate internal review task per inactivity cycle, rechecks current owner, open stage and activity under shared locks, and skips uncertain or incomplete evidence.
- Web/native staff can see the reason and source of a generated task; management can inspect health/recovery. Concurrent activity, reassignment, closure, revocation, retries and ambiguous writes are tested.

Target schema/index, worker activation, production deployment and browser/device acceptance remain separately deferred. Do not label an arbitrary lead update timestamp as actual inactivity.

## Connected source checkpoint

Default-off web/native management settings stage a 7–365 day policy and an explicit UTC coverage date from which recorded CRM activity is considered reliable. The bounded opt-in intake worker pages five leads, uses the latest valid recorded lead activity within that coverage period, rechecks activity and assignment before writing, skips open tasks/closed or unassigned leads, and creates one deterministic internal task per source activity. Audit details identify the timestamp and threshold; task detail surfaces that basis without claiming to observe external interactions. Private worker health is staged; task/audit/policy uncertainty retains the relevant locks. No customer communication is sent.

Synthetic tests cover policy authorization/version, valid evidence, missing or malformed evidence, existing tasks, closed leads, deterministic retry, unknown task writes, five-record paging, health, activity changes during lookup, web/mobile policy routes and native settings. Actual target index/order, historical coverage, coordinated activity writers, worker operation, browser/device and production acceptance remain open. The coverage date is an explicit management decision; no current production setting or worker activation is implied.

The current worker processes at most five candidates per cycle and keeps its cursor in process memory; a restart begins from the first page. Large directories and repeated restarts can delay later enquiries. This is a source limit requiring target load/continuity acceptance, not evidence of a production service-level guarantee. Synthetic checks additionally cover a new activity cycle and lost task acknowledgement/final-audit failure.

Generated inactivity review tasks are blocked from the existing separate duplicate-enquiry task move because their source activity belongs to the original enquiry. Staff must resolve the task before moving duplicate work; a coordinated source-evidence transfer is not implemented. This guard remains active even if the feature gate is later disabled.

The open-follow-up check also skips pending recurring successors. Synthetic coverage verifies that this state does not create a duplicate review task.

Synthetic checks also cover repeated worker cycles without inflating the created count, pending recurring follow-up suppression, coverage-date validation, policy changes during lookup and duplicate-move protection. Final target multi-process and incomplete-recording behavior remain unverified; the feature stays off until the operator confirms coverage and writer coordination.

Final local verifier passed CRM typecheck, 662 tests and build; native typecheck/lint and 164 tests passed. Native `7178fea` is local only. Built CLI, multi-process writer coordination, target query/index, history coverage, device and release acceptance remain pending.

A fresh, isolated temporary build of the intake worker was exercised against a local synthetic HTTP Appwrite transport in production-lock mode: a cycle created one internal task, recorded health and released locks; a restarted process did not duplicate it. Additional synthetic tests cover actor revocation, owner deactivation, closure during lookup, degraded health and explicit simulated lock recovery. The test never reads the workspace environment or contacts the target. Existing lead-activity writer paths were inspected locally; target multi-process coordination, operational backfills and historical evidence completeness remain unverified.

The isolated built-worker synthetic restart and lock-recovery tests and the full CRM verifier passed. Target history completeness, query/index support, worker operation and real client acceptance remain pending.
