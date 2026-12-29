# Consultation credit and return

Follow [[../Session Wall]] for the active work. The scope is W052–W054 in [[../Web UI Redesign]] and M019–M020 in [[../Design/Mobile Dashboard Execution]]. Keep recorded credit separate from current assignment. Use fictional sessions for comparisons and leave target acceptance separate.

## Implemented

The web tracking and personal reports share the results view. Views preserve the applied period, group, cursor or page and last selected session. A validated return can travel through consultation history and the full enquiry. Arbitrary destinations, duplicate parameters and export actions cannot be replayed. The date and counsellor come from the selected session even if an enquiry has moved.

The mobile report loads current results per account. It carries the filters into groups and restores an open summary after returning from an enquiry. The only selected-session addition to the API is an optional, scoped read. Existing clients use history as before. A selected record missing from an older server remains unavailable unless the exact ID is present on the loaded history page.

Both dedicated web resource routes use audited CSV services. The personal service checks current ownership and requires a separate export control. Partial results cannot be presented as complete. Staff sharing requires confirmation and is invalidated if the user changes accounts, closes a comparison or loses access.

## Evidence

- The initial browser rehearsal found an HTTP 500 from a CSV returned through a page route. The resource routes resolved this. A test router mismatch and two Staff test expectations for the old controls were corrected. The scroll ref type and first-load effect were fixed before the complete suite.
- 1,265 web tests, typecheck, build, the paired rehearsal, shared preview and 476 layout views passed. The layout check inspected 8,456 controls. The new three-role consultation check also exercised 320, 390, 768 and 1,120 pixel widths.
- Fictional samples reconciled to 37 workspace sessions, 36 in team scope and 34 currently owned personal sessions. The eight-session example showed Germany 5 and Italy 3 for one counsellor. A second adviser contributed another 2 Germany sessions. The first counsellor’s personal report included 4 Germany sessions after reassignment. Page two had 9 visible personal sessions and a full 34-session CSV.
- Staff `cbcc60f5` passed typecheck, lint, 741 tests, Android preview compatibility and both platform bundle exports. The API 36 rehearsal opened an off-page session, exercised the calendar and discard guard, returned to the highlighted session and restored the page-two personal breakdown. The export prompt was cancelled. All test records were disposable.
- Consult [the release notes](../../deploy/CRM-DEPLOYMENT.md#consultation-review-on-web-and-staff--29-december) for the next target checks. No live traffic, workers, data, schema or mobile distribution changed. The Git checkpoint does not authorize a release.
