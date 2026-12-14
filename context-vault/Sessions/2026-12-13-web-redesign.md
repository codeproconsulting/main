# W0/W1 source inventory and continuation

14 December 2026. Approved scope: W0 and W1 staff web workspace. This is a source inspection, not a rendered baseline, study or release acceptance. The original W1 source commit is `5a0dea98`; its immediate parent `4bc1862d0643252f35a4def45799be9fcebba172` is the pre-W1 comparison revision. Current reviewed source revision was `a272d2282a236a4be699f3d590ce42ace52b3327`. Both versions need the same isolated, synthetic fixture and viewport when compared. Do not use the live CRM or real records.

## Route and interaction inventory

| Card | Entry, controls and exit | Scope and important states |
| --- | --- | --- |
| W001 `/admin/login` | Logo links to public site; labelled username/email and password; POST sign-in; administrator recovery guidance. Query `signout=unconfirmed` displays warning. No hidden form fields. | `dashboardRequest` and same-origin check; setup-disabled state, missing credentials, invalid credentials, rate limiting and unconfirmed revocation. Restricted manager signs in to leads; other permitted staff to overview. |
| W002 `/admin/logout` | Sign out is a POST form in the account area; GET returns 405. Redirect to sign-in; `signout=unconfirmed` means remote revocation not confirmed. No hidden fields. | Same-origin and host checks; local cookie cleared even if revocation cannot be confirmed. Do not claim remote revocation succeeded. |
| W003 `/admin` shell | Brand returns to overview or restricted manager leads; skip link; current-area label; grouped navigation; account sign out; public website link. Compact disclosure closes on ordinary link selection or Escape. No query keys, hidden fields or dirty-form controls are introduced by the shell. | Loader requires staff. Work, Operations, Content and Settings links reflect role and feature flags; owner Finance remains owner-only; content routes use content permission. Restricted manager has no overview and is redirected to leads. Route authorization remains server-side. Dirty-form blocking belongs to child routes and needs actual router testing. |
| W004 `/admin/` | Overview, scoped metrics, first five open follow-ups, unread reminders when enabled, up to six recent enquiries and links to each existing destination. No form, query key or hidden fields. | Restricted manager redirects to leads. CRM and editorial layouts differ. Reminder unavailable, partial and disabled states differ; follow-up counts describe the loaded page when more exist. Document expiry link is separately gated. |

Before source showed the login marketing split, ungrouped sidebar and greeting/recent-enquiries-led overview; current source has a compact branded sign-in, grouped role-scoped navigation and follow-up-led overview. This comparison describes markup only; it does not establish visual quality or usability.

## W0 composition candidates to compare visually

The guide's approved geometry remains authoritative. Sketches are reading-order proposals, not screenshots or a retrospective claim that visual baselines were frozen before code.

**Desktop, 1440 × 900**: Option A puts 232px navigation beside a 56px context bar; below are Overview, divided metrics, then follow-ups and reminders side-by-side. Option B places reminders above the work list across the page. Prefer A as the test hypothesis because both work and reminders remain visible together; reject it if a long reminder or zoom compresses the work column or obstructs actions. Login is one centred card, logo → fields → feedback → submit → guidance.

**Compact, 390 × 844**: Option A uses brand → collapsed navigation → account → context → overview → metrics → follow-ups → reminders → recent enquiries. Option B keeps a horizontal link strip. Prefer A as the test hypothesis because labels can wrap and each destination remains reachable without horizontal scrolling; verify that the disclosure and account block do not push the first obligation too far down. At 320px also check sign-in overflow. Keyboard order follows DOM order: skip → brand → disclosure and permitted links when open → account → content links. Verify rather than assume focus order.

Stress fixtures: synthetic long staff name and follow-up title; long status; missing destination; empty work with unread reminders; unavailable reminders; setup-disabled and invalid sign-in; owner, global manager, restricted manager, counsellor, editor and publisher. For each role test both widths, 200% zoom where applicable, disclosure/Escape and keyboard focus, return after successful interaction, error and permission-restricted state. Exercise a child dirty-form blocker and navigate elsewhere afterwards. Capture initial and activated states for both revisions and compare at identical scroll position. W0's additional counsellor lookup, owner expense, manager report and editor draft traces are still pending; no timings are inferred from source.

## Evidence and exact next action

Focused synthetic component tests on 14 December: `node --test tests/login-redesign.test.mjs tests/workspace-shell-redesign.test.mjs tests/overview-redesign.test.mjs` passed 16/16. These mock router and browser APIs and do not establish pixel layout, keyboard operation, actual auth or screen-reader behavior. Current computer-use inventory reports local browser access unavailable, so no baseline screenshots, human walkthroughs or visual acceptance were obtained.

Next: enable local browser access in Codex Work settings, then run an isolated synthetic preview of `4bc1862d0643252f35a4def45799be9fcebba172` and current W1. Capture and inspect the guide's W0 evidence before deciding whether more W1 source changes are required. Do not change live data, finance, the public website or deployment for this check. Retain the separate suspended finance/payment and document email checkpoints.
