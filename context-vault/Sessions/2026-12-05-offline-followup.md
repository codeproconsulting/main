# MOB-OFFLINE-01 — offline follow-up updates

Implement durable offline follow-up status updates using existing encrypted queue, account/expiry protections and current scoped server operations. Preserve drafts and uncertain outcomes; never silently overwrite a changed record. Target, deployment and physical-device acceptance remain separate.

The server and native source now include account-bound saved forms, encrypted queued complete/cancel updates, explicit review/sync and an idempotent task marker. Recurring and delegated work remain online-only. Synthetic storage, service, component and connected queue/sync checks passed, including confirmation before discarding an uncertain update; CRM typecheck, tests and build passed, as did native typecheck, lint and 125 tests. Actual Router lifecycle, target schema and physical-device acceptance remain pending. During integration, fixed previously missing mobile workspace capabilities for team filtering and bulk follow-ups. Native source is locally checkpointed as `b97badc`; the native repository has no configured remote. CRM source remains a staged checkpoint pending its commit. No target provisioning, deployment or update publication was performed.

Native `71f6fd6` adds a synthetic app-background test: the pending update is hidden, a prior discard confirmation is invalidated, and the update reappears on return. Full Router lifecycle remains a separate check.

Native `dbd141c` fixes an unsaved-draft loss on Android back by registering the saved follow-up form with the shared back guard and using one confirmation. Synthetic component plus actual guard regression, typecheck, lint and 127 native tests passed. Full Router lifecycle and physical device remain pending. The saved-note form uses a similar back registration pattern and requires separate investigation.

The related saved enquiry note had the same unguarded Android Back path; native `cfc3492` fixes it and adds an actual guard/component synthetic regression. Native typecheck, lint and 128 tests, and CRM typecheck/tests/build pass. Full Router and device acceptance remain separate.

Native `aa287ac` connects the saved follow-up form, real navigation guard and WorkspaceRoute in synthetic route-removal tests. Keep editing preserves the draft; discard repeats route removal; removing a form invalidates a prior confirmation. Expo removal hook is simulated; actual Router/device acceptance remains pending. Native 130 tests and CRM verifier passed.
