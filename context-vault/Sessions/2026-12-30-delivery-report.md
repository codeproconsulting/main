# Delivery review for the CRM and Staff

[[2026-12-30-ceo-dashboard|Previous checkpoint]] · [[../Session Wall]] · [[../Web UI Redesign|W075]] · [[../Design/Mobile Dashboard Execution|Staff]]

## Outcome

As a verified owner or administrator, open Workspace setup → Email delivery or Staff → More → Management and setup → Email delivery. Filter the entire outbox by state. Needs attention includes failed and uncertain attempts. Queued shows the next scheduled time, when known. Select an accepted record to see its provider reference and occurrence-ordered history. The separate Events view filters by outcome. It shows the newest received records first.

Only a signed delivery event confirms receipt by the destination mail server. It does not confirm a read. An earlier delivery remains visible after a complaint. A bounce or complaint blocks future email to that address. Suppression before an attempted send is an independent queue state. This report has no send, retry, payload, contact or approval action.

## Checks and boundaries

- The web and native handlers project non-content fields and recheck active identity and role. A missing count shows a dash. Invalid or incomplete report pages fail closed. Duplicate provider references across pages, unknown ownership and partial or excessive event lookups withhold the timeline.
- The Android administrator opened the report, expanded a 100-character reference, reviewed the complaint and earlier delivery, filtered uncertain and failed sends, opened the bounce and returned to More. The browser verified seven widths, case handling on the second page, URL-preserved filters, administrator access and counsellor denial.
- The paired workflow confirms the native client against the same sample CRM service, checks role denial and refuses a write. No recipient or message was used. The local gallery now contains 129 views and 178 images. Preview captures and artifacts remain outside source control.
- See [[../Changes/2026-12-30]] and [Staff release guidance](../../deploy/STAFF-ANDROID.md#read-only-email-delivery-review). Existing service configuration, website, data, mail delivery, CRM traffic, signed device builds and Expo channels have not changed.
