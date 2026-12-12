# Native communication template settings

## Scope

Extend the approved reusable manual communication templates workflow to native manager administration. Templates do not send messages or establish consent.

## Source staged

The default-off CRM_MOBILE_MESSAGE_TEMPLATE_SETTINGS_ENABLED gate exposes a manager-only mobile API for listing, creating and editing templates using the existing shared service, current-role checks, version validation and audit. Native managers can load, create, edit, activate or deactivate templates with a required reason. Unconfirmed writes freeze the editor and direct the user to reconciliation. Existing web management and lead-specific manual handoff remain unchanged.

## Evidence and remaining work

Native commit `4bce8c5` is local only. Mobile typecheck, lint and 431 tests pass; the CRM verifier passes typecheck, tests and build. Synthetic mobile HTTP tests cover the gate, counselor denial, manager access, no-store response, malformed input, version conflict and audited edit. Native component tests cover template creation input and unconfirmed-write freeze. Real Router/background/role changes, actual Appwrite collection and audit, browser/device and release acceptance remain pending. No message, provider call, schema provisioning or deployment occurred.
