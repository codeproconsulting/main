# Check matching enquiries before creation and preserve the study intake through web, Staff and offline recovery

Use [[../Session Wall]] for checkpoints. Only fictional data is used for local checks. See [[../06 Deployment]] for the separate release boundary.

## Evidence reviewed on 23 December

- CRM typecheck, 1,217 tests and build passed for the recorded source inventory. The five entry-specific server tests cover owner scope, review expiry, revocation, first intake persistence and interrupted profile recovery.
- The browser pilot exercised invalid input, leaving a draft, dropping a successful reply, retrying the same reference, reviewing a possible match and creating a separate case. The paired check verified access restrictions, intake filtering, readback and replay. The layout check covered 64 role and page combinations, 448 views and 7,924 control measurements.
- The Staff run passed 670 tests, including eight contact-review and transport tests. Android and iOS bundles exported. The Android baseline matched Staff 1.0.5 build 7 on preview. Android Expo Go used local fictional records. The offline queue tests used a test store.
- The older client request test in Staff at `b59a0f7` is absent from the current test file. Keep the new tests and restore direct coverage of the original form lookup and creation contract. The CRM suite still covers the server endpoint. This is a coverage gap, with no observed client failure.

See [[../Changes/2026-12-23]] for the working revisions and [[../06 Deployment]] for rollout dependencies. No live or signed-device acceptance was established.

## Local sign-off · 23 December

Staff `c384d70` restores direct checks for the earlier form lookup, whitelisted body, retry, credentials, redirects and server errors alongside reviewed entry. The nine focused tests passed. Typecheck, lint, all 671 tests and the native compatibility guard passed. The final Android capture shows one primary decision and the pending study details. The earlier two-platform exports cover the same app source. All CRM source hashes still match the local verification run. Staff main matched its remote after push. No VPS rollout, real import, EAS publication or physical acceptance is implied.
