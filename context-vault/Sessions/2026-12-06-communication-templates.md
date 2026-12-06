# COMMS-TEMPLATE-01 — reusable manual communication templates

Approved source scope comes from section 9 of `docs/CRM-CMS-APPWRITE-IMPLEMENTATION-PLAN.md`: reusable templates and user-initiated communication, clearly distinguished from proof of delivery. The user wants connected web and native workflows, with current lead/staff scope and existing ProConsulting branding.

## Starting point

Not implemented. Inspect existing contact-attempt recording, communication preferences, web lead workspace, native contact actions, mobile API, and private schema/setup patterns before design. Keep provider delivery and production activation separate. Do not expose private contact data in URLs or logs beyond what the user explicitly hands to the selected external application; do not infer consent from a handoff.

## Next actions

Design and implement manager-maintained, bounded reusable templates with current-role rechecks, scoped staff discovery and explicit lead-context use on web and native. Handle stale edits, access revocation, contact restrictions and uncertain writes. Provide focused synthetic authorization, rendering, retry and client checks; update schema/deployment and session evidence. No provider credentials or actual sends.
