# ProConsulting CRM | Hermes and VPS administrator | 31 December 2026

**Operator copy.** For the pinned handoff use the complete commit ID that contains the verified five-file manifest. Replace both occurrences of `REVIEWED_FULL_COMMIT` before use. Never resolve a moving branch at execution time.

Please move the Espo follow-up release through the checks below. Fida has designated Hermes to coordinate the CRM writers with the VPS administrator. Preserve the active CRM, the previous release with its four local documentation changes, the website, Ghost, Espo and all data. Counsellors continue in Espo. This message does not start maintenance, approve a production switch or authorise an import. Do not write customer records, remove locks, upload the Mac export, run another importer, deploy Staff, enable workers, change schema or install a delivery controller.

## 1. Work from the confirmed facts

The serving revision is `286c36632482667c9e6022f6adf05ed7d3957288`, Nginx to loopback port 3001 and PM2 `proconsulting-crm`. The older `6456c0d87181c81d35532859c1f963ce4b34b601` remains a rollback. The 766 source inputs matched. The older 763 count omitted three root files. The original reader ignores correction history. We have a focused candidate for this exact release. There is no need to locate the absent delivery accounts or Git mirror again. Do not pull main, crm-production or crm-workspace into either release.

Please work on the three items below independently. If one is blocked, complete the others and report the single outstanding decision for each. Do not request a maintenance outage while awaiting decisions.

1. Ask the VPS administrator to designate an isolated, unprivileged Node 24 build identity with no production secrets, private Git access, sudo, published directories or access to the running releases. It can use an existing approved isolated build host. Agree how a CRM-only build would be reviewed and promoted, and confirm the release verification key independently. If this is not approved, stop before staging and return the specific decision. Do not install accounts, grant permissions or self-approve a signer.
2. Establish actual Appwrite database and storage recovery evidence under the administrator's process. If evidence is absent, arrange an approved application-consistent backup of the database, all relevant storage and the matching private configuration and encryption material. Restore the matching set to a separate isolated test instance with outbound integrations and live writers disabled. Verify collection availability, representative relations, permissions and stored-file readability privately. Never restore over live services. Record the recovery point, scope, validation time and PASS or unresolved gaps. An HTTP 200, a dump file or a PM2 rollback alone cannot establish recoverability. Keep all sensitive information, backup inventory and material private.
3. Produce the cross-host writer roster and drain procedure in section 5. Coordinate the proposed time with the Mac operator and the administrator. Keep current services available until separately agreed.

## 2. Prepare a clean source-only input

Reconfirm the listener still points at the same unmodified application and release. Stop for any change to the 766 source inputs, serving revision or evidence of a later compiled patch. Never check out or archive an entire historical revision. It contains a private runtime path. The administrator may perform the following read-only export in the verified serving Git root with permission to read that tree. Use a private, new archive outside all releases. No dependencies or downloaded programs run as root.

```bash
set -euo pipefail
umask 077
active=286c36632482667c9e6022f6adf05ed7d3957288
test "$(git --no-replace-objects rev-parse HEAD)" = "$active"
roots=(app deploy index.html package-lock.json package.json public scripts tests tsconfig.json vite.config.ts)
files=$(git --no-replace-objects ls-tree -rz "$active" -- "${roots[@]}" | tr -cd '\000' | wc -c)
test "$files" -eq 766
digest=$(git --no-replace-objects ls-tree -rz "$active" -- "${roots[@]}" | sha256sum | cut -d' ' -f1)
test "$digest" = 2f7c8fb0d824746ee72023f5d197e083a2ba7113bcc014ddeb9895d1724c83d1
private=$(mktemp -d)
git --no-replace-objects archive --format=tar "$active" -- "${roots[@]}" >"$private/input.tar"
```

Transfer just this archive privately to the approved builder. Preserve the tar bytes and keep the archive out of public paths. No .env, active checkout, Git objects, staff database, mobile source or release credentials are required. Use approved scratch away from any Git tree. Do not run the builder inside a web directory or allow the builder to read the runtime home.

## 3. Verify and run the isolated build

Use the signed release bundle from source commit `REVIEWED_FULL_COMMIT` on the verification branch. The signed file manifest is pinned below. The VPS administrator must independently approve the public Ed25519 signing key with Fida through a trusted channel. The expected fingerprint for comparison is `SHA256:mLzRcfcZk2jPBMQ82lRTjKMwpIA9ugOk3Y162TXmNQk`. Verify the fingerprint separately. Do not trust a key just because it came with this message, an SSH login or a GitHub account. GitHub's signing-key badge is unavailable for this identity. The verification below uses OpenSSH with a dedicated namespace. It does not change system trust or login permissions.

In a clean unprivileged Bash shell use a trusted system PATH containing Node 24, npm, Git, curl, tar, sha256sum and ssh-keygen. Set ARCHIVE to the approved absolute input.tar path and APPROVED_PUB to a separately confirmed one-line OpenSSH public key file. Both paths must be outside the scratch directory. Keep shell tracing off. If package access must be offline, make a separate approved plan. Do not relax signature or audit checks. Run this as a single Bash block.

```bash
set -euo pipefail
umask 077
test "$(id -u)" != 0
test -r "${ARCHIVE:?provide the isolated source archive}"
test -r "${APPROVED_PUB:?provide the independently approved public verification file}"
test "$(node -p 'process.versions.node.split(".")[0]')" = 24
test "$(ssh-keygen -lf "$APPROVED_PUB" -E sha256 | awk '{print $2}')" = 'SHA256:mLzRcfcZk2jPBMQ82lRTjKMwpIA9ugOk3Y162TXmNQk'
work=$(mktemp -d)
work=$(cd "$work" && pwd -P)
mkdir -m 700 "$work/input" "$work/build" "$work/tool"
awk 'NR==1 && $1=="ssh-ed25519"{print "proconsulting-crm namespaces=\"proconsulting-espo\"",$1,$2}' "$APPROVED_PUB" >"$work/approved"
test -s "$work/approved"
tar -xf "$ARCHIVE" -C "$work/input" --no-same-owner --no-same-permissions
cd "$work/tool"
mkdir -p scripts deploy/delivery deploy/patches
source_id=REVIEWED_FULL_COMMIT
manifest=deploy/patches/espo-reader-286c3663.sha256
for f in "$manifest" "$manifest.sig" scripts/prepare-espo-candidate.mjs scripts/check-espo-reader.mjs scripts/stage-espo-reader.sh deploy/delivery/boundary.mjs deploy/patches/espo-reader-286c3663.patch; do
  curl -q --fail --silent --show-error --proto '=https' --max-time 45 --retry 2 \
    "https://raw.githubusercontent.com/codeproconsulting/main/$source_id/$f" -o "$f"
done
printf '%s  %s\n' '760fc536c7680c1c2c4f9833ffb35cda94d223f2e6b6a619aeec58729f7aefdd' "$manifest" | sha256sum --check --strict
ssh-keygen -Y verify -f "$work/approved" -I proconsulting-crm -n proconsulting-espo -s "$manifest.sig" < "$manifest"
sha256sum --check --strict "$manifest"
env -i PATH="$PATH" bash --noprofile --norc scripts/stage-espo-reader.sh "$work/input" "$work/build"
```

If GitHub is unavailable, request the small signed verification bundle from Fida. Extract only its seven files into the empty tool directory instead of the download loop. All verification steps still apply. Keep logs private. The script refuses root, unknown inputs or a nonempty build directory, verifies the exact approved files, uses a frozen install with lifecycle scripts disabled, checks production advisories, runs type checking, 1,178 tests, a build and a synthetic loopback web and Staff API check. No Appwrite key or mobile repository is required. Do not run unrelated release scripts inside the candidate.

## 4. Evidence and release decision

The expected result is 767 source files, listing SHA-256 `94fb599221d8348437a2d4a2a68904c047bad20ca0324060ef2d9af86fd4d3b5` and content manifest SHA-256 `dc90e153c69e3d5b2cc934bafad139793a8c45e373dd3d7cba7bbf200ab80dab`. The patch changes CRM behaviour, synthetic tests and the locked production dependency fixes. The compiled fingerprint can vary by platform. Retain the VPS build's own `verified.json` and `source.json` in administrator-controlled evidence outside the writable scratch directory along with the signed manifest, Node and npm versions and outcomes. Freeze the tested candidate. Reject rebuilt, edited, extra or missing artifacts. Compare a fresh measurement against that independent copy before promotion. For example, as the approved operator with read access to a clean candidate before any environment is attached, run the following with VERIFIED pointing at the protected copy.

```bash
set -euo pipefail
env -i PATH="$PATH" node "$work/tool/scripts/prepare-espo-candidate.mjs" --measure-build \
  "$work/build/candidate" 286c36632482667c9e6022f6adf05ed7d3957288 | cmp -s - "${VERIFIED:?protected verification evidence}"
```

The synthetic test exercises all three numbered answers, the correction and prior wording, single Converted choice, scoped denial, manager and list privacy, note retries, a PKT calendar entry, a second task and Staff readback. It does not validate the running service, a device or production schema. The Mac checked two Staff client versions separately. After the build, return the candidate result and the exact proposed CRM-only release method. The administrator must approve promotion separately. Do not switch traffic on the strength of this preparation prompt.

Under a subsequent approved release, use a new protected release with existing private runtime settings kept out of the build. Preserve the prior working slots, site, certificates, ports, jobs and all local files. Verify service ownership, the measured candidate and loopback health before switching only CRM. Check login, protected API denial without authentication, approved role checks with synthetic records, healthy Appwrite reads, valid Nginx and unchanged website. Record the actual serving identity. On failure or drift stop before migration. If history has been written, an older reader can display superseded data. Protect writes and use a compatible release. Never roll data back with Git.

## 5. Maintenance and reply

Hermes coordinates with the VPS administrator. The suggested 31 December 23:00–23:30 PKT (18:00–18:30 UTC) is provisional. Do not begin or assume exclusive access on a clock alone. Confirm the named duty administrator and every CRM or direct Appwrite writer owner, including other machines, old importers, retries, workers, inbound hooks, queues and offline Staff clients that could reconnect. Agree a write pause, drain evidence, clean stop time and explicit handback. Preserve unrelated services and live Espo. Allow time for reconciliation. A half hour may require several batches or a later window.

Only after approved deployment, live reader verification, proof of recovery and an agreed window, the administrator can isolate CRM writes under the approved maintenance procedure. Require confirmations from every writer, completed in-flight requests, no queued retries reaching Appwrite, and an exclusive path for the Mac operator. Keep all locks intact. Report the time bounds and drain evidence before any Mac write. If any owner is unaccounted for or timing is insufficient, keep the import on hold. The Mac alone handles the historical journal, recovery and reviewed batches. Coordinate the last all-fields export and the final Espo editing cutoff separately. Resume CRM writers incrementally only after verified readback, reconciliation and explicit handback.

Return one short report with the builder and trust decision, source and compiled digests, audit and tests, release approval and actual serving identity, recovery proof summary, writer coverage, agreed time if any, and remaining decisions. Include only non-sensitive counts, roles, dates and outcomes. Never send records, credentials, keys, cookies, private logs, configuration or backup contents.
