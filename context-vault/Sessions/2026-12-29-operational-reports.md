# Operational reports

[[../Session Wall|Session wall]] · [[../Feature Ledger|Feature ledger]] · [[../Web UI Redesign|Web brief]] · [[../Design/Mobile Dashboard Execution|Staff brief]]

## What the reports count

Use W052 and W055 on web or M021–M023 under More → Reports in Staff. Choose 3, 6, 12 or 24 UTC creation months, including the current partial month. Current source and current Lost stage can change. This comparison cannot tell when a loss happened or recreate the original intake source.

1. **Connection evidence.** A successful contact needs both fields of the existing projection. No evidence is unknown. Incomplete or malformed evidence needs review. A dated event with missing, reversed or future timing contributes no duration. The average includes nights and weekends. Valid zero, under one minute and no valid times are separate results.
2. **Intake.** Each UTC month has up to 20 source labels plus the remainder. A zero month is explicit. A missing month, duplicate source or inconsistent remainder prevents Staff sharing. The older, future, invalid and included counts reconcile to the scan.
3. **Loss reasons.** Select only currently Lost enquiries in the window, recheck eligibility before and after reading each structured reason and exclude changes from the breakdown. No reason, no qualification row and an invalid category are distinct. The controlled categories omit notes. The all-dates choice includes untrustworthy creation dates and says so.

## Boundaries

The scan stops at 10,000 scoped enquiries. Loss classification checks at most 500 matching records, after filtering. A scan limit, classification cap or eligibility change makes the result partial and blocks its aggregate export. Team access requires a current active team. The native workspace-only intake and connection endpoints stay closed to restricted managers.

New links send a digest of the displayed aggregate, scope, actor and period. The server computes a fresh comparison, checks access before and after auditing and returns 409 if the requested result changed. This comparison detects differences in displayed counts and grouped labels. It is neither a database snapshot nor an authorization credential. The separate detailed record download keeps its own review and access rules.

## Verification

- In the isolated three-month preview, 30 of 34 records qualified. Two were older, one invalid and one future. The 12 recorded connections had 11 usable durations averaging one hour. The loss report had 10 results with seven recorded reasons. The team had seven eligible enquiries and six losses.
- The web check covers three roles, keyboard access, phone width, zero months, remaining sources, both private downloads and rejection of a changed period or prior scope. The native tests cover stale requests, account changes, malformed totals, restricted sharing, incompatible servers and share cancellation.
- Run `npm run preview:leads` after the CRM build. The fictional Android preview uses `node scripts/open-paired-preview.mjs --no-open --report-pages`. The prior consultation checkpoint passed [GitHub verification and Ubuntu rehearsal](https://github.com/codeproconsulting/main/actions/runs/52419923310) with production skipped.
- See [[../Changes/2026-12-29|dated evidence]] for acceptance and [deployment notes](../../deploy/CRM-DEPLOYMENT.md#matching-operational-report-periods) for target checks. No live applicant data, sending, deployment or Staff release is part of this session.
