# Native mobile blog studio

CMS-MOB-01 starts native content-role access, article library and preview, followed by safe authoring and publication workflows. CMS-04 remains staged pending route, rights and cutover decisions.

CMS-MOB-01 first implementation: content-only staff receive an empty CRM workspace and native editorial navigation. Authorized staff can browse paginated article metadata and a metadata-only overview; server reads recheck staff role and omit body/private metadata. Synthetic service/API/transport tests and native typecheck/lint/60 tests pass. Initial native typecheck caught an unclosed JSX expression; fixed before passing. Mobile 353909f local only. Full body, authoring, publication, device and release remain pending; Ghost remains active.

CRM session verifier passed typecheck, tests and build for the metadata library checkpoint.

CMS-MOB-01 continuation: implemented optional authorized article body reads as bounded sanitized native blocks and a native reader with headings, inline formatting, HTTPS links, opt-in images, truncation warning and metadata/body version mismatch detection. Declared the already installed htmlparser2 version directly. Synthetic parser/access/transport/static-render tests and native typecheck/lint/61 tests pass. An initial test expected an unmerged text run and was corrected. Native 5a60877 local only; layout is simplified, embeds/offline reading and native authoring remain open; target/device/release pending.

CRM session verifier passed typecheck, tests and build for native article reading.

Maintenance checkpoint: uncommitted source adds a mobile metadata update service and API branch. It has not been verified; complete native editor, failure recovery and feature-specific tests before acceptance. No deployment recorded.

Later inspection found an uncommitted native metadata editor and integration as well. It guards dirty drafts, checks current article access and version, and avoids retries after uncertain saves. Verify the actual end-to-end behavior and recovery, complete feature-specific checks and update the structured session state before acceptance. Full article-body authoring, publication, device acceptance and release remain pending.

Metadata editing continuation: added a default-off server capability and native capability check. The focused server suite passed 16 tests, including concurrent and uncertain-write cases. Mobile transport, typecheck/lint and 61 tests passed. Editor lifecycle and full authoring/publication remain pending; target, device and release are deferred.

Staged native publication: added a default-off server capability, publisher-only versioned status and scheduling changes with snapshots/audit and retained locks on uncertain writes, plus native guarded controls and confirmation. Focused server/API tests passed 18 checks. Lifecycle and device acceptance, target scheduling and full authoring remain pending; Ghost remains active.

Staged append-only native content authoring with an independent default-off capability, escaped headings/paragraphs, original rich-body preservation, current access/version checks and uncertain-write lock retention. An initial focused test caught the API handler in the loader; moved it to the action and the 20-test server/API suite passed. Creation, full rich editing and lifecycle/target/device acceptance remain pending.

Staged native draft creation: server-issued submission identity, fixed section/slug uniqueness checks, escaped plain text, current staff access and audit/lock recovery; added native guarded draft form. The focused server/API suite passed 22 tests. Unique-index target verification and native lifecycle/device acceptance remain pending.

Staged revision history and restore: bounded projected listing, sanitized content preview, current role/version validation, content restore preserving current URL and publication state, audit/snapshot and retained locks on ambiguous writes. Focused synthetic server/API tests passed. Target index support and mobile lifecycle/device acceptance remain pending.

Staged native cover selection from public media: projected paginated list and opt-in previews, current image visibility and staff access rechecks, versioned article update, snapshots/audit and retained article/media/staff locks on uncertainty. Focused server/API suite passed 26 tests. Native upload, lifecycle and target/device acceptance remain pending.

Staged native private image upload using server-issued identity, signature and size validation, audit and media/staff locks, isolated temporary copies and explicit uncertainty recovery. Focused server/API suite passed 12 tests and native file transport suite passed 5. Initial mobile typecheck found a missing ref initializer; corrected it and typecheck/lint passed. Native visibility and lifecycle/target/device acceptance remain pending.

Staged native media library: limited projection, authorized private preview with isolated cache, and publisher-only visibility change with current access/state checks, audit and uncertain-write locks. Synthetic server/API suite passed 15 tests; native preview suite passed 5. Preview cleanup on an access recheck failure was corrected during source review. Device lifecycle and target acceptance remain pending.

Staged native HTML source editing with formatting wrappers, sanitized preview, explicit acceptance when sanitization changes markup, and versioned body-only writes. Unchanged sanitized source leaves the original stored body untouched; writes snapshot/audit and retain locks on uncertainty. Focused server/API suite passed 28 tests. An initial mobile lint warning about effect dependencies was corrected. Visual block editing, device/lifecycle and target acceptance remain pending.

Staged visual text blocks: server identifies canonical plain paragraphs/headings/quotes and preserves all other source fragments byte for byte, with version/access checks, snapshot/audit and uncertain-write locks. Native screen edits permitted blocks and labels protected content. Focused server/API suite passed 30 tests. Complex block editing and lifecycle/target/device acceptance remain pending.

Extended staged visual editor to edit individual text segments inside canonical bold, italic and link markup while retaining original tag bytes and link targets. Synthetic mixed-markup and invalid-run tests passed. Initial CRM typecheck exposed parser narrowing errors; corrected and reran successfully. Formatting controls and lifecycle/target/device acceptance remain pending.

Extended visual blocks with selected bold, italic and HTTPS-link formatting. Server validates non-overlap, Unicode boundaries, safe URLs and nested-link restrictions, while retaining unrelated source bytes. Focused server/API suite passed 34 tests. Existing format removal, link-target editing, native selection/lifecycle and target/device acceptance remain pending.

Extended visual editing with server-derived single-text wrapper removal and safe HTTPS link-target changes. Focused server/API suite passed 36 tests, including ambiguous wrappers and unsafe links. An initial transport-test edit used the wrong checkout path; corrected it and mobile tests passed. Complex blocks and lifecycle/target/device acceptance remain pending.

Staged native visual structure operations for inserting plain paragraphs/headings/quotes, deleting editable blocks and swapping nearest editable blocks while protected fragments remain in place. Synthetic tests cover protection, stale versions and uncertain-write lock retention. Complex blocks and lifecycle/target/device acceptance remain pending.

Staged visual insertion of public media with opt-in native previews, escaped figure metadata and article/media/staff locking. Focused server/API suite passed 41 tests; image block edits/removal and target/device acceptance remain pending.

Extended staged visual images with recognition of exact simple first-party figures, description editing, public-image replacement, deletion and swapping. Noncanonical/external figures remain protected; replacements recheck current media visibility under locks. Focused server/API suite passed 43 tests. Other complex blocks and lifecycle/target/device acceptance remain pending.

Staged visual creation and editing of bounded plain numbered/bulleted lists; nested, formatted and noncanonical lists remain protected. Focused server/API suite passed 45 tests. Complex list formatting and lifecycle/target/device acceptance remain pending.

Staged visual plain-table creation and editing with bounded rectangular cells, protected complex tables, source preservation and existing version/audit/lock recovery. The mobile table draft is parent-owned across foreground revalidation. Focused server/API suite passed 47 tests. An initial command targeted the wrong checkout for the API limit edit; corrected it. Target/device acceptance remains pending.

Extended visual editing to supported inline runs inside canonical formatted lists while preserving item structure and unrelated markup. Synthetic server/API suite passed 49 tests, including nested-list protection and invalid runs. Nested authoring and lifecycle/target/device acceptance remain pending.

Staged visual text editing inside supported nested lists with item paths, five-level/100-item limits and byte-preserved surrounding markup. Focused server/API suite passed 51 tests, including depth protection and uncertain saves. Nested structural authoring and lifecycle/target/device acceptance remain pending.

Staged visual insertion of sibling/child items into supported nested lists, preserving source bytes and enforcing path/depth/item limits. Synthetic server/API checks and mobile typecheck/lint/tests passed. Nested deletion/reordering and lifecycle/target/device acceptance remain pending.

Staged native nested-list item deletion and sibling swapping with explicit descendant warning, last-item protection, exact source preservation and version/audit/uncertain-lock recovery. Focused server/API suite passed 56 tests. Device/lifecycle and target acceptance remain pending.

Staged visual editing of supported formatted table-cell text runs with cell positions and preservation of existing markup; unsupported or merged tables stay protected. Focused server/API suite passed 58 tests. Device/lifecycle and target acceptance remain pending.

Native visual editor now records collapsed selections rather than retaining a stale range and displays the selection length. Mobile typecheck, lint and 63 existing tests passed; no interactive selection/toolbar or device check was performed. Mobile commit `afb0ddd` is local only. Platform blur behavior remains an acceptance risk.

Native visual editor now invalidates outstanding text-save and block-change confirmations when availability changes. Four synthetic interactive component checks cover selection, save and reconnect; 67 mobile tests plus typecheck/lint passed. Initial lint caught a render-time ref update; corrected and reran. CRM session verifier passed typecheck/tests/build. Mobile commit `c8682b7` remains local. React test renderer is deprecated; real native dialog, focus and device behavior remain unverified.

Native article append, HTML editing, publication, cover selection, revision restore and image visibility now require a new confirmation after availability changes. Six synthetic reconnect component scenarios passed; initial harness errors in the preview stub and revision button lookup were corrected. Mobile typecheck/lint and 73 tests passed; CRM session verifier passed typecheck/tests/build. Mobile commit `6b0eeb3` is local only. Device and release acceptance remain pending.

Staged default-off native article status and section filters with capability detection, paginated queries and unavailable-filter recovery. Synthetic API, role, invalid-filter and native pagination checks passed. Mobile typecheck/lint and 74 tests, CRM typecheck/tests/build passed. Mobile commit `b5970bb` is local. Target query/index and device acceptance remain pending; title search is not implemented.

CMS-MOB-01 staged default-off native full-text title search with a source-only Appwrite index and optional status/section filters. Synthetic API validation, role, transport and native interaction checks passed; mobile typecheck/lint and 74 tests passed; CRM session verifier passed typecheck/tests/build. Mobile commit `4bf8907` is local. Index provisioning, target semantics and device acceptance remain pending.

CMS-MOB-01 staged formatted-table row movement and deletion with source preservation, last-row protection and labeled native controls. Focused CMS suite passed 59 tests; mobile typecheck/lint and 75 tests passed; CRM session verifier passed typecheck/tests/build. Mobile commit `940d4e9` is local. Formatted row insertion, target and device acceptance remain pending.

CMS-MOB-01 staged insertion of nonempty plain-text rows into supported formatted tables without rewriting existing content. Synthetic preservation, escaping, bounds, protection and native confirmation checks passed. Focused CMS suite passed 61 tests; mobile typecheck/lint and 76 tests passed; CRM session verifier passed typecheck/tests/build. Mobile commit `f6eb5c6` is local; target and device acceptance remain pending.

CMS-MOB-01 now projects canonical empty formatted-table cells as editable runs and permits blank inserted cells, superseding the nonempty restriction. Focused CMS suite passed 62 tests; mobile typecheck/lint and 76 tests passed; CRM session verifier passed typecheck/tests/build. Mobile commit `39d24e9` is local. Empty inline wrappers, target and device acceptance remain pending.

CMS-MOB-01 now projects supported empty inline wrappers as editable runs in text, list and table blocks. Synthetic tests cover clearing/restoring text, wrapper removal and safe link updates; 64 focused CMS tests and CRM typecheck/tests/build passed. No mobile source changed. Target and device acceptance remain pending.

CMS-MOB-01 staged exact-author filtering with combined title/status/section criteria and a source-only author index. Synthetic API, validation, transport and native interaction checks passed; mobile typecheck/lint and 76 tests passed; CRM session verifier passed typecheck/tests/build. Mobile commit `2190264` is local. Target matching/index/query and device acceptance remain pending.

CMS-MOB-01 staged web article discovery with paginated title, status, section and exact-author filters and access recheck, behind a default-off flag. Synthetic query/role/validation and static render checks passed; CRM session verifier passed typecheck/tests/build. Target indexes, interactive browser and deployment remain unverified. No mobile source changed.

CMS-MOB-01 staged web/native article duplication into a separate draft with version, current-role, collision and sanitizer checks and fail-closed uncertain-write recovery. Only image alt is copied from extra metadata. Focused CMS/API suite passed 67 tests; mobile typecheck/lint and 77 tests passed; CRM session verifier passed typecheck/tests/build. Mobile commit `3d6ff92` is local. Target recovery, browser/device and deployment acceptance remain pending.

Duplication integration note: the first scripted API edit stopped on an ambiguous match before writing; the corrected edit succeeded. The subsequent focused and general checks passed.

CMS-MOB-01 duplication now copies validated tags and image captions as well as alt text, superseding the earlier metadata restriction. Unknown tag fields and invalid metadata are rejected; unrelated legacy metadata remains excluded. Focused CMS/API suite passed 67 tests; mobile typecheck/lint and 77 tests passed; CRM session verifier passed typecheck/tests/build. Mobile commit `d18ebd3` is local; target and device acceptance remain pending.

CMS-MOB-01 staged web/native tag add/remove, preserving unrelated and existing imported metadata with version, access, revision/audit and uncertain-write protections. Focused CMS/API suite passed 70 tests; mobile typecheck/lint and 79 tests passed; CRM session verifier passed typecheck/tests/build. Initial API test used intentionally malformed fixture metadata and returned 409; corrected the fixture and reran. Mobile commit `b13e977` is local. Target/browser/device and deployment acceptance remain pending.

CMS-MOB-01 staged an explicit web/native featured editorial setting behind a default-off flag with role/version/revision/audit protections and an unset historical state. Focused CMS/API suite passed 73 tests; mobile typecheck/lint and 80 tests passed; CRM session verifier passed typecheck/tests/build. Mobile commit `71d8926` is local. Public placement, historic featured reconciliation, target/browser/device and deployment acceptance remain pending.

CMS-MOB-01 staged separately gated featured labels for Appwrite-backed education and immigration listings. Existing chronological pagination and Ghost behavior are unchanged; no cross-page promotion is implemented. Focused blog/workspace suite passed 39 tests and CRM session verifier passed typecheck/tests/build. Target/browser and migration acceptance remain pending; no mobile source changed.

CMS-MOB-01 staged web/native feature-image alt/caption editing, caption-aware cover selection and revision restore, plus separately gated Appwrite article caption rendering. Focused CMS/API/blog suite passed 92 tests; mobile typecheck/lint and 81 tests passed; CRM session verifier passed typecheck/tests/build. Initial focused checks exposed legacy missing-caption handling and the first verifier found a TypeScript type error; both were corrected and checks rerun. Mobile commit `4591b52` is local. Target/browser/device and deployment acceptance remain pending.

CMS-MOB-01 staged opt-in revision restoration of tags and featured state with web/native previews and server acknowledgement. Unrelated metadata is preserved; malformed snapshots are rejected. Focused CMS/API/content suite passed 79 tests; mobile typecheck/lint and 82 tests passed; CRM session verifier passed typecheck/tests/build. One scripted edit initially targeted the wrong checkout and made no changes; corrected. Mobile commit `f01e808` is local. Target/browser/device and release acceptance remain pending.

CMS-MOB-01 staged web/native Open Graph and Twitter editing plus separately gated Appwrite-only article social tags. HTTPS image URLs and unrelated metadata preservation are checked; Ghost output is unchanged. Focused CMS/API/blog suite passed 98 tests; mobile typecheck/lint and 83 tests passed; CRM session verifier passed typecheck/tests/build. Mobile commit `772cf18` is local. Social revision restore, target/browser/device and release acceptance remain pending.

CMS-MOB-01 staged separately gated social metadata revision restore with web/native previews and explicit acknowledgement. Unrelated metadata is preserved and malformed snapshots are rejected. Focused CMS/API/content suite passed 83 tests; mobile typecheck/lint and 84 tests passed; CRM session verifier passed typecheck/tests/build. An initial web preview typecheck failed and was corrected. Mobile commit `7fb43e0` is local. Combined target modes, browser/device and release acceptance remain pending.

CMS-MOB-01 duplication now copies bounded social sharing fields without legacy identity or unrelated metadata; combined editorial/social revision acknowledgements passed synthetic checks. Focused CMS/API suite passed 83 tests; mobile typecheck/lint and 84 tests passed; CRM session verifier passed typecheck/tests/build. Mobile commit `fca33a0` is local. Target/browser/device and release acceptance remain pending.

CMS-MOB-01 staged web/native canonical editing and separately gated Appwrite canonical output, retaining Ghost behavior and falling back for invalid overrides. Focused CMS/API/blog suite passed 105 tests; mobile typecheck/lint and 85 tests passed; CRM session verifier passed typecheck/tests/build. Education canonical override uses route metadata output per React Router documentation; the earlier direct links-function test was corrected. Mobile commit `05bab51` is local. Canonical revision restore and target/browser/device acceptance remain pending.

CMS-MOB-01 staged separately gated canonical revision restore with web/native previews and explicit acknowledgement. Synthetic combined editorial/social/canonical checks passed; focused CMS/API/content suite passed 89 tests; mobile typecheck/lint and 86 tests passed; CRM session verifier passed typecheck/tests/build. Mobile commit `230d697` is local. Target SEO/browser/device and release acceptance remain pending.
