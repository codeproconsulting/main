# Workload and enquiry review

[[../Session Wall|Session wall]] · [[../Feature Ledger|Feature ledger]]

## How to review the workflow

See [working through enquiries](../../docs/LEAD-WORKSPACE.md#workload-and-enquiry-age), [[../Web UI Redesign|W056–W059]] and [[../Design/Mobile Dashboard Execution|M024–M026]].

- Workload counts open records within the viewer’s scope. Owners are grouped in twenties. Empty and missing owners have a separate queue. A malformed assignment is counted as unavailable and cannot impersonate the unassigned queue.
- Owner detail uses newest first and edit-age review uses oldest update first. Record ID breaks ties. A record edit and a contact attempt have different meanings. Keep the server time across 30, 60 and 90 days. A comparison older than 24 hours returns to a fresh first page.
- Only completed, unambiguous stage changes give an elapsed duration. Missing, offline, conflicting or malformed events leave the start unknown. Age grouping is limited to the current page.
- The lead editor receives bounded selectors. Back reloads current permissions and highlights the record or explains its absence. The native app clears selection on leaving or changing accounts. No report rows are stored offline.

## Evidence and limits

The isolated browser fixture has 51 open records across 23 owners and an unassigned queue. After one reassignment the affected counts changed from 27 and 1 to 26 and 2. The total stayed at 51. The origin page kept keyboard focus and the empty edit-age page retained Previous. Three roles, malformed queries and the 360-pixel view were checked.

The designated Android emulator used fictional data and real Staff navigation. Back restored the opened enquiry and owner on page two, a 90-day cutoff with 26 matches and a verified 115-day change among unknown starts. Local tests also exercised a missing result, a change to a revoked account and a returned page whose cutoff expired. See [[../Changes/2026-12-29|dated verification]] and [deployment checks](../../deploy/CRM-DEPLOYMENT.md#workload-and-enquiry-age).

Target query ordering, private routes and signed-device acceptance remain separate. No data migration, release, install or update was triggered.
