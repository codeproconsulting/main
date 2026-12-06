# COMMS-TEMPLATE-01 — reusable manual communication templates

Approved source scope comes from section 9 of `docs/CRM-CMS-APPWRITE-IMPLEMENTATION-PLAN.md`: reusable templates and user-initiated communication, clearly distinguished from proof of delivery. The user wants connected web and native workflows, with current lead/staff scope and existing ProConsulting branding.

## Starting point

Not implemented. Inspect existing contact-attempt recording, communication preferences, web lead workspace, native contact actions, mobile API, and private schema/setup patterns before design. Keep provider delivery and production activation separate. Do not expose private contact data in URLs or logs beyond what the user explicitly hands to the selected external application; do not infer consent from a handoff.

## Next actions

Design and implement manager-maintained, bounded reusable templates with current-role rechecks, scoped staff discovery and explicit lead-context use on web and native. Handle stale edits, access revocation, contact restrictions and uncertain writes. Provide focused synthetic authorization, rendering, retry and client checks; update schema/deployment and session evidence. No provider credentials or actual sends.

## Storage and service checkpoint

`app/admin/message-templates.server.ts` stages default-off manager-maintained versioned templates and active-only staff discovery. Writes recheck current staff under locks, record an audit and retain locks when a write or final audit is unconfirmed. The private `message_templates` collection and active index are defined in source only. A focused synthetic service test covers roles, inactive filtering, version conflicts and revocation. No web routes, mobile API, client, lead-context restriction checks or delivery are implemented yet. Next connect these pieces before considering acceptance.

The first full CRM test run failed one existing duplicate-dependency fixture because the new independent collection was included in its generic dependency loop. The fixture was corrected to exclude the template directory; a full verifier rerun is required to confirm the fix.

The full verifier rerun passed typecheck, tests and build after the fixture correction. No production or target acceptance.

## Connected discovery checkpoint

Web management supports versioned create, edit and activation; scoped lead views and the mobile API expose active templates only after current enquiry access and communication restrictions are checked. Web and native show selectable text for manual copying, with no delivery claim. Native `541136a` is local only. CRM verifier passes; native typecheck/lint and 154 prior tests plus a focused new component test pass. Direct app handoff, dedicated web/mobile API acceptance, ambiguous management write tests, target schema, physical-device and deployment remain open. Mobile discovery additionally requires `CRM_MOBILE_MESSAGE_TEMPLATES_ENABLED` and the existing communication-preferences gate.

## Manual app handoff

Web preparation and mobile handoff now request a fresh server check of the selected template, enquiry and preference versions while holding the lead, template and staff locks. Restricted or archived enquiries fail closed. The server builds encoded email, WhatsApp or SMS destinations; phone channels require an explicit international number. Web requires a separate click after preparation; native opens only after the user taps and the scoped check returns, and discards results on background transition. Neither path sends or records delivery. Synthetic service tests cover encoding, version conflicts, restrictions and invalid local-only numbers; a native component test covers explicit opening and background clearing. Real browser/device, target and external-app acceptance remain pending.

CRM verifier passed typecheck, tests and build; native typecheck, lint and 155 tests passed. Native commit `aa13b88` is local only. Dedicated API, browser/device, external app and target acceptance remain open.

## Route and recovery checks

Synthetic authenticated mobile and web route checks cover no-store responses, destination encoding, foreign enquiries, stale template versions, restrictions and origin rejection. A synthetic mid-lookup reassignment is denied; an unconfirmed template update retains both staff and directory locks. The first mobile fixture run failed due to a duplicate test variable name; it was renamed and the focused rerun passed. No real message, browser/device, Appwrite target or external app was exercised.
