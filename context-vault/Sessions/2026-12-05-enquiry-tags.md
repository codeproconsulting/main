# CRM-TAGS-01 — enquiry tags

Build scoped, versioned enquiry tags and safe management bulk tagging across web and native. Keep production and device acceptance separate.

Current checkpoint: an initial shared tag service and collection definition exist as uncommitted work. They are not integrated or tested. Next, finish and review the service, connect web and native controls and the manager bulk workflow, then verify permissions, concurrency and uncertain writes. Production and device acceptance remain separate.

Individual web/native tagging, a shared mobile API and web manager bulk selection are now in source. Three focused synthetic service tests cover scope, versions, bulk conflicts, archive read-only behavior, revocation and uncertain writes. Native bulk UI and connected API/UI acceptance remain to be built. Feature flags default off; target storage and release remain unverified.

Native manager bulk selection, preview, per-item results and stop-on-uncertainty are implemented. Per-item session refresh now protects both bulk clients. Connected tests found and fixed a prior mobile PATCH routing error. Synthetic service/API/web render/native interaction checks pass; target/browser/device acceptance and tag filtering remain open. Continue with the next approved independent workflow after recording the verified checkpoint.
