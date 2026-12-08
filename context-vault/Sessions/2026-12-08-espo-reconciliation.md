# Espo reconciliation detail

The read-only reconciliation command can create a private non-overwriting report outside the repository. It records source ordinals, generated target IDs, match states and changed-field names, without source values. An optional bounded target scan classifies self-consistent extra source claims and invalid claims as review hints. Synthetic privacy, read-failure and importer regression checks pass.

Neither view is a transactional snapshot. Actual import, target pagination/permission acceptance, fresh source comparison and production release remain pending. No live target was accessed in this session. [[../Feature Ledger]]

Twenty focused Espo reconciliation/import and HTTP fixture tests passed, followed by CRM typecheck, test suite and build. Target comparison and migration remain pending.
