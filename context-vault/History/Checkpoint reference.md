---
tags: [history, evidence]
status: historical-evidence
---
# Checkpoint reference

[[../Session Wall]] is current. Search this [earlier evidence file](Checkpoint%20evidence%202026-12-15.json) by feature ID or key when a historical fact is relevant. It stores the prior risk entries, external observations and eight mobile acceptance records. They span different dates, builds and environments. They give no instruction to start work, access customer records or change production.

| What you need | Where to look |
|---|---|
| Observed behaviour and failures | [[Feature evidence through 2026-12-15]] and its linked sessions |
| Native checks by revision | [[../Sessions/2026-12-15-mobile-baseline]] and `mobileAcceptanceHistory` |
| Risk or external observation from a previous checkpoint | `priorRisks` and `priorExternalObservations` in the evidence file. Check later entries, source and real environment before relying on them. |
| Current native draft, paused web scope, PKR, payment evidence or document mail | The named suspended records in `../session-state.json`. Only its top-level actions are active. |
| Current design decisions | [[../Design/Mobile Dashboard Execution]] |
