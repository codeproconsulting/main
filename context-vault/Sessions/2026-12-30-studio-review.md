# Publishing desk and Studio

[[2026-12-30-delivery-report|Previous checkpoint]] · [[../Session Wall]] · [[../Web UI Redesign|Web]] · [[../Design/Mobile Dashboard Execution|Staff]]

Editors and publishers now start at Publishing desk. The five article counts use server totals. They link to filtered queues when enabled. The desk shows up to three drafts, review requests and upcoming posts per queue. An unreadable count is identified. An older server leaves Staff library access intact. Other roles retain their own dashboards.

The CRM preserves library filters, page and selection context through editorial actions. The reader preview is isolated. Compare versioned content and enabled metadata before a restore. The current publication state, URL and time survive. A protected article needs a publisher. Missing or mismatched versions, stale access and damaged fields stop unsafe changes. A lost write acknowledgement retains the recovery locks. Public image selection requires a working preview. A broken public image can still be made private. Media lists and public choices page in groups of 25. Archive results describe each selected version separately.

The local API 36 emulator opened Today, a filtered review and a direct article. It compared a sample earlier version to the current draft and restored it as version 3. The missing-image exercise exposed an ambiguous error and an inappropriate publication action. Both were fixed. Archiving one draft updated both counts and preserved the total. Isolated web checks verified phone and desktop layouts, return links, draft preview, revision actions, keyboard focus after upload, image selection on a later page, stale batch selection and role limits. Lint initially found duplicate type imports. The consolidated import passed.

See [[../Changes/2026-12-30]] for suite evidence, [the pilot checklist](../../deploy/STUDIO-REVIEW.md) and Staff source `fd5ce26`. Deployed state, Appwrite indexes and installer acceptance remain open. Neither public Ghost delivery nor a publishing schedule was changed.
