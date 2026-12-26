# Review manual enquiry reminders on the CRM and Staff

[[../Session Wall]] · [[../Feature Ledger]] · [[../06 Deployment]]

## Scope

A lead can have a manual next date even when it has no open task. Provide a due list from Follow-ups across all visible enquiries. Use Pakistan office midnight to split remaining work today from later reminders. Preserve staff display timezone, identity, ownership, permission checks, version conflicts and history. Keep manual reminders, assigned tasks and imported notes distinct. Do not start a worker or send a message.

## Acceptance

Check the API using synthetic dates on both sides of midnight. Exercise renewal of the cutoff, pagination, scope changes and the next-action rule. Confirm the version advances once, the audit carries the previous date, and interrupted changes require a new read. Cover the same path in browser and native controls. Old builds must retain their previous paths. Record the verified revisions separately from [[../Hermes Production Activation]].

## Delivered in source

From Overview or Follow-ups on the web and Today or Tasks in Staff, open the due list. Filter by time or permitted assignment and open an enquiry. Use the office picker, add a reason and save a reviewed change. See the manual date in history separately from any task. A closed record can reopen with a future reminder in a single versioned edit. A distinct Staff action prevents an older server from applying just the stage. See [operator checks and steps](../../docs/LEAD-WORKSPACE.md#enquiry-reminders).

## Verification and corrections

The server suite covers date partitions, legacy seconds, several pages, denied scopes, revocation, stale writes, next-action rules, history, uncertain acknowledgements and conflicts with duplicate review. The first broad run caught two issues. A generic date submission was still used by a concurrency test, and an enforced next action could block reopening. Both ordinary edits and reviewed date edits now race duplicate reconciliation in the test. Reopening supports the next action on both platforms. The final CRM check passed types, 1,233 tests and build.

Browser scenarios passed including departure, changed confirmation, stale tabs, scoped return and reopening. Layout passed 68 role/route pairs, 476 views and 8,400 measurements. Paired preview checked client and server against fictional records. Android emulator checks covered setting, history, clearing, preserved tasks, owner counts, scope and Back. The final reopening flow has paired and browser evidence. It still needs an installed-device pilot.

Staff main `91f36c4` passed types, lint, 682 tests and Android/iOS exports. A refresh test caught a manager scope reset. The fixed client also updates only the previous authorized secure snapshot and retained copies without extending their deadlines. Compatibility matched preview 1.0.5 build 7. No device release, real lead write, message, migration or worker activation. The reviewed CRM production pin is earlier.
