# Staff Android release on the existing CRM

Use this for an existing CRM behind Nginx and PM2. The phone uses the versioned staff API on the CRM host. Its application code, signing identity and Expo runtime are prepared in the separate mobile project. This deployment ships the new web sign-in, the private Android installer and compatible server routes. It creates no database, storage object, mobile session, staff account or Expo update by itself.

## Confirm the target

1. Inspect the real PM2 owner, current CRM working directory, script, version, environment **names**, loopback port, service health and deployment rollback method privately. Record the public and CRM checks separately. Do not publish process dumps, cookies, account details, session values or logs. Folder names do not establish Git branches.
2. Keep the current installation, modified vault files, other services and recovery configuration intact. Fetch the approved revision into a clean isolated release folder. Verify its ancestry, review the full difference including startup and existing feature flags, and obtain an exact rollback path for code and configuration. Stop if the release would discard live-only changes. Do not reset or pull into a live dirty tree.
3. Use Node 24 or a supported Node 22.18+ environment. Before supplying runtime secrets, run `npm ci --include=dev`, `npm run typecheck`, `npm test` and `npm run build` in the isolated release. Keep test data separate from the live database. `npm run preview:check` is a developer-only paired check with the sibling mobile checkout.
4. Reuse protected runtime configuration through the existing private injection mechanism. Verify the dashboard surface, CRM HTTPS origin, secrets for existing sessions, private storage, service identity and loopback binding. Do not copy an example over active configuration. Keep optional features and workers at their reviewed settings. Never grant setup rights to the web process.

## Readiness without database changes

Run in the candidate directory with approved private configuration. Use temporary **metadata read** access for schema discovery if available. The read-only schema script compares configured collection metadata, required attribute types, sizes, availability, selected defaults and indexes against the repository. It reads no applicant documents. A denied metadata read means readiness is unknown. It does not authorize schema repair.

```sh
node scripts/check-staff-schema.mjs --group=workspace
node scripts/check-staff-schema.mjs --group=finance
node scripts/check-finance.mjs
```

Use `--group=documents` or `--group=studio` when enabling those modules. `--group=all` adds a broader review. Distinguish missing fields for enabled flows from unprovisioned optional features that can stay off. Confirm storage permissions and scanner requirements independently. A passing schema check cannot establish role scoping, data compatibility, safe migration or recoverable backups.

Follow [Office finance PKR](FINANCE-PKR.md) before enabling PKR. Retain the verified currency of existing expenses and budgets. Check pending drafts, unknown currencies and mixed periods. Reject unreviewed conversion or relabelling. Legacy clients without currency support will be denied Finance in PKR mode. Hold any required data change until the owner has separately approved its plan and recovery is verified. Keep unready operations closed. Do not run provisioning, imports, migrations, lock recovery or live test writes as part of this release.

## Stage the signed installer

The only accepted artifact for this revision is specified by [the Android approval](../app/admin/staff-android-approved.json). It pins package, version, code, runtime, channel, signer, length and SHA-256 from the release verification. Receive the exact signed Staff APK privately. Never use a demonstration APK, an app bundle, a locally re-signed copy or a different artifact with the same display version. No private signing key belongs on the VPS.

Create a protected parent directory outside **every** checkout, static root and web alias. Use a new absolute versioned path on the same trusted local filesystem, owned by the deployment account with read and traverse permissions for the CRM process. The input must be a regular file without group or other write permission. Replace the following illustrative paths before running.

```sh
node scripts/stage-staff-installer.mjs /private/incoming/Staff.apk /private/staff/releases/1.0.5-7
node scripts/stage-staff-installer.mjs --check /private/staff/releases/1.0.5-7
```

Staging verifies the input, writes a digest-named APK and then its manifest, and refuses conflicting bytes. Use directory permissions 0750 and file permissions 0640 or more restrictive if the same account can read both. Check again as the service user. Set `CRM_STAFF_RELEASE_DIR` only for the candidate CRM. Use the verified absolute path. Do not place the APK under `public`, serve it through Nginx aliases or edit the approval to force a match.

An unset directory disables distribution. Authenticated staff then see “No installer available” and the mobile check returns a null release. Errors do not redirect staff to an external download. A valid newer Android release appears in compatible phones through More → Account and updates. The web route also works independently from an older phone browser at [Staff for Android](https://crm.proconsulting.uk/admin/staff-app). It requires its own staff login, returns only to that fixed destination and checks access again for the download. The installer is streamed as a private attachment. A stale digest requires a refresh.

## Canary and switch

Start only `scripts/start.mjs` as an isolated dashboard candidate on a free loopback port under the service account. Supply the same trusted host and forwarded HTTPS scheme that the reverse proxy provides. Keep the production website, Appwrite, Ghost, Nginx configuration, certificates and background workers intact. Verify the sign-in HTML, original logo, built assets, logged-out installer redirect and anonymous API denials against this process. The server must not run destructive boot tasks.

Switch the existing CRM PM2 entry only, using its established release mechanism. The reference [PM2 configuration](ecosystem.config.cjs) names the CRM separately. Verify the actual process working directory, script, release revision and listener after the switch. A restart can keep the previous working directory. Preserve all proxy paths including `/admin`, its data requests and subpaths, `/__manifest`, `/assets/` and `/Logo_main.png`. Preserve host, TLS forwarding, cookies and Authorization. Do not cache private pages, tokens, JSON or installer bytes. No public Android download location is needed.

```sh
node scripts/check-crm-edge.mjs --staff --finance
```

The edge check probes the configured public CRM through HTTPS and its HTTP redirect. It checks anonymous denials and sign-in redirects, including an unauthenticated lead search. It cannot prove a successful login or authorized reads.

After deploying the dashboard candidate, add `--dashboard` to the edge command to check anonymous denial of the executive, funding and marketing APIs. For approved Staff test sessions with both optional Finance modules enabled, also use `node scripts/check-staff-session.mjs owner --finance --dashboard` and repeat for `admin` and `counselor`. The protected pipe requirements below apply to every role. This reads the team periods and compares current cash, active transfers, spending through today and monthly marketing. The admin gets team figures without money. The counsellor has no executive view. Non-owners must be denied both Finance registers. The script returns stage names only. Keep this check separate from a live write, installer switch or OTA publication.

If separate approved owner and counselor test sessions already exist, the operator may use `node scripts/check-staff-session.mjs owner --installer --finance` and the same command with `counselor`. Supply the corresponding short-lived mobile bearer through a protected pipe directly from the authorized test harness. Never type a token into the shell, place it in arguments or a file, request a personal token, extract sessions from a device, or enable tracing. The script accepts no interactive input, uses only the fixed CRM HTTPS origin, refuses redirects and prints stage results only. It neither creates nor revokes sessions. Omit `--installer` only when intentionally disabled and `--finance` if PKR remains gated. Mark each skipped check as pending.

The probes confirm identity continuity, workspace, lead search, follow-ups, appointments and applications. An empty list is valid. They check the release metadata and optional owner monthly and yearly PKR access or counselor denial. Separately check scoped test records in the UI, authenticated download SHA-256 and one physical Android pilot. Do not claim full tenant isolation or offline migration from HTTP probes.

## Pilot and rollback

Sync and review outstanding work first. Install with **Update** over the matching signed Staff app. On a new phone choose Install. Keep the existing app and data if Android reports an incompatible package. Do not uninstall, clear storage or downgrade. Check sign-in, saved work, network loss and return, authorized and denied views and Account and updates. Release more widely only after this pilot. Validate pending write recovery using synthetic records in an isolated workspace.

To disable distribution, remove the release directory setting from the CRM service and reload only that service. Keep the approved artifact private. If core acceptance fails, restore the exact prior CRM path, start command and protected environment, then recheck the old API and public site. Code rollback does not restore data or downgrade a phone. Retain the compatible mobile API during an upgrade. Use a reviewed OTA for compatible client corrections or a higher signed native build for native changes. No automatic APK installation or silent device wipe is part of this process.

## Read-only email delivery review

The W075 candidate adds an optional pilot check for the management report. It needs the existing private outbox and signed event collections. Verify both provider indexes and their read permissions with the metadata-only `node scripts/check-email-pilot.mjs` procedure. It also checks the reminder infrastructure. Do not enable a sender, scheduling, a worker or webhooks just to test this screen. A missing event is not proof of delivery.

After a separately approved server rollout, use `node scripts/check-crm-edge.mjs --email-delivery` to check private, unauthenticated denial. To test role access, add `--email-delivery` to `node scripts/check-staff-session.mjs owner` and repeat for `admin` and `counselor` using their own previously approved sessions through secure standard input. These probes target the production CRM. Do not use sample writes there. The expected evidence is successful owner and administrator reads, no content or recipient fields, and counsellor denial. Keep operational references out of logs.

In Staff, verify **More → Management and setup → Email delivery** only with an online owner or administrator on a compatible server. Check a queued item, attempts, signed outcomes and a filter change. Verify that an update from a previous account cannot reappear on resume. No native module, schema or worker change is part of this feature.

## Publishing desk and Studio review

The optional `--studio` flag on the CRM edge and Staff session checks validates `article-desk` and the article library. Use the [Studio review procedure](STUDIO-REVIEW.md) for separate editor, publisher, counselor, administrator and owner evidence. The active CRM checks content permissions again. No public source switch, mobile publication or change to the approved signed installer is included. If the server does not support the desk, the Staff client keeps the library available.
