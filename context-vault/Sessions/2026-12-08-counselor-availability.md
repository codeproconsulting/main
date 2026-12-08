# Counselor availability

Source stages explicit weekly local-time availability and timezone settings for authorized staff on web and native. Validated saves use current access, expected prior state and an audit; native drafts survive background and freeze if the saved schedule changes. No availability is inferred from an empty schedule. Synthetic validation, save and native interaction tests pass.

Booking does not yet use this schedule. Scoped lead/owner review, scheduling races, exceptions/leave, overnight windows, an end at midnight, target schema and real clients remain open. The feature is default off and has not been deployed. [[../Feature Ledger]]

Native checkpoint `a30a411` is local only. Native typecheck, lint and 224 tests pass; CRM typecheck, tests and build pass. Dedicated authenticated web action and mobile API tests are still required before settings acceptance.
