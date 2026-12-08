# Offline lead edits

Implement queued stage and priority updates using the existing lead mutation policy and secure account-bound native queue. Preserve closure requirements, custom fields, next-action rules and current access. No implementation or deployment yet. [[../Feature Ledger]]

The shared lead mutation now supports deterministic offline audit and lead markers, current actor/owner/version checks, and retained-lock uncertainty while reusing online closure, custom-field and next-action rules. Native source stages cached forms, encrypted account-bound queue, review and explicit foreground sync. Synthetic service/API, storage, sync and component checks pass. Target lock/schema, actual Router/device and release acceptance remain pending.

Local checkpoint: CRM session verifier passed typecheck, test and build; native typecheck, lint and 238 tests passed. Native commit `0bb507c` is local on `mobile-staff`. Synthetic tests are not target Appwrite or real Router/device acceptance. Keep the feature disabled until additive schema, uncertain-write recovery and coordinated server/native release are verified. [[../06 Deployment]]
