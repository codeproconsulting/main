# Espo compatibility release candidate

This focused candidate is based on the VPS revision reported by the operator. It adds original Espo stage choices, scoped original-field display, an import-date label, and mobile stage/priority filter support. Synthetic scoped-filter and source-field tests, typecheck, full repository tests and build passed locally. Original source times are not assigned a timezone. Migration writes, VPS deployment and live validation remain separate and unperformed.

The VPS has operator-modified documentation and a detached checkout. Preserve all existing modifications and record a rollback reference before any approved rollout. The source status labels are retained exactly; their closure or automation semantics have not been inferred.
