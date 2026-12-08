# Espo source consistency before import

The staged apply command now requires a separate current export and compares complete records and source identities with the reviewed input before opening a journal or connecting to the target. Changed, added, removed, incompatible, missing and same-file inputs fail without target writes; a copied stale export can still pass and a fresh export must be obtained independently. [[../Feature Ledger]]

Synthetic CLI, comparison, local HTTP import, lost-acknowledgement and journal checks pass. No actual source export, target access, deployment or lead write occurred in this session. The live migration still requires fresh-source review, current target verification, compatible deployed status support, intake coordination and recovery acceptance. [[../06 Deployment]]

Local checkpoint: CRM typecheck, tests and build passed after adding the source guard; 23 focused source comparison, import, HTTP and recovery tests passed. The user confirmed the Espo CRM is open in Chrome and authorized export/import, but the browser inventory reports local browser use disabled in Work settings. A fresh export, live target verification, coordinated release and actual lead import remain pending. [[../06 Deployment]]
