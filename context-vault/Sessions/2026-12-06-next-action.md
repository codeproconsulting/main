# CRM-NEXT-ACTION-01 — next action for active enquiries

The approved CRM plan section 7 calls for a next action on active leads, with an explicit exception reason where appropriate. Implement a connected web/native workflow without silently treating a stale date or inaccessible task as a valid next action.

## Starting point

Not implemented as a complete invariant. Inspect existing `nextFollowUp` fields, open task and appointment state, lead creation/intake, stage changes, assignment, closure/reopen, duplicate handling, workers, role scopes and native editing. Preserve public intake and legacy records; do not make previously stored enquiries inaccessible or create automatic customer communications.

## Source acceptance

- Staff can view the current actionable follow-up or appointment, and managers can record a reasoned exception where an active enquiry legitimately has no next action.
- Relevant active-stage transitions and edits enforce the current configured policy under shared scope/version locks, including last-action completion, cancellation, reassignment, closure and reopening; concurrent changes and stale versions cannot silently bypass it.
- Web/native workflows surface actionable errors and preserve drafts; the policy is default-off until legacy-data review and target acceptance. Public submissions and newly unassigned leads must remain safely capturable, with explicit exceptions or actionable queues rather than dropped data.

Target schema/index, existing-record remediation, worker interactions, production deployment and real device/browser acceptance remain separately deferred.

## Staged classifier and service

The source now classifies an active enquiry using valid open linked follow-ups, current bookings, future legacy follow-up dates or an unexpired reasoned exception. Closed and unassigned enquiries remain distinct; malformed linked records require review. A default-off scoped service reads at most 1,000 records per linked collection and fails closed when the scan limit is reached. Global managers can create, update or revoke a versioned exception under lead and staff locks with audit intent and retained locks on uncertain writes. The Appwrite collection definition is source-only.

Focused synthetic tests cover classification, current access, manager authorization, exception creation/revocation and stale versions. This is not the requested completed workflow: web/native clients, last-action and lead-mutation enforcement, worker/offline coverage and target acceptance are still missing. The new service is not wired into existing routes or activated.

Current-source `npm run session:verify` passed typecheck, repository tests and build after correcting the initial TypeScript import failure. These checks do not establish client, enforcement or target acceptance.
