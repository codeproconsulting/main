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


### Browser continuation · 14 December 2026

@Browser inspected setup-disabled login on current source and pre-W1 revision `4bc1862d0643252f35a4def45799be9fcebba172` with Appwrite disabled. At the default desktop viewport the earlier revision uses a split marketing panel; current source presents a centred branded card with labelled fields and a disabled setup action. The earlier revision was also viewed at 390 × 844. On current source the first Tab focused the brand link. These observations do not establish full responsive or keyboard acceptance. The baseline server reported a Vite filesystem allowlist error for symlinked dependencies, so hydrated interaction there was not verified. Synthetic authenticated roles, errors, dirty forms, viewport matrix and W0 traces remain pending. The first local request redirected to the configured CRM hostname; it was closed without sign-in or data changes. Subsequent preview pinned the local origin and disabled Appwrite. Neither production data nor deployment was changed. Next use self-contained dependencies or an explicit safe Vite allowlist in an isolated copy, confirm hydration, and build synthetic role fixtures before comparison.


### Hydrated synthetic browser continuation · 14 December 2026

Disposable copies of current HEAD and pre-W1 `4bc1862d0643252f35a4def45799be9fcebba172` used localhost-only servers with Appwrite disabled. A Vite filesystem allowlist permitted the shared dependency directory; removing unused server-only imports after replacing the copies' loaders resolved client hydration. No application source or live data was changed. An initial unhydrated compact-menu observation was a fixture failure, not evidence of an application defect.

@Browser compared the synthetic owner overview at desktop: baseline placed reminders above recent enquiries and follow-ups; W1 placed follow-ups first alongside reminders. At compact width, W1 navigation started collapsed after hydration; keyboard Tab reached skip, brand and disclosure, Enter opened it, and Escape closed it with focus on the disclosure. Synthetic owner, admin, global manager, restricted manager, counsellor, editor and publisher loader data produced the expected navigation differences, including owner-only Finance and no owner/content links for the restricted manager. This injected fixture bypassed real authentication and the restricted-manager overview redirect; it is not authorization acceptance.

A disposable synthetic child route using React Router's blocker retained entered text after blocked navigation and Stay; Leave completed the transition and focused the destination main region. This does not verify any actual child form. The synthetic populated owner overview had document scroll width equal to viewport at 320, 390, 768, 1024, 1280 and 1440 CSS pixels. The checks did not establish zoom, forced colours, assistive technology, full visual captures, all role/state combinations or the W0 lookup, finance, report and draft traces. No application fix was identified in this limited pass. Both acceptance criteria remain pending.

### Compact reading order and actual-form check · 14 December 2026

The compact populated overview put summary metrics before follow-ups, contrary to W004. `app/admin/overview.tsx` now places work before summary in document order; `app/admin/admin.css` keeps the summary visually first above 600 CSS pixels. At 390 × 844 in @Browser with synthetic counsellor data the follow-up heading appeared before the summary, and at 1440 × 900 the summary appeared above the follow-up. Neither viewport had page-wide horizontal overflow. Focused tests cover work before summary in reading order. This is a local source change, not deployed.

The actual `staff-timezone.tsx` component, with its loader and action replaced only in a disposable preview, retained a synthetic edit after a compact-menu navigation was blocked and Keep editing was selected. Discard and leave reached Overview and focused main. A synthetic login action returned an error; the browser focused its alert and the 320px viewport had no page-wide overflow. The sign-out-unconfirmed warning appeared. These checks do not prove actual authentication, server revocation or persistence. Remaining W0 scenarios, role/mode matrix and external acceptance are still pending.

### Local authenticated browser checks · 14 December 2026

The unmodified local application used a loopback synthetic Appwrite substitute with only in-memory sessions and generated fixture records; no production service was contacted. @Browser signed in as owner, admin, global manager, team-restricted manager, counsellor, editor and publisher. Owner reached Overview; the restricted manager reached team enquiries and direct `/admin` redirected there; direct Finance returned 403. An editor's direct enquiries request returned 403. Menus reflected each role. Keyboard sign-out returned to login; Back revalidated and redirected to login. GET `/admin/logout` returned method-not-allowed and left an editor signed in. This validates application paths against a test double, not actual Appwrite or release configuration.

Forced-colours emulation exposed a current-navigation selection that depended on background colour. Added a system Highlight border for the active link in `app/admin/admin.css`; browser computed style showed a visible 3px system-colour border and `aria-current=page`. Reduced-motion was emulated alongside this check, but full assistive-technology and viewport/state acceptance remains pending. No production data or deployment changed.

The local synthetic manager opened Operational reports and expanded the populated monthly row by keyboard. The owner opened an empty Finance ledger; a populated expense review remains pending. A counsellor opened a synthetic enquiry by keyboard and returned with All enquiries; focus then landed on the page, not the record or list heading. Record that for W3 focus-restoration work. The mock does not implement query filtering, so it cannot establish lookup or permission-filter correctness; baseline comparisons and a representative multi-record fixture remain pending. An initial incomplete synthetic lead caused a safe error boundary; after adding missing synthetic fields the detail rendered. A repeated-login test reached local 429 rate limiting; restarting the local preview restored the test, not production state.

### Matched W0 owner and manager traces · 14 December 2026

Both unmodified revisions ran against the same loopback test service and synthetic data. Separate Vite caches were required: the first baseline sign-in failed with a client React context error while both servers shared the symlinked dependency cache; after isolating the baseline cache, sign-in and navigation worked. With one active GBP 42.00 expense and one void GBP 18.00 expense, both baseline and current showed GBP 42.00 monthly active spending. Filtering to voided showed one row and GBP 0.00 active in the view; both stated CSV covers the full month. No expense was written. This is a legacy-GBP synthetic comparison, not PKR acceptance.

For the same one-record manager fixture both revisions opened Operational reports, reported one lead, and expanded the December source row by keyboard to show one synthetic source. The mock does not simulate Appwrite query semantics or pagination; counsellor filtered lookup and editor recovery traces, compact comparisons and remaining W1 accessibility checks remain pending. No deployment or production data changed.

### Matched W0 enquiry and stale recovery traces · 14 December 2026

A loopback service with two synthetic enquiries and basic equality, search, offset and limit handling supplied the same records to both revisions. The counsellor searched by name, narrowed two rows to one, and opened that result by keyboard. In both versions browser Back returned to the unfiltered two-row list with focus on the page rather than the prior result. The return-context and focus gap predates W1 and is recorded under W3; this fixture is not evidence of actual Appwrite search/index behavior or page-two restoration.

Both versions opened the same synthetic editor article at saved version 2, reviewed a private recovery at version 1, displayed the recovered title/body separately, warned that it was stale and disabled automatic loading. An unsaved synthetic title appeared in reader preview and was retained on return to the visual editor. No article was saved or published. The mock initially rejected lock writes and the recovery appeared unavailable; allowing synthetic lock acquire/release fixed the fixture. A baseline dependency re-optimization briefly caused an invalid-hook error; a reload after optimization restored the editor. These are test-harness limitations, not application regressions. Further W0 viewport/state capture and W1 accessibility acceptance remain pending.

### W0 compact and page-two comparison · 14 December 2026

At 390 × 844 in @Browser, both revisions used the same 26-record synthetic counsellor fixture and loopback service. The baseline showed horizontal navigation and metrics/recent enquiries before follow-ups; W1 showed collapsed navigation and follow-ups before recent enquiries. Both had a 390px document scroll width. These were initial populated overview observations; reminders were disabled and they do not cover all role, error, empty or zoom modes.

Using keyboard activation of Next, each revision showed the synthetic 26th enquiry on page two. Opening it and using browser Back returned to page one with focus on BODY in both revisions. This confirms the pre-existing W3 page/context and focus gap under the mock's simple offset semantics, not real Appwrite pagination. The W0/W1 criteria remain pending. No production service or data was changed.

### Compact authenticated roles and unavailable reminders · 14 December 2026

With the real local application and a loopback-only synthetic service, @Browser signed in seven roles at 390 × 844: owner, admin, global manager, team-restricted manager, counsellor, editor and publisher. Each loaded its expected overview or team enquiries landing with the compact disclosure collapsed and document width equal to viewport. The owner alone had the Finance navigation link. A counsellor opened the disclosure and activated enquiries by keyboard; it closed and focused the destination main region. This is not proof of physical-device or screen-reader behavior.

With the same synthetic empty task page and a simulated notification-service 503, baseline and current overviews both displayed an unavailable reminder explanation and inbox link. W1 also showed No open follow-ups without hiding the reminder section. Initial 390px views were inspected; no actual unread reminder was supplied, so the unread-with-empty-work state remains pending. Actual Appwrite, zoom and screen-reader checks remain pending. No production data or deployment changed.

### Empty follow-ups with unread reminder · 14 December 2026

A loopback synthetic service supplied an empty task page and one current unread appointment reminder. The application validated the appointment and lead against the fixture. Baseline and W1 both displayed the unread count despite empty work; at 390px W1 showed the empty follow-up section followed by the reminder and its inbox link. W1 originally rendered “1 current unread reminders”; `app/admin/overview.tsx` now uses the singular and the browser verified it. A focused test covers the singular empty-work state. The synthetic service is not actual Appwrite or notification delivery. No production data or deployment changed. Browser zoom and screen-reader operation remain pending; a browser zoom shortcut attempted in the in-app browser did not change viewport or device scale, so it is not counted as zoom evidence.

### W001/W002 real local failure paths · 14 December 2026

Against a loopback synthetic service, the real publisher sign-out POST encountered a simulated remote revocation 503. @Browser showed the unconfirmed-revocation warning; a subsequent direct workspace request redirected to sign-in, demonstrating the local cookie was cleared. This does not prove remote revocation or target Appwrite behavior. An invalid synthetic credential response through the actual login action focused the error alert; Shift-Tab focused the password field. At 320 × 844 the error and controls remained visible without page-wide overflow. No real credentials, production data or deployment were used.

The in-app browser did not change `innerWidth` or `devicePixelRatio` when its zoom shortcut was attempted, so no actual zoom acceptance is inferred. Accessibility-tree semantics and keyboard interactions are recorded separately from actual screen-reader operation, which remains pending.

### W1 short-height keyboard and restricted compact comparison · 14 December 2026

At 1280 × 400, an authenticated synthetic owner tabbed through the desktop navigation in @Browser. The sidebar scrolled to the final destinations; the website link and sign-out control had visible focus and bounding rectangles within the viewport. The short-height check does not substitute for browser zoom or screen-reader operation.

At 390 × 844, the same synthetic team-restricted manager reached enquiries in baseline and current previews. The baseline used a horizontally scrolling link strip; W1 presented the collapsed workspace disclosure and the current Enquiries context. Neither accessibility tree contained Finance or editorial destinations. The mock does not establish production team membership or Appwrite behavior. No source, production data or deployment changed.

### W0 matched role/width matrix · 14 December 2026

Using actual local sign-in against the loopback synthetic service, each of owner, admin, global manager, team-restricted manager, counsellor, editor and publisher loaded both the pre-W1 and current revision at 390 × 900 and 1440 × 900. Browser DOM checks recorded expected landing headings, owner-only Finance and editorial link visibility, and document scroll width equal to viewport for all 28 combinations. The restricted manager landed on enquiries in both versions. These are rendered DOM measurements, not saved screenshots or a visual/assistive-technology audit of every combination; the 390 × 844 owner/restricted/counsellor initial screens and selected states were inspected in earlier checks. The backing service is synthetic and does not prove target Appwrite authorization. Browser zoom and actual screen-reader operation remain pending. No production data or deployment changed.

### Matched W001 error and correction · 14 December 2026

At 390 × 844, both revisions used the same loopback synthetic authentication service and rejected an invalid synthetic password with the same generic error. The baseline left focus on the page; W1 focused the error alert. Correcting the password and activating Sign in by keyboard reached the appropriate owner overview in each revision. The compact error views were inspected in @Browser; screenshots were not stored in the vault. No real credentials, production data or deployment were used. Screen-reader and actual zoom acceptance remain pending.

### Expired synthetic session · 15 December 2026

Signed in to the unmodified local application as a synthetic counsellor against the loopback service, then restarted that service to invalidate its in-memory session. Reloading the overview returned to sign-in; directly requesting an enquiries URL also returned to sign-in. This is a test-double authentication check, not target Appwrite session-expiry verification. The in-app browser's host application is unavailable to computer-use automation, and the attempted page-level zoom shortcuts did not change the measured viewport or device scale; actual zoom and screen-reader acceptance remain pending. No production service, data or deployment was changed.

### W1 service-failure boundary · 15 December 2026

After a synthetic owner signed in to the unmodified local application, the loopback service was stopped and an enquiries request returned a safe 503 without prior fixture records or a stack trace. At 390px the boundary's return action appeared as plain text because the normal workspace shell was absent. Added `.crm-error` presentation in `app/admin/admin.css` and applied it to the existing layout boundary: heading hierarchy, underlined return link, 44px target and visible keyboard focus. @Browser verified the focused link and no page-wide overflow at 390px. This does not establish behavior of a real target outage or full assistive-technology acceptance. No production data or deployment changed.
