# Native mobile blog studio

CMS-MOB-01 starts native content-role access, article library and preview, followed by safe authoring and publication workflows. CMS-04 remains staged pending route, rights and cutover decisions.

CMS-MOB-01 first implementation: content-only staff receive an empty CRM workspace and native editorial navigation. Authorized staff can browse paginated article metadata and a metadata-only overview; server reads recheck staff role and omit body/private metadata. Synthetic service/API/transport tests and native typecheck/lint/60 tests pass. Initial native typecheck caught an unclosed JSX expression; fixed before passing. Mobile 353909f local only. Full body, authoring, publication, device and release remain pending; Ghost remains active.

CRM session verifier passed typecheck, tests and build for the metadata library checkpoint.

CMS-MOB-01 continuation: implemented optional authorized article body reads as bounded sanitized native blocks and a native reader with headings, inline formatting, HTTPS links, opt-in images, truncation warning and metadata/body version mismatch detection. Declared the already installed htmlparser2 version directly. Synthetic parser/access/transport/static-render tests and native typecheck/lint/61 tests pass. An initial test expected an unmerged text run and was corrected. Native 5a60877 local only; layout is simplified, embeds/offline reading and native authoring remain open; target/device/release pending.

CRM session verifier passed typecheck, tests and build for native article reading.
