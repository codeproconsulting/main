# CRM-NEXT-ACTION-01 — next action for active enquiries

The approved CRM plan section 7 calls for a next action on active leads, with an explicit exception reason where appropriate. Implement a connected web/native workflow without silently treating a stale date or inaccessible task as a valid next action.

## Starting point

Not implemented as a complete invariant. Inspect existing `nextFollowUp` fields, open task and appointment state, lead creation/intake, stage changes, assignment, closure/reopen, duplicate handling, workers, role scopes and native editing. Preserve public intake and legacy records; do not make previously stored enquiries inaccessible or create automatic customer communications.

## Source acceptance

- Staff can view the current actionable follow-up or appointment, and managers can record a reasoned exception where an active enquiry legitimately has no next action.
- Relevant active-stage transitions and edits enforce the current configured policy under shared scope/version locks, including last-action completion, cancellation, reassignment, closure and reopening; concurrent changes and stale versions cannot silently bypass it.
- Web/native workflows surface actionable errors and preserve drafts; the policy is default-off until legacy-data review and target acceptance. Public submissions and newly unassigned leads must remain safely capturable, with explicit exceptions or actionable queues rather than dropped data.

Target schema/index, existing-record remediation, worker interactions, production deployment and real device/browser acceptance remain separately deferred.
