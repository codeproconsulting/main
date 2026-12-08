# Counselor availability

Source stages explicit weekly local-time availability and timezone settings for authorized staff on web and native. Validated saves use current access, expected prior state and an audit; native drafts survive background and freeze if the saved schedule changes. No availability is inferred from an empty schedule. Synthetic validation, save and native interaction tests pass.

Booking does not yet use this schedule. Scoped lead/owner review, scheduling races, exceptions/leave, overnight windows, an end at midnight, target schema and real clients remain open. The feature is default off and has not been deployed. [[../Feature Ledger]]

Native checkpoint `a30a411` is local only. Native typecheck, lint and 224 tests pass; CRM typecheck, tests and build pass. Dedicated authenticated web action and mobile API tests are still required before settings acceptance.

Booking views now display the assigned counselor’s scoped weekly schedule or an explicit unavailable state. Authenticated web action and mobile API checks cover saves, stale versions and foreign enquiry denial; native tests cover display and stale enquiry state. Hours are informational: proposed-slot evaluation and leave exceptions remain unfinished.

Native booking display checkpoint `b9afb14` is local only; native typecheck/lint and 225 tests plus the CRM verifier pass. Proposed-slot evaluation remains the next source action.

Optional enforcement now checks current weekly hours under existing locks before new bookings or reschedules. Missing/invalid schedules and outside-hours slots are rejected; a completed booking retry remains valid if hours subsequently change. Synthetic mobile API, reschedule and DST checks pass. The gate defaults off, with no override, leave or overnight support; target and device acceptance remain pending.

Enforcement checkpoint: native `603f8bb` is local only; native typecheck/lint/225 tests and CRM typecheck/tests/build pass. Continue with leave, reasoned exceptions and overnight windows before considering enforcement activation.

Overnight and midnight-end weekly windows are staged behind a separate gate, with next-day labels and older-client overwrite protection. Synthetic boundary, web action, mobile API and native interaction tests pass. Leave and reasoned overrides remain unfinished.

Native overnight checkpoint `e8e8305` is local only. Native typecheck/lint/226 tests and CRM typecheck/tests/build pass. Leave and reasoned overrides remain next.

Days-off settings now record up to 30 non-overlapping inclusive local-date ranges without reasons on web/native. Optional booking enforcement respects stored dates even when leave editing is disabled; existing bookings are not modified. Synthetic service, authenticated API/web, native draft and overnight-boundary checks pass. One-off overrides and target/device acceptance remain pending.

Native days-off checkpoint `36b206e` is local only. Native typecheck/lint/228 tests and CRM typecheck/tests/build pass. A reasoned one-off override remains the next source action.

Reasoned one-off overrides now support current global managers on web/native creation and rescheduling behind separate server/mobile gates. They can cover recorded hours or days off, never bypass overlapping appointments or unknown/invalid schedules, and are recorded in audit details and booking retry identity. Synthetic role, web/API, conflict and retry tests pass. Target, browser/device, retained-lock reconciliation and activation remain pending.

Native override checkpoint `e8c41fa` is local only. Native typecheck/lint/228 tests and CRM typecheck/tests/build pass; synthetic override tests cover current manager permissions, conflicting appointments, audit acknowledgement and exact retries. Real target/lock and client acceptance remain pending.
