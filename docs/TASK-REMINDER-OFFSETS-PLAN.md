# REMIND-07: configurable task reminder times

Approved basis: section 8 of the CRM implementation plan lists task reminder offsets. Source work only; deployment, schema provisioning, provider sends, Android/device testing and APK/OTA remain deferred.

## Contract

Keep the due reminder and allow optional one-hour and one-day advance reminders. Persist a canonical bounded string of offsets in minutes; omitted/empty means due only. Accept only the three finite values 0, 60 and 1440, reject duplicate/unknown/malformed input, and always retain 0. No arbitrary cron or new dependency.

Reuse the shared current-assignment policy. Separate actual task due eligibility from notification trigger eligibility: advance reminders are eligible from their trigger until the task due instant; after that, only the due reminder remains current. Restart must not flood a user with missed advance notices. Version and effective assignee remain part of identity; legacy due-notice identity remains unchanged. Optional notification offset metadata distinguishes new advance notices. Read-side validation must invalidate changed, closed, moved and no-longer-current reminders, including delegated tasks. Escalation remains based on the actual task deadline.

Worker scans at most the supported one-day horizon and rechecks current source under existing locks. Advance titles distinguish upcoming from due work. Delegated provider email remains excluded, and this feature must not perform provider sends during acceptance.

Creation and reasoned/versioned reminder-setting edits use existing task lifecycle services. Bind creation retries to the setting, preserve it in recurring successors and handoffs, and retain fail-closed uncertain writes. Web and native controls are capability gated; old servers omit controls. Existing personal/lead permissions stay unchanged. Offline metadata may use an explicit allowlist, never contact or outcomes.

## Acceptance

1. Shared boundary/validation tests prove canonical settings, exact trigger instants, missed-window suppression, actual-due separation, current assignment and stale-notice rejection.
2. Service/API/worker tests prove reason/version/auth gates, replay consistency, recurrence retention, distinct deduplication, bounded query and no stale delivery after completion/reschedule/settings changes.
3. Web/native rendered controls prove creation/edit/preservation, old-server compatibility, draft/cache/uncertain guards. Required CRM checks and native typecheck/lint/tests/exports pass.

Do not enable a release flag or apply optional schema until all source criteria and separate coordinated release acceptance pass.
