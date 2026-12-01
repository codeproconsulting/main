# REMIND-09: application deadline reminders and responsible review

Approved basis: implementation plan section 8 requires warnings to the case owner and manager at selected offsets. The existing case adapter delivers a one-day owner notice. Keep one named feature and preserve the tested task/appointment policies.

## Contract

Add finite one-day, three-day and one-week offsets, stored canonically on the case; omitted setting retains the existing one-day default. Management configures an existing open case with a reason and current version. This is a separate reminder-settings action; changing it must not overwrite stage, deadline, institution or private notes. Normal editing, handoff and reschedule retain settings while incrementing versions as before. Malformed values, closed cases/leads, partial assignment, inactive owner or missing deadline fail closed.

Management may explicitly nominate one active global owner/admin/manager as the responsible reviewer. Default reviewer is none; never broadcast a case to a directory. A reviewer must already have case/lead access: configuration creates no access grant. Recheck current role, revocation and case/lead scope on every worker/inbox read. Team-scoped reviewer support is separately unimplemented; never silently treat a restricted manager as global. Avoid duplicate reviewer delivery if reviewer is the case owner. Configuration options are bounded to the existing first 100 active staff and an eligible current selection; mutation revalidates each identity.

Worker source is opt-in/default-off. Scan no further than seven days, lock the current lead and recheck source. Preserve the legacy one-day owner notice identity. Offset/reviewer/version identities must deduplicate retries; settings/assignment/stage/deadline changes invalidate old notices. Notices expire at deadline; bounded configured catch-up before deadline may deliver the selected eligible notices once each. Management review is a distinct in-app notice kind that targets the existing application workspace. No reviewer or new three-day/week notice enqueues provider email. Existing one-day owner Resend behavior stays separately gated and unchanged.

Expose minimal management GET/POST settings on web/native, with current version/reason, dirty/cross-form guards, offline-cache clearing before writes, unknown-write freeze and explicit reload. Older servers omit the capability. Native source uses the existing API and Router, never a WebView. Configuration and reviewer directory are online-only; no new customer/contact data is cached.

## Acceptance

1. Pure canonical settings/trigger windows/current reviewer policy, default-off compatibility and closed/stale scope.
2. Shared versioned audited settings, role/current identity guards, lost acknowledgements/unknown lock handling, handoff preservation, worker bounded query/dedup and inbox invalidation/no grant.
3. Web/native controls, role and old-server capability, retry/uncertain/draft/cache acceptance, general CRM checks and native checks/both exports.

Schema provisioning, VPS/worker activation, provider setup/sends, Android tooling/device acceptance and APK/OTA remain deferred. Optional fields/config are source-only until coordinated release acceptance.

## Implemented source and local evidence

Settings service, pure policy, source-only optional schema, bounded worker/reviewer delivery, inbox validation, web form and native controls are connected. Current source uses management-only `case-reminders` GET/POST and the `CRM_CASE_REMINDER_OFFSETS_ENABLED` gate. Settings do not overwrite case stage/details/deadline. Normal case edits/handoffs retain settings and increment version. Reviewer failures are isolated so owner delivery can continue; one-day owner notice identity and optional legacy email behavior remain intact.

Targeted 78 tests passed in `/tmp/proconsulting-case-reminder-guarded.log`, covering canonical settings, current roles/versions, lost patch/audit acknowledgements, unknown writes, handoff preservation, notice suppression, bounded scans, recipient selection/dedup and review-failure isolation. The HTTP fixture initially expected settings on a case whose prior test had removed the deadline: the 409 was correct. It now explicitly verifies that rejection, sets a deadline via the existing API, and passes without weakening the source guard.

Rendered web `/tmp/proconsulting-web-case-reminders.log` and actual Expo Router native `/tmp/proconsulting-native-case-reminders.log` pass reason/version/reviewer payload, capability hiding, cross-form cancellation, failed cache clearing, uncertain-write freeze and selected values after reload. Styled screenshots inspected. Native typecheck/lint and 29 tests passed; final platform exports/general checks and exact checkpoint references are tracked in the session wall. These are synthetic checks, not physical-device or deployed acceptance.
