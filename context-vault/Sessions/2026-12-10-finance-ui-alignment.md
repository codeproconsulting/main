# Finance and shared UI alignment

Status: source implemented and synthetically checked; physical-device, authenticated browser and release acceptance pending. Native commit `7913780` is local only.

Direction: ProConsulting staff need legible, calm financial and enquiry workflows. Existing logo, pink, blue and navy are preserved. Shared web page-heading actions, navigation density, field and table text are aligned; Finance fieldsets and month controls use consistent grids and spending amounts align to the right. On mobile, shared workspace spacing is more consistent, Finance places optional offline summaries behind a labeled disclosure, spending and budget amounts align in a summary card, expense details and actions are grouped, and the offline enquiry component has a compact accessible layout. Workflows and existing permission checks remain in place.

A synthetic Android Expo Finance preview was inspected before and after. A small Android capture was obscured by the development menu and does not establish narrow-device acceptance. A synthetic server-rendered web Finance preview was inspected at desktop and 390px. These previews are not authenticated production behavior. CRM session verifier passed typecheck/tests/build; native typecheck, lint and 356 tests passed. No new provider, deployment or OTA was activated.

Continue alignment across remaining CRM screens. Team case-review reminder source was separately stashed mid-implementation when the user prioritized UI; restore and complete it with scope and access tests rather than treating it as accepted. Espo recovery still requires Hermes writer-drain verification.
