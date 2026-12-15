# Native account hierarchy

Historical native evidence · [[../Session Wall|Current session]] · [[../Design/Mobile Dashboard Execution|Mobile design]]

UI-M1-ACCOUNT stages the approved M004 hierarchy. The account page now presents identity, installed version and update controls, then the saved workspace and removal confirmation, followed by the existing pending-device-work sections and conditional working preferences. Pending expense drafts are identified as being in Finance. Work panels remain mounted; this change does not clear, submit, or migrate drafts. Existing restart guard, foreground confirmation and failure handling remain in place.

Native `4895779` is local only. Typecheck, lint and all 493 tests pass, including synthetic ordering and existing removal cancellation/background checks. These do not prove actual device storage, lifecycle, screen-reader or visual acceptance; those remain pending. OTA publication and production deployment were not performed. The Today checkpoint is [[../Sessions/2026-12-15-mobile-today-timeline]].
