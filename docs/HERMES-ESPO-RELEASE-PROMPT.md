# Hermes · match the active CRM before the Espo migration

Continue the ProConsulting CRM recovery on the VPS. Appwrite public HTTPS and the configured leads read have recovered. Keep healthy services running. The Mac operator already has the protected export, mapping and earlier journal. Do not upload them, run a second importer, delete locks, alter schema, activate a worker, publish Staff or change the public website, Espo, Ghost, certificates or other tenants. Do not post credentials, records, cookies, raw configuration, logs, backups or private file contents. Preserve every modified and untracked file. Work only on this CRM.

## 1. Identify the running code and send this finding first

Trace the active CRM virtual host to its actual upstream, PM2 or controller process and working directory. An unrelated website folder named main can use a different revision. Check the running artifact against the recorded CRM deployment and its rollback slot. Return the complete source commit, any local changes to application files, whether the build was patched after that commit and the previous rollback revision. Report dirty documentation by count. Do not edit or reset either directory. If the active artifact differs from its recorded commit, compare the application paths privately before going further.

Confirm recent recovery evidence for the Appwrite database and storage. Verify the ability to stop old CRM importers, retries and workers on every host and drain earlier requests. Keep Espo available for the counsellors. Leave current CRM writers alone until the separate maintenance window is explicitly coordinated. If this is already complete, report precisely which writers are isolated and the time limit of the window.

## 2. Prepare only a matching candidate

Use the existing trusted Git remote for codeproconsulting/main. Use the signed crm-workspace commit supplied with this handoff. Verify its full ID and signature through the established process. Work as an unprivileged operator in private scratch, outside the running checkout, deployment slots and all public paths. Do not merge crm-workspace, deploy main, create branches, publish old source trees or check out a historical revision. Some earlier commits contain private runtime data. The helper reads only the application, tests, build files, public assets and deployment definitions. It checks the complete input and output manifests, disallows old runtime data and never changes a service. Never stack patches.

Use an existing trusted local mirror containing the historical commit and the signed source objects, or a separate secured temporary mirror. Do not fetch into the active checkout. Set MIRROR to the absolute Git root, ACTIVE to the full verified serving commit and SOURCE to the supplied signed workspace commit. Use Node 24 and Bash. The commands expect operator-approved variables, no credentials in arguments. Do not import the live CRM environment into the build shell.

```bash
set -euo pipefail
umask 077
unset GIT_TRACE GIT_TRACE_PACKET GIT_CURL_VERBOSE GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE
: "${MIRROR:?}" "${ACTIVE:?}" "${SOURCE:?}"
[[ "$ACTIVE" =~ ^[0-9a-f]{40}$ && "$SOURCE" =~ ^[0-9a-f]{40}$ ]]
[[ "$(node -p 'process.versions.node.split(".")[0]')" = 24 ]]
git -C "$MIRROR" verify-commit "$SOURCE"
WORK="$(mktemp -d)"
WORK="$(cd "$WORK" && pwd -P)"
mkdir -m 700 "$WORK/tools"
git -C "$MIRROR" archive "$SOURCE" -- scripts/prepare-espo-candidate.mjs deploy/delivery/boundary.mjs deploy/patches | tar -xf - -C "$WORK/tools"
TOOL="$WORK/tools/scripts/prepare-espo-candidate.mjs"
node "$TOOL" "$MIRROR" "$ACTIVE"
node "$TOOL" "$MIRROR" "$ACTIVE" "$WORK/candidate"
```

The first invocation is read-only. The second creates a new directory only for an exact reviewed input. Continue only after `prepared-source-only`. For `equivalent-source`, `already-patched`, `unreviewed-source`, a signature problem or any command failure, report the full serving revision, application fingerprint if available, and the failing step. Do not use a partial directory. Never substitute a matching-looking branch or downgrade. An already-patched build needs the functionality checks below.

- 6456c0d8 and e6417bee produce the same tested CRM application. The focused release supports the original statuses, one Converted option for both stored values, current and earlier answers, web note and scheduling controls and the scoped Staff API. It keeps the older list shape.
- 67e9ae43 also supports the optional current-page undated response count. It has different schema expectations. Verify the required collection metadata for the active version. Do not upgrade a legacy server to this base as part of the import.
- An older six-file release that already serves corrected and earlier responses does not need a second patch for migration. Verify it privately and report exactly what is active.

## 3. Test in isolation

Build only inside the verified new directory, never inside the serving release. Keep all output private. Confirm there is no runtime environment, applicant data directory, prior build or dependency tree in the source. Use the established isolated build settings. Use synthetic data only.

```bash
cd "$WORK/candidate"
test ! -e data && test ! -e .env && test ! -e .git && test ! -e node_modules && test ! -e build || exit 1
npm ci --ignore-scripts --include=dev --no-audit --no-fund >"$WORK/install.log" 2>&1
npm run typecheck >"$WORK/types.log" 2>&1
npm test >"$WORK/tests.log" 2>&1
npm run build >"$WORK/build.log" 2>&1
```

Check authorisation on a designated test account or synthetic paired preview. Verify three numbered answers, a corrected answer, earlier wording, denial for a different counsellor, one Converted option, original status choices, note and task controls, and no answer text in ordinary list payloads. The legacy candidate passed 197 tests. The newer candidate passed 1,223. Both passed browser and Staff checks locally. Do not make production test writes. Verify private staff, leads and locks, document security, 65,536-byte lead details, version, owner and contact indexes against the actual deployment. The Mac has verified the import fields by GET.

## 4. Keep release and data recovery separate

Follow only the existing approved CRM release path. If the existing controller mandates signed promotion to crm-production, report the requirement and stop at the tested candidate. If deployment is already authorised through the established isolated PM2 release procedure, use a new release directory, preserve the existing service settings and known rollback slot, and verify the candidate on loopback before its normal traffic switch. No automatic checkout, unreviewed release push, public rollback branch, service reinstall or live source edit. Verify the login, protected Staff API, web lead detail, healthy Appwrite, valid Nginx and unchanged public site afterward. A source rollback cannot undo data changes, and older readers can mislabel a prior response as current.

Return the serving and rollback commits, candidate result, approved release status, test results, restore verification, old writer/request state and ability to provide a timed exclusive CRM write window to the Mac operator. Do not begin the window until agreed. The Mac alone handles journal inspection, lock recovery and the catch-up. Keep Espo active until the final export and explicit handover.
