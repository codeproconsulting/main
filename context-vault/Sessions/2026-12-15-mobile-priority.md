# Mobile priority · 15 December 2026

The user redirected work to native mobile functionality first and mobile redesign next; web W0/W1 is suspended with its previous acceptance and next actions retained in `session-state.json`. M1 covers the shell, Today, More and Account. Later packages and production release are separate.

The native Account screen now asks for confirmation before removing the saved read-only workspace. Cancel and background transitions do not call removal; the explanation distinguishes pending drafts. A focused synthetic interaction test covers cancel, background and confirmation. Initial lint identified an effect rule violation; it was corrected and lint and the focused test subsequently passed. Typecheck and full suite are being checked separately. This does not establish native visual, screen-reader, process-death or target acceptance.

Next: identify and deliver the next missing connected mobile feature from [[Feature Ledger]], then implement the remaining M1 cards against [[Mobile UI Redesign]]. Inspect real roles and guard behavior before editing. No production data, release, deployment or OTA changed.

Verification checkpoint: native typecheck and lint passed, and the complete native test suite passed 481 tests. Mobile commit `d98c5bd` is local only; no mobile remote is configured. The correction is implemented, not visually accepted or published. The M1 package remains in progress.
