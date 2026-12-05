# CRM-CUSTOM-01 — configurable lead fields

Build typed management-defined fields and scoped lead values on web and native. Preserve existing intake data. Keep deployment and device acceptance separate.

Staged: management create/archive and scoped web/native value entry, role visibility, version checks and audit. Focused tests and general checks pass. Next: definition editing and required-stage enforcement. Deployment and device acceptance remain separate.

Definition editing and ordinary stage-transition enforcement are staged and checked; initial intake and duplicate archive/restore need explicit handling.

New intake is not blocked; current-stage requirements are shown and enforced before exit. Duplicate archive checks requirements; restore intentionally remains available as recovery. Synthetic checks pass; target/browser/device acceptance is deferred.
