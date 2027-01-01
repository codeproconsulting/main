# First-day CRM deployment: crm.proconsulting.uk

**Espo lead catch-up.** The isolated reader for the existing PM2 release is frozen. Use the [current VPS handoff](../docs/ESPO-VPS-HANDOFF.md) and [read-only check](../docs/HERMES-ESPO-REMEASURE.md). Promotion, historical lock reconciliation, Staff distribution and import are separate decisions. Fida manages Hostinger backups independently.

**Optional historical comparison in a later release.** [CSV review](../docs/ESPO-CATCHUP.md#read-only-migration-report) can read an operator-supplied `catchup.json` via `CRM_ESPO_CATCHUP_STATUS_FILE`. Keep it private and outside releases. The new-arrivals file `CRM_ESPO_STATUS_FILE` is independent. Neither setting is required for the frozen reader. Leave absent options unset.

For the already running VPS, start with the [one-time Hermes instruction](HERMES-CICD.md) and [push delivery runbook](DELIVERY.md). They supersede in-place Git, build and PM2 commands for managed production. The [Staff guide](STAFF-ANDROID.md) covers the mobile release, compatibility and authenticated checks. Both sites share the repository. Production currently has separate release lines and the public site must preserve its own live intake. Never change an active checkout to update either site. A push cannot opt in an unconfigured VPS.

Historical instructions below apply to standalone first setup or an explicitly separate feature operation. Do not run old install scripts or reset a running release. Before the new controller can receive pushes, verify its target, protected storage, private settings, workers, feature gates and rollback. Keep GitHub application delivery independent of schema changes and provisioning.

This runbook adds the CRM subdomain to the existing VPS. Start with a controlled staff trial: this development branch contains modules still awaiting acceptance. Read `context-vault/Session Wall.md` and `Feature Ledger.md` for current gates. No VPS deployment has been performed by these instructions.

For a first install alongside the existing public website, start with the [first-install checklist](CRM-FIRST-INSTALL.md).

For the filtered lead list and reviewed web and Staff changes, use [the enquiry workflow and pilot checks](../docs/LEAD-WORKSPACE.md). Check the server contract before distributing the Staff update. For selected follow-ups confirm the existing web and mobile scheduling flags and optional reminder switch in that guide. Exercise the current lead filter, mixed eligibility, duplicate retry, task visibility and counselor denial on synthetic records. Check worker delivery independently. This change uses the current task schema. Roll back the web binary and refresh capabilities if the pilot fails. Keep existing tasks and investigate uncertain outcomes before retrying.

## Manual dates and task totals

Keep the existing release pins until the operator reviews a new candidate. The reminder and totals paths use the existing database. No automatic rewrite, new collection, scheduled worker or additional outbound mail is required. The task totals depend on the existing date-filter switch. Preserve its current setting until the checks below pass.

In a private staging checkout with the target environment already configured, run `npm run follow-ups:preflight -- --limit=10000`. The command reads through the normal server client and prints only aggregates. It scans at most the given number of rows in **each** collection, up to 100,000, then probes the open stage, owner, date windows, ordering, task total and parent-lookup query shapes. No student details or IDs should be copied from the server. The command makes no writes.

- Exit 0 means the observed counts and formats passed. This is a live scan. It cannot prove access rules or prevent a concurrent edit.
- Exit 1 means a check could not finish. Inspect the target's query support and existing indexes privately. Do not enable a switch or auto-create indexes.
- Exit 2 means the sample was truncated, formats need review, counts changed, or a dated open record needs investigation. Investigate privately. If truncation is the only issue, choose an adequate bound during a quiet period.

Retain the [task date preflight](#follow-up-due-filters-read-only-readiness-check) for optional classification and directory checks. Compare the same cutoff with a seeded manager, counsellor and delegated task. Confirm the partial indicator at the personal scan limit and test a declined request with a content-only role. Reopen a synthetic closed enquiry with a confirmed date. Follow [the web and Staff pilot](../docs/LEAD-WORKSPACE.md#follow-up-task-counts). Only after server acceptance test the corresponding signed app with saved work. A failed pilot should leave the current production candidate and client release intact.

## Contact checks and intake at manual entry

Deploy the web and mobile API together before releasing the compatible Staff update. Use the existing HTTPS CRM routes. The browser uses a same-origin POST to `/admin/manual-enquiry`. Staff uses `/admin/mobile/v1/manual-enquiry` with its normal authentication. Both require access to manual entry. Keep requests and results private and out of body logs and caches. No new collection, port or scheduled job is required. Check existing exact lookup indexes on leads for email and phone and the normal owner restrictions. A failed lookup must block the reviewed operation. Existing clients still have their original entry endpoints.

- Contact checks work independently of education profiles. To offer **Study intake**, first verify the existing education profile collection and web profile workflow, then use `CRM_EDUCATION_PROFILE_ENABLED` and the Staff gate `CRM_MOBILE_EDUCATION_PROFILE_ENABLED`. The existing `CRM_INTAKE_FILTER_ENABLED` and `CRM_MOBILE_INTAKE_FILTER_ENABLED` gates control searching by saved intake. These steps do not backfill older cases.
- Offline drafts and the send queue keep their existing `CRM_OFFLINE_MANUAL_LEAD_ENABLED` and `CRM_OFFLINE_MANUAL_LEAD_QUEUE_ENABLED` gates. After a controlled release refresh Staff online before going offline. Follow the [manual-entry pilot](../docs/LEAD-WORKSPACE.md#check-a-new-contact-before-adding-an-enquiry) with approved test accounts. Review and submit use distinct operations. The latest decision is checked at submit. Two independent concurrent submissions can still create separate records.
- If an acknowledgement is lost, retry the same submission. For unresolved results inspect the creation activity, lead, any initial follow-up and optional education profile under the original references with authorized admin tools. Keep later edits intact. Never delete a pending activity, draft or lock to force a new entry. A completed record can be returned without repeating its writes.
- Before rolling back, resolve pending reviews and sync or deliberately retain protected drafts. Staff reads the earlier draft format. Older clients may be unable to read newer drafts with review or intake information. Restore compatible Staff and API versions to recover them. Avoid clearing application storage. Keep the existing Appwrite configuration during code rollback.

## Private lead views

The new label lives in the optional `lead_views.viewName` attribute. Existing filter documents keep their IDs, staff scope and filter JSON. The CRM can run with names disabled before this addition. Do not enable naming on a mixed fleet of server processes. Older installed Staff clients keep the earlier filter contract.

1. Identify the CRM checkout, runtime and target Appwrite project privately. Confirm the current recovery procedure and check that the existing collection is private. Keep setup credentials outside the repository and logs. Review the scoped plan on the intended release. The setup utility may print resource identifiers so keep output private.
2. Run `npm run appwrite:plan -- --only=lead_views`. Confirm the only expected addition for an existing expanded installation is `viewName`. If the collection, database or other attributes are unexpectedly absent, resolve the discrepancy before applying anything.
3. In the approved change window run `npm run appwrite:setup -- --only=lead_views` with the setup credential. Check the optional string attribute has size 64, is available and defaults to empty. Check the staff index and document permissions remain unchanged. No data backfill or lead write is needed.
4. Enable `CRM_LEAD_VIEW_NAMES_ENABLED` in the private CRM environment when ready. Review existing `CRM_LEAD_VIEWS_EXTENDED_ENABLED`, `CRM_MOBILE_LEAD_VIEWS_EXTENDED_ENABLED` and per-filter gates separately. Reload only the CRM using the existing PM2 procedure. Verify names and structured criteria in both directions on a test account. A second account must never see that view. Attempt a stale rename, remove only the test view and verify lead counts are unchanged.
5. Roll back by disabling naming and refreshing the clients. Existing names remain stored and older releases ignore the optional field. Preserve the column and the lead data. No reminder or import worker changes are required.

## 1. Topology and prerequisites

| Host | Destination | Purpose |
| --- | --- | --- |
| `crm.proconsulting.uk` | Nginx → `127.0.0.1:3001` | CRM; `/` redirects to `/admin` |
| `proconsulting.uk` | Existing website; optional future process `127.0.0.1:3000` | Keep its current release during the CRM trial |
| `appwrite.proconsulting.uk` | Existing Appwrite proxy | Keep its existing service and TLS |

The same React Router build supports both website and CRM; no separate frontend repository is required. `APP_SURFACE=dashboard` selects the staff surface. Nginx passes paths unchanged. Auth uses host-only Secure/HttpOnly/SameSite=Strict signed cookies and checks `DASHBOARD_URL`. Appwrite calls run on the server; API keys must never have a `VITE_` prefix. No browser Appwrite CORS entry is needed for the current server-mediated login flow.

Commands below target Debian/Ubuntu with systemd and **host Nginx owning public ports 80/443**. First inspect the VPS:

```bash
sudo ss -ltnp
sudo systemctl status nginx --no-pager
# If Docker is installed:
docker ps --format 'table {{.Names}}\t{{.Ports}}'
```

If Appwrite's Traefik, Nginx Proxy Manager, a container, or another edge already owns these ports, **do not install/start a competing Nginx or stop Appwrite**. Add host routing and certificates to that existing edge instead. The supplied vhost assumes Nginx and Node run on the host; container loopback addresses refer to that container, so container routing requires its actual reachable upstream address. Preserve the forwarded Host/protocol and restrict direct Node access. This alternate topology needs the VPS's existing edge configuration before exact commands can be supplied.

Have SSH/sudo access, a non-root deployment user, GitHub read access, Node **22.18+ or 24 LTS** and npm, PM2, a DNS control panel, and an Appwrite operator account. Install Node from its official distribution using your VPS's existing Node installation method, then check `node --version` and `npm --version`. Worker scripts import TypeScript and require the stated Node floor.

Back up existing Nginx configs, PM2 process definitions, the current website release, Appwrite database/storage volumes and configuration using your existing backup procedure. Verify a restore before public intake rollout. Keep backups outside the checkout and never put `.env` in Git. Record the current website and CRM commit IDs privately for rollback.

For a host-Nginx installation, after confirming port ownership:

```bash
sudo apt-get update
sudo apt-get install nginx certbot git ca-certificates
# Install PM2 using the deployment user's Node installation (avoid root-owned app processes).
npm install -g pm2
```

Allow inbound TCP 80/443 in your provider firewall. Preserve SSH access before editing UFW; do not enable/reset a firewall blindly. Never open 3000/3001 to the internet. Node binds loopback. If another trusted local process can reach Node, it can supply forwarded headers; keep the host restricted to trusted operators.

## 2. DNS

Create an A record named `crm` pointing to the VPS public IPv4 address. Add AAAA only when this same vhost is reachable over IPv6; the supplied files listen on IPv4. If enabling IPv6, add corresponding `[::]:80` and `[::]:443 ssl` listeners and test both stacks. Remove stale AAAA records that point elsewhere.

```bash
dig +short A crm.proconsulting.uk
dig +short AAAA crm.proconsulting.uk
```

For initial certificate issuance use DNS-only mode if a CDN interferes with ACME. Afterward use strict HTTPS from CDN to origin; disable caching for the CRM. The basic login throttle uses the edge-visible client address. Behind a CDN, configure trusted real-IP ranges from that provider before relying on per-user limits; never trust arbitrary internet `X-Forwarded-For`.

## 3. Checkout and environment

Use a dedicated checkout so testing cannot overwrite the existing public website. Commands run as the non-root deployment user unless `sudo` is shown:

```bash
sudo install -d -o "$USER" -g "$(id -gn)" /srv/proconsulting-crm
git clone --branch crm-workspace git@github.com:codeproconsulting/main.git /srv/proconsulting-crm
cd /srv/proconsulting-crm
git status --short
git rev-parse HEAD
npm ci
cp -n deploy/env.example .env
chmod 600 .env
${EDITOR:-nano} .env
```

For later updates use `git fetch origin`, review the intended tested commit, and fast-forward or check out that approved release with a clean worktree. Do not reset a dirty checkout. For a formal production release, deploy the accepted main/release commit instead of assuming the latest development branch is accepted.

Set these values in the protected `.env`:

| Variable | Value / action |
| --- | --- |
| `DASHBOARD_URL` | `https://crm.proconsulting.uk` exactly; no `/admin` suffix |
| `VITE_APP_URL` | `https://proconsulting.uk` |
| `APPWRITE_ENDPOINT` | `https://appwrite.proconsulting.uk/v1` |
| `APPWRITE_PROJECT_ID` | Your existing ProConsulting project ID |
| `APPWRITE_DATABASE_ID` | `proconsulting` |
| `APPWRITE_API_KEY` | Temporary setup key initially; replace with runtime key before startup |
| `SESSION_SECRET` | Generate once with `openssl rand -hex 32`; paste privately into the file |
| `APPWRITE_DOCUMENT_BUCKET` / `APPWRITE_MEDIA_BUCKET` | `crm-documents` / `crm-media` |
| `BLOG_PROVIDER` | `ghost` until CMS-04 cutover is accepted |
| Ghost `VITE_*` settings | Preserve working production Ghost URL and Content API key |

`VITE_*` variables are public build inputs; never place secrets there. Rebuild after changing them. Runtime server variables are read at startup; restart the CRM after changes. Changing `SESSION_SECRET` signs staff out. Do not print `.env`, use shell tracing around credentials, or paste keys into command arguments/logs. Root and the deployment user must be trusted because they can access process/configuration secrets.

## 4. Appwrite readiness and first owner

Use a temporary setup key for the installed Appwrite API's database, collection, attribute, index and document read/write scopes; storage setup also needs bucket read/write. Staff linking needs `users.read` plus private staff document read/write. Keep these operator permissions out of the final runtime key.

The scripts create missing schema and never replace existing records. Media setup also corrects the default for future `published` values to false; existing records are unchanged. Preview first, apply only intended missing schema, then verify:

```bash
node scripts/setup-appwrite.mjs
node scripts/setup-appwrite.mjs --apply
node scripts/setup-appwrite.mjs
node scripts/setup-storage.mjs
node scripts/setup-storage.mjs --apply
```

For a narrowly scoped media increment use `node scripts/setup-appwrite.mjs --only=media --apply` and `node scripts/setup-storage.mjs --only=media`. Existing schema and bucket security must match; script success is not a full data backup or permission audit. Storage verification requires file read/write access and actual upload/download testing. An optional disposable check is `node scripts/verify-media-storage.mjs --apply`: it creates one private synthetic PNG/metadata record, checks byte integrity and anonymous denial, and removes both in a finally block. Review any cleanup failure before retrying. Bucket antivirus enabled is configuration evidence, not proof of every scanner deployment condition.

Create or locate the Auth user `admin@proconsulting.uk` in Appwrite Console. Its identity/private owner profile was already provisioned during development; verify it in the actual target project. The owner must choose a password securely through the Console before first login; no permanent password is in this repository. If linking an existing Auth user is necessary, substitute its actual ID:

```bash
node scripts/provision-staff.mjs AUTH_USER_ID "ProConsulting administrator" owner
```

This command links a new profile and protects existing staff profiles; use it only for the intended owner. CRM roles live in the private staff collection, not browser-supplied claims. Counselor assignment requires a separate active counselor profile linked to an Auth identity.

Replace the setup key in `.env` with a runtime key: private document read/write, file read/write, and `sessions.write` for SSR email/password login. Check exact scope names in your installed Appwrite Console. Revoke the temporary key after setup checks. Team & access additionally needs `users.read` for Auth identity lookup and uses `sessions.write` to revoke sessions. Database and bucket schema scopes stay with the setup key. Appwrite server keys bypass record permissions, so application role enforcement remains essential. Keep collection/bucket and uploaded file permissions private; public article images are streamed by an application route only after publisher approval.

## 5. Build and start only the CRM

```bash
npm run typecheck
npm test
npm run build
pm2 startOrReload deploy/ecosystem.config.cjs --only proconsulting-crm --update-env
pm2 status
pm2 logs proconsulting-crm --lines 50 --nostream
```

Run from `/srv/proconsulting-crm`; build and PM2 share this checkout. Do not run the ecosystem without `--only` during this trial: that would also start the new public website process and potentially collide with the live website. Keep exactly one CRM instance. Distributed locks protect selected mutations but crash-left locks and pending audits require operator recovery; read `docs/SCHEDULED-PUBLISHING.md`.

Check local routing before opening the domain:

```bash
curl -I http://127.0.0.1:3001/admin/login \
  -H 'Host: crm.proconsulting.uk' \
  -H 'X-Forwarded-Host: crm.proconsulting.uk' \
  -H 'X-Forwarded-Proto: https'
```

Expected: 200 login page, private/no-store headers. Do not log in over loopback HTTP from a remote browser. Keep `ENABLE_BACKGROUND_WORKER` and `ENABLE_SCHEDULED_PUBLISHING` unset during the initial CRM trial. Due-task reminder activation, health and crash recovery are documented separately in `docs/IN-APP-REMINDERS.md`. Worker opt-ins are environment variables on the **PM2 invocation**, not automatically taken from `.env` when the ecosystem file is evaluated. Scheduling a post stores it but will not publish automatically until the dedicated publisher is deliberately enabled after rollout gates.

## 6. TLS bootstrap: HTTP serves only certificate challenges

Install **only** the bootstrap vhost first. It returns 503 for login and all other application paths. Inspect any existing `crm` vhost first; do not enable duplicate server names. Back up the active target before replacing it on an existing installation.

```bash
sudo install -d -m 755 /var/www/letsencrypt/.well-known/acme-challenge
sudo install -d -m 755 /etc/nginx/snippets /etc/nginx/sites-available /etc/nginx/sites-enabled
sudo install -m 644 deploy/nginx/snippets/proconsulting-crm-proxy.conf /etc/nginx/snippets/proconsulting-crm-proxy.conf
sudo install -m 644 deploy/nginx/crm.proconsulting.uk.bootstrap.conf /etc/nginx/sites-available/crm.proconsulting.uk.conf
# First installation only; if the link exists, inspect it instead of overwriting it.
sudo ln -s /etc/nginx/sites-available/crm.proconsulting.uk.conf /etc/nginx/sites-enabled/crm.proconsulting.uk.conf
sudo nginx -t
sudo systemctl reload nginx
```

Confirm `/etc/nginx/nginx.conf` includes `sites-enabled/*` inside its `http` block. On systems using `conf.d` instead, install one active `.conf` there; never enable a second copy. Test a challenge from outside the VPS:

```bash
printf 'crm-acme-check\n' | sudo tee /var/www/letsencrypt/.well-known/acme-challenge/crm-check >/dev/null
curl --fail http://crm.proconsulting.uk/.well-known/acme-challenge/crm-check
sudo rm /var/www/letsencrypt/.well-known/acme-challenge/crm-check
sudo certbot certonly --webroot -w /var/www/letsencrypt \
  --cert-name crm.proconsulting.uk -d crm.proconsulting.uk
```

Answer Certbot's registration/contact prompts. If CAA, DNS, CDN, firewall, IPv6, or port ownership prevents issuance, fix that first; login stays unavailable during bootstrap. No credentials are forwarded over HTTP.

## 7. Enable final HTTPS routing and renewals

Only after the certificate files exist:

```bash
sudo install -m 644 deploy/nginx/crm.proconsulting.uk.conf /etc/nginx/sites-available/crm.proconsulting.uk.conf
sudo nginx -t
sudo systemctl reload nginx
curl -I http://crm.proconsulting.uk/admin/login
curl -I https://crm.proconsulting.uk/admin/login
```

Expected: HTTP 308 to the fixed CRM HTTPS host; HTTPS 200 login, correct trusted certificate, noindex/nosniff/frame headers. The final vhost proxies `/admin`, `/admin/*` (including React Router `.data` requests), `/admin.data`, `/__manifest` for lazy route discovery, the repository logo and build assets, rejects other routes, allows 25 MB multipart requests, and rate-limits login POST and `.data` actions. App-level image/document limits remain 5/20 MB. Do not strip `/admin` with a trailing-URI `proxy_pass` rewrite.

Webroot renewal leaves routing intact. Install a root-owned deploy hook and test renewal:

```bash
sudo install -d -m 755 /etc/letsencrypt/renewal-hooks/deploy
printf '#!/bin/sh\n/usr/sbin/nginx -t && /bin/systemctl reload nginx\n' | sudo tee /etc/letsencrypt/renewal-hooks/deploy/proconsulting-nginx >/dev/null
sudo chmod 755 /etc/letsencrypt/renewal-hooks/deploy/proconsulting-nginx
sudo certbot renew --cert-name crm.proconsulting.uk --dry-run
sudo systemctl enable --now certbot.timer
sudo systemctl list-timers certbot.timer
```

For a different Certbot package/snap, use its installed renewal scheduler instead of adding a duplicate. Confirm the hook's executable paths with `command -v nginx` and `command -v systemctl` on that VPS. Reload Nginx after a successful certificate renewal. Monitor renewal errors and expiry.

## 8. Reboot persistence and first-day acceptance

As the same deployment user:

```bash
pm2 startup systemd
# Execute the exact sudo command PM2 prints, with this user's home and Node PATH.
pm2 save
```

`pm2 save` saves all processes owned by this PM2 user; inspect `pm2 status` first. Keep existing public website processes intact. After a controlled reboot verify the generated `pm2-USER` systemd service, `pm2 status`, loopback bindings and HTTPS. When upgrading Node, regenerate the startup unit to use the new binary.

Before admitting staff, verify in a browser:

- `/` redirects to `/admin`, anonymous `/admin/leads` redirects to login, unrelated CRM public URLs return 404, `/robots.txt` disallows indexing.
- Owner can sign in and sign out; cookie is Secure, HttpOnly, host-only, SameSite=Strict. Bad credentials fail without exposing secrets; invalid cross-origin mutation is rejected.
- A counselor can access assigned synthetic leads only, record a status/note/follow-up, and cannot publish content or promote staff. Owner can assign those synthetic leads. Remove synthetic data through approved operator tools after checks.
- Media starts private; editor can upload/preview; publisher explicitly changes visibility. A public image URL needs the accepted app build on the **public website process** too. Starting the CRM alone cannot add `/media/:id` to the old public release. Do not rewrite public-host URLs to the CRM or expose a private bucket to bypass that gate.
- Check existing `proconsulting.uk` and `appwrite.proconsulting.uk` still work. Before any later public website update, verify public intake persists a synthetic submission to Appwrite and existing Ghost article routes/media remain intact.

Record the exact commit, checks and remaining gaps in the context vault. Reminder source fields and private worker health are provisioned and feature-tested; the VPS reminder runner is still disabled. Current development code includes authoring/revisions, verified local cases, calendar, private documents and staff access, staged reporting and opt-in reminders; inspect the feature ledger for acceptance, not just build success. Managers currently have organization-wide CRM scope. Email/WhatsApp/SMS providers and Ghost cutover remain separate work. Keep `BLOG_PROVIDER=ghost` and real imported drafts private.

## 9. Updates, rollback and troubleshooting

For an accepted CRM update: record the current commit, fetch/review the next commit in a clean checkout, run `npm ci`, typecheck/tests/build, then `pm2 restart proconsulting-crm --update-env`. Test HTTPS and staff workflows again. A shared in-place build can briefly mismatch assets during deployment; use versioned release directories and an atomic current symlink for a later zero-downtime rollout. Do not promise zero downtime from this first-day process.

For immediate containment use `pm2 stop proconsulting-crm` or the certificate-only bootstrap (503). To revert code in a clean dedicated checkout, check out the **recorded previous working CRM commit**, `npm ci`, rebuild, and restart that CRM process. The tag `rollback/main-2026-10-29-407977c` preserves the old website baseline; it predates this CRM and is not a working CRM rollback release. Preserve current Appwrite leads/files: do not restore an old database over new submissions. Restore only the CRM vhost backup, test `nginx -t`, and reload; do not replace other hosts. Keep Ghost and its assets until CMS-04 is accepted.

| Symptom | Check |
| --- | --- |
| Port 80/443 already in use | Existing edge/container owns listeners; integrate routing there |
| ACME 404/time-out | DNS A/AAAA, CDN rules, firewall, challenge webroot, active vhost |
| `nginx -t` certificate error | Final file enabled before issuance, wrong cert name/path; restore bootstrap |
| 502 | `pm2 logs`, build exists, cwd, port 3001 listening on host loopback |
| Redirect loop or mutation 403 | Exact DASHBOARD_URL; Host, X-Forwarded-Host and X-Forwarded-Proto preserved; HTTPS at edge |
| Login fails/503 | Runtime `sessions.write`, private staff profile, active role, owner password, endpoint/project and API key |
| Upload 413 | Nginx 25M request limit; app 5/20 MB limit and supported signature/type |
| Upload 503 | File read/write scopes, private bucket readiness, Appwrite storage/scanner logs; never disable antivirus to hide a failure |
| Image 404 | Private visibility, missing metadata, or public website still on its old build |
| Record remains locked | Stop competing writers and follow documented lock/audit reconciliation; do not blindly delete locks |
| Server works until reboot | PM2 startup unit/user/PATH and saved process list |

Review application and proxy logs without storing credentials/applicant content. Set log rotation/retention and backup monitoring before real applicant use. No actual `nginx -t`, certificate issuance, VPS smoke test or reboot has been run on the target server as part of writing this guide.

## References

Routing and headers follow the [Nginx proxy module](https://nginx.org/en/docs/http/ngx_http_proxy_module.html) and [core request-size/location directives](https://nginx.org/en/docs/http/ngx_http_core_module.html). Certificate issuance/renewal follows the [Certbot webroot and renewal guide](https://eff-certbot.readthedocs.io/en/stable/using.html). Process persistence follows [PM2 startup documentation](https://pm2.keymetrics.io/docs/usage/startup/).

## Planned email delivery: Resend

Resend is the selected application email provider. Before COMMS-01 activation, verify the sender domain/DNS in Resend, confirm sender/reply-to addresses, configure server-only API and webhook secrets, and test the durable outbox, retries and signed delivery/bounce/complaint webhooks. Proposed configuration names: `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `RESEND_REPLY_TO_EMAIL`, `RESEND_WEBHOOK_SECRET`; runtime does not consume these yet. Do not enable email merely by adding environment variables. Appwrite authentication email setup remains a separate operator configuration. See the email-provider decision in the implementation plan.

## Private client documents

Follow `docs/PRIVATE-DOCUMENTS.md` before accepting document uploads on the VPS. Provision the three additive metadata attributes, make the trusted ClamAV Unix socket available to the CRM service, and run the actual scanner, private storage and proxy acceptance checks. The runtime variable is `CRM_CLAMD_SOCKET`. The existing Nginx 25 MiB body limit allows the app's 20 MB file limit and multipart overhead.

## Team access

Follow `docs/STAFF-ACCESS.md` for handoff, session revocation and lock recovery. Provision the additive staff marker and role/active index, then verify the runtime key and perform live session checks with synthetic users in the release environment.

## Lead contact search

Follow `docs/CRM-LEAD-ENTRY.md` before releasing CRM-02 manual entry and contact search. Provision the two additive lead fields and indexes before either new app process writes leads. Backfill legacy search keys and verify public intake and staff search with synthetic records.

### Native staff workspace release

Install the matching CRM TLS certificate and use the current `deploy/nginx/crm.proconsulting.uk.conf` template. Its login limit covers `/admin/mobile/v1/session`. After `nginx -t` and release startup, check that an unauthenticated HTTPS GET to `/admin/mobile/v1/workspace` returns JSON HTTP 401 with `Cache-Control: private, no-store`. Use a test staff account on the preview device to verify scoped leads and follow-ups, then turn on airplane mode and check that the loaded snapshot remains visible during a failed refresh. Verify local sign-out clears it and restarting offline still renders native sign-in. Confirm the browser dashboard login and lead views still work before publishing the mobile preview.

#### Staff 1.0.5 workspace identity and cached views

The current mobile workspace response adds the staff ID and role under `viewer`. The service checks account and role again after preparing CRM records. An access change during the read must return a denial with no records. The content-only response carries the same viewer fields. No new table, permission grant or worker is required. Existing device queues remain independent of read-only caches.

Before a pilot, confirm that the candidate serves both `/admin/mobile/v1/workspace` and `/admin/mobile/v1/identity` to a designated test account. The native client uses the identity route for an earlier response without a viewer and on return from the background for regular staff. A restricted team manager keeps the separate team routes. Verify an unchanged account, reclassified account, expired login and intermittent network on non-customer data. Check sign-out with locked device storage and reopen. Finish any removal warning before another person uses the device. Check the prior app, code signing, update channels and recovery separately. See [paired examples](../docs/PAIRED-PREVIEW.md).

### Public enquiry release gate

Before moving public traffic to this build, preview and apply the additive leads schema with a setup key. Start the candidate website on a staging origin against the target Appwrite database. Run the verifier with the setup key and document read/write permissions. Replace the loopback origin with the candidate site's origin.

```sh
node scripts/setup-appwrite.mjs --only=leads
node scripts/setup-appwrite.mjs --only=leads --apply
node scripts/verify-appwrite.mjs --only=leads --intake-origin=http://127.0.0.1:3000
```

The verifier checks the schema, submits one synthetic enquiry through the real website route, confirms the normalized fields and attempts cleanup by its generated ID. Use a controlled candidate origin with no outbound workflows enabled. Do not switch public traffic if the check fails. If an acknowledgement times out, verify the generated synthetic record was removed before retrying. Run the existing contact backfill separately for historical records. Apply the 32,000-byte `/api/leads` proxy limit to the active public vhost and validate with `nginx -t`.

### Confirmed contact groups

Use the scoped leads setup above to provision the optional `contactGroup` attribute and index before staff use this workflow. Check create, link, pagination, unlink and counselor denial with synthetic enquiries. Existing enquiries start without a group and retain their original assignments and history. For an uncertain write, inspect the enquiry version, group and audit intent before clearing the affected lead and staff-access locks under the existing operator recovery procedure.

### Duplicate enquiry decisions

Apply the scoped leads setup for the optional duplicateOf and duplicatePriorStage attributes and duplicate_of index. Provision and verify runtime reads on tasks, cases, appointments, documents and consultations before accepting duplicate decisions. Dependency checks fail closed. Verify mark, restored stage, audit and access with synthetic enquiries. For an ambiguous decision, inspect the enquiry version and duplicate fields before recovering the relevant lead and staff-access locks.

From a confirmed contact group, open **Review duplicate** and check both enquiry summaries and any blockers before submitting. The archive action rechecks the pair and dependencies under lock. The preview uses the existing schema. **Compare linked work** compares dependency counts and flags assignment differences without changing either enquiry.

### Saved lead views

Apply scoped schema setup for leads and lead_views before rollout to create the priority index and private preset collection. Confirm combined stage and priority filters, staff isolation, save and remove in the release environment. Presets store only stage and priority.

### Counselor routing

Review and apply the scoped staff and leads schema setup before rollout. Routing requires routingAvailability and routingCapacity on staff and routedAt, routedCounselor and the routed_at index on leads. Existing counselor profiles remain paused until configured. Verify settings writes, rotation lookup, scoped workload counts and normal handoff permissions with the runtime key.

### Automatic website intake routing

Use scoped leads setup to apply the optional intakeRouting attribute and intake_routing index. Build the app with npm run build to produce the worker bundle. Set INTAKE_ROUTING_ACTOR_ID to the staff profile ID of an active manager authorized to own the audit trail. This ID is not a login credential. Confirm the runtime key can read staff and dependent records and write leads, activities and locks.

After accepting the worker with synthetic data, set ENABLE_INTAKE_ROUTING=true for the website process and export it before loading the PM2 ecosystem. Start only proconsulting-intake-routing with --only and --update-env. Restart the website process in its own deployment procedure when ready to mark new enquiries. The worker checks up to five pending rows per cycle, keeps unassigned work in the manager queue when capacity is unavailable, and reports counts without applicant details. To disable, remove the website flag and reload the website, then stop the worker. Existing pending entries stay visible to managers. Preview with isolated configuration before running --once because it processes real pending rows against its configured database.

### Team migration and classification

Apply the optional staff managerScope attribute, lead teamId attribute and team index, and private crm_teams collection before running the inventory. Create active teams only after reviewing the directory and their branch labels. Existing managers stay global until an administrator assigns a reviewed team and changes their scope.

Run `node scripts/classify-lead-teams.mjs` for aggregate counts of classifiable records, invalid team references, known owner/team mismatches and active manager scopes. Inventory can run while the app is live; counts are a bounded-page scan and can change during the run.

Keep the reviewed classification manifest outside Git with permissions limited to the operator. Use a JSON array of up to 100 entries, each containing exactly `leadId`, `teamId` and the reviewed numeric `version`. Use `node scripts/classify-lead-teams.mjs --manifest=/path/to/private.json` to preview. To apply, supply the administrator profile ID via `TEAM_MIGRATION_ACTOR_ID` and append `--apply`. A blocked preflight prevents every write. Apply rechecks each row under the lead and staff-access locks, advances its version and writes an audit intent. It preserves current assignments and will only fill an empty team. A rerun skips already applied rows. A batch stops on a blocked or uncertain write; earlier successes stay applied. Reconcile uncertain lead and staff-access locks before retrying.

Repeat the aggregate inventory after each batch. Review mismatches and intentionally leave ambiguous enquiries unclassified for global administrators. Do not change a manager to team scope before its team membership and target web access checks pass.

### Appointment reminders

Set `ENABLE_APPOINTMENT_REMINDERS=true` on the existing reminder worker after runtime acceptance. The worker creates one in-app reminder during the hour before a booked appointment starts, for its current assignee. Repeat cycles reuse the same notification. Cancelled, changed, reassigned or started appointments disappear from the inbox. The flag defaults off, and regular task reminders continue even if the appointment query fails.

### Case deadline reminders

Set `ENABLE_CASE_REMINDERS=true` on the existing reminder worker after runtime acceptance. The worker creates one in-app reminder per case version during the 24 hours before a deadline. Approved, refused, enrolled, and withdrawn cases are excluded. Reminders disappear once the deadline passes or the source changes. The flag defaults off and runs independently of appointment reminders.

### Resend email outbox

Use scoped `email_outbox` Appwrite setup and verify document permissions and the due index. The outbox stores private message payloads. Keep the worker disabled until a CRM producer, recipient rules, verified sender, and release acceptance are in place. Put `RESEND_API_KEY` in the worker environment and export `ENABLE_RESEND_OUTBOX=true` before loading the PM2 ecosystem when ready.

The worker retries with the original payload and idempotency key within 23 hours of the queue record's creation. Resend documents a 24-hour key lifetime. Expired or uncertain terminal items go to review. Reconcile in Resend before taking manual action. An accepted provider response indicates acceptance, not inbox delivery. Logs contain counts only. Stop the worker before recovering a stale worker lock.

Staff reminder email requires `ENABLE_STAFF_REMINDER_EMAIL=true` on both workers, comma-separated approved pilot Auth user IDs in `STAFF_REMINDER_EMAIL_IDS`, a verified sender in `RESEND_FROM`, and the HTTPS `DASHBOARD_URL`. The runtime Appwrite key needs user read access to check the verified address. The email worker additionally requires `ENABLE_RESEND_OUTBOX` and `RESEND_API_KEY`. Before rollout, verify the optional outbox `noticeId` attribute and add the optional Appwrite `staff.reminderEmail` string attribute (size 12, empty default). Wait for it to become available. Staff must turn email reminders on for themselves in Workspace setup; allowlist membership alone will never send mail. A confirmed opt-out prevents later sends of queued notices while disabled. An email already accepted by Resend cannot be recalled. If an update reports an unconfirmed result, follow the retained lock recovery procedure before retrying. Configure both workers consistently. To stop delivery, stop the email worker and remove the flags. Keep sending disabled until the verified sender, recipient opt-in and release acceptance are ready.

### Resend delivery events

Provision private email_events and the email_outbox provider index using scoped Appwrite setup. Keep ENABLE_RESEND_WEBHOOK off until release acceptance. Register the website HTTPS path /api/webhooks/resend for only email.delivered, email.bounced and email.complained, and configure RESEND_WEBHOOK_SECRET in the website runtime. Use a dedicated Resend project or account for CRM mail so unrelated provider IDs do not retry against this endpoint. A callback can arrive before the outbox records the provider ID; a 503 asks the provider to retry. The webhook stores matched events without copying raw webhook payloads. The email worker needs read access to email_events. Any matched bounce or complaint suppresses future staff reminder emails to that address. Operator reconciliation of suppression and a staff-visible delivery history remain separate work.

### Staff email pilot acceptance

Run `node --test tests/reminder-email-pilot.test.mjs` from the release checkout. It exercises reminder generation, the outbox, simulated Resend responses, signed callbacks and the admin dashboard with synthetic data.

1. Run `node scripts/check-email-pilot.mjs` with the Appwrite setup configuration for the release target. It checks collection privacy, attributes and indexes with metadata reads. Verify the scoped runtime keys separately. Use an isolated pilot staff account with a verified mailbox you control, enable email in Workspace setup and allowlist only that account.
2. Configure the provider sender and install the Resend webhook signing secret in the website runtime. Route the webhook on the website HTTPS host to the current website build. The CRM subdomain template serves the staff workspace and does not route this callback. A CRM-only deployment therefore needs a compatible website rollout before provider events can be verified.
3. Start only the intended workers from the ecosystem. The reminder producer is `proconsulting-worker` and the sender is `proconsulting-email`. Enable email delivery only after both agree on the sender, HTTPS CRM URL and pilot allowlist. Leave appointment and case reminder flags off for the initial task pilot.
4. Create a due follow-up on a synthetic enquiry assigned to the pilot account. Verify one in-app reminder, one email with a working inbox link, an accepted outbox item and a delivered event in Workspace setup → Email delivery. Verify a second worker cycle does not send the same reminder again. Turn the pilot account preference off and verify a fresh in-app reminder produces no email. Repeat with synthetic appointment and case records before enabling those producers more broadly.
5. If acceptance fails, stop `proconsulting-email` first, remove the email flags from the saved worker configuration and restart the reminder producer with email disabled. Leave the outbox and event ledger available for reconciliation. Check accepted or review items against Resend before restarting, especially if a send timed out. Keep the webhook active while reconciling in-flight events, or disable it when abandoning the pilot.

### Office expense register

Owner access only. Follow [PKR, CEO funds and marketing](FINANCE-PKR.md) before updating an existing service. This revision defaults to PKR. Verify the old currency, stored history, drafts and approved private schema before deployment. Finance stays with the owner role on both platforms. The ordinary administrator receives team activity only. An optional expense receipt can be attached after recording.

For an existing Finance installation use the scoped `npm run finance:funding-schema` and `npm run finance:marketing-schema` checks in that guide. The broader expenses setup below is for initial provisioning and can add several attributes.

```sh
node scripts/setup-appwrite.mjs --only=expenses
node scripts/setup-appwrite.mjs --only=expenses --apply
node scripts/verify-appwrite.mjs --only=expenses
```

Runtime access must allow expense document read/write. In a disposable target test an owner recording a synthetic PKR expense, retry the same submission, verify monthly totals and deny an ordinary admin/counselor. Verify both website and mobile access after the server rollout. The native owner must sign in again for the updated role claim used to display Finance. Server authorization always reads current staff access. Staff keeps the CEO report and funds register online only. Optional device summaries and unsubmitted expense drafts remain separate from online totals. To correct an entry, void it with a reason and record a replacement. Provision optional voidedAt, voidedBy and voidReason fields using scoped expenses setup first. Voided entries stay visible and are excluded from totals. If the void outcome is uncertain, reconcile the expense fields before releasing the retained expense/staff-access locks. Preserve the same form after an uncertain save to avoid duplicate entry.

The owner can download the selected month using **Export month CSV** in Finance. The export includes voided rows with status and reason. Test CSV escaping, refreshed owner access, and activities write access before release.

### Monthly office budgets

Run scoped `expense_budgets` setup and verification before enabling owner budget entry. Confirm private collection permissions. Runtime needs document read/write on that collection and activities write for budget change intents. A month can have one optional PKR spending target. The budget comparison subtracts active expenses. Only dated CEO funding and expenses determine actual funds left. Budget changes never prevent recording expenses. Verify stale-version rejection and a repeated save before release. An uncertain write retains budget/staff locks for operator reconciliation.

Optional expense payment details require payee (200), paymentMethod (30) and reference (100) string attributes. Run scoped expenses setup before release. Verify an older record and an entry with a supplier/payment reference in the web list and CSV.

### Office expense receipts

Apply scoped expenses schema setup and verify receiptFileId, receiptName, receiptMime, receiptChecksum and receiptScannedAt. Reuse the private crm-documents bucket and existing file read/write scope. Configure and verify the real ClamAV socket using the private-document runbook. Receipt upload accepts one PDF, PNG or JPEG up to 5 MB per expense. No replacement/deletion operation is exposed.

For an uncertain attachment, stop competing writers and inspect its pending Receipt attachment requested activity, file ID and expense receipt fields. Verify whether the private file and metadata match before completing or cleaning up the operation and recovering retained expense/staff locks. Do not blindly retry or remove a stored receipt.

The native Finance Receipt button opens the owner web receipt page in the system browser. Sign in there separately. A receipt is never downloaded into the offline workspace cache.

### Finance readiness command

From a release checkout containing the new checker, run `node scripts/check-finance.mjs` with temporary metadata read access. It checks expenses, budgets, activities, locks and private receipt bucket settings. On the VPS, add `--scanner` to send a synthetic clean PDF through the configured ClamAV socket. It creates no database records and saves no receipt files. Use the runtime key for authenticated application checks separately. A passing clean scan verifies scanner reachability and its clean verdict, while infected-file rejection still needs the documented scanner acceptance. The command exits nonzero for failed checks.

### Yearly expense review

The owner can open Yearly overview from Finance and compare all twelve months, active spending, monthly budget balances and category totals. Annual CSV contains monthly aggregates and entry counts, including void counts. It uses the existing private collections and the monthly 1,000-entry cap. Verify a budgeted month, an unbudgeted month and a voided expense before release. Native annual CSV opens the system browser and requires web owner sign-in. Reports reflect live reads.

### Native consultation acceptance

The native lead editor uses GET/POST `/admin/mobile/v1/consultations?id=<lead-id>`. History pages contain 25 entries. Deploy the API before publishing the native update; use the existing private consultations schema and runtime access. No new attributes or native modules are needed. Verify anonymous HTTP 401, counselor denial for another counselor’s lead, date validation, owner/unrestricted-manager counselor selection and web/native history parity. Restricted managers continue using web team workflows.

Retry the identical submission ID after a simulated lost acknowledgement and confirm only one record exists. The native panel locks uncertain drafts; if the app restarts or signs out, inspect web history before entering the same consultation again. History and drafts are online-only and excluded from offline snapshots. Physical-device, VPS and OTA acceptance are separate from local checks.

### Native consultation report acceptance

GET `/admin/mobile/v1/consultation-report` uses the existing web reporting service and indexes. Verify anonymous denial, owner/admin/unrestricted-manager access, and counselor/editor/team-restricted-manager denial. Compare combined destination/counselor/from/through results to web reports, including inclusive dates, empty matches and a second 25-record page. Mobile paging must retain applied filters until Apply resets to page one. Confirm enquiry drill-down reads the current authorized lead. No new schema or native module is required. The report is online-only and not stored in offline snapshots. Accept server/device behavior before publishing its OTA.

### Native follow-up lifecycle acceptance

GET/PATCH `/admin/mobile/v1/follow-up?id=<task-id>` uses existing private tasks, activities and locks. No new schema or native module. Verify counselor access requires both current task and lead ownership; deny transferred leads, unknown tasks, editorial roles and team-restricted managers. Test global manager access and parity with web Complete/Cancel/Reschedule, required outcome/reason, timezone validation and stale-version rejection. Snapshot API payloads remain compatible.

On the native preview, open a follow-up online, apply each action and verify current detail/version. Simulate a response lost after the task write: require Reload latest follow-up, inspect status/outcome and pending audit intent, and do not blindly submit another change. Offline persistence is cleared before sending the mutation; cache-removal failure prevents submission. Refresh after confirmed changes to save a current offline workspace. Verify background hiding, session expiry, sign-out and denial cleanup on a real device before OTA. These device and VPS checks remain pending.

### Retry-safe follow-up creation acceptance

Update web lead forms and the lead/mobile API together. Existing browser tabs with old forms must reload to obtain a submission ID. New native lead details expose `taskSubmissionId` and `canSchedule`; POST `/admin/mobile/v1/follow-ups?id=<lead-id>` accepts only submissionId/title/dueAt. Ownership always comes from the current lead and is checked under staff-access/lead locks. Existing private collections suffice; no schema setup required.

Verify required input/timezone/assignment, current access after handoff and identical retries across web/native producing one task and one creation audit. Simulate audit completion failure and recover with the same form. Reschedule or complete that task, then retry original creation: the current task must return without overwriting its changes. A changed payload with the old form must fail. Web validation errors must keep the hidden token and draft values after loader revalidation.

Unconfirmed task writes retain locks; stop the owning processes, inspect original audit/task identity and in-flight operations, then reconcile before targeted lock removal. Do not delete tasks or creation audits to make a retry pass. Native form retry is in memory only; after a restart/sign-out inspect history before opening a different form. Cache removal failure prevents native submission. No VPS, OTA or physical-device acceptance has been performed here.

### Native application progress

Accept paginated application reads and versioned stage/deadline PATCH updates; confirm other details/notes stay unchanged and counselors cannot access reassigned leads. Verify invalid stage/timezone, stale versions and reload after lost acknowledgements. Unconfirmed writes retain lead/staff-access locks for operator reconciliation. On a real device check hidden background drafts, session expiry and account switching before OTA. No new schema or native module is required; local component checks do not establish production/device acceptance.

### Native appointment outcome acceptance

GET `/admin/mobile/v1/appointments?page=...` and GET/PATCH `/admin/mobile/v1/appointment?id=...` use existing private collections; no schema changes. Accept anonymous denial, counselor current lead/appointment scope, stale versions, cancellation/no-show reasons, and rejection of completion/no-show before start. Confirm title, times, location and notes survive the update unchanged and are not writable through this API. Private notes are not returned. Closed appointments cannot be reopened here; creation/rescheduling remain on web.

Simulate lost acknowledgement, reload the latest status/version and reconcile pending audit intent. An unconfirmed write retains lead/staff-access/calendar locks: stop owning processes and inspect in-flight writes before targeted removal. Native clears saved workspace before writes and keeps this panel out of offline snapshots. Verify real-device background, expiry and account-switch behavior before OTA. No production or mobile delivery is implied by local tests.

### Native manual enquiry prerequisite — 29 November 2026

The native creation workflow requires GET/POST `/admin/mobile/v1/manual-lead` in the existing CRM deployment. It reuses web manual-entry storage, roles and indexes; no new schema or PM2/Nginx topology is needed. Deploy the matching tested server revision before a mobile release. Verify counsellor self-assignment, global management unassigned entry, validation and identical retry using disposable synthetic records in an approved environment; verify cleanup. Source acceptance does not prove VPS availability. Offline creation/process-death draft recovery are not implemented. No rollout was performed in MOB-34.

### Native saved views prerequisite

MOB-35 requires GET/POST `/admin/mobile/v1/lead-views` and stage/priority support on POST `/admin/mobile/v1/leads`. Reuses private lead_views storage and existing lead priority index; no new schema. Deploy matching server code before mobile release. The client rejects unsupported filtered responses rather than silently showing unfiltered pages. Verify private account isolation and filtered pagination in the approved release environment. No rollout performed.

### Native manager assignment prerequisite

MOB-36 requires GET/POST `/admin/mobile/v1/lead-assignment` and assignmentAvailable in lead responses. It shares existing lead/staff/calendar locks and updateLead handoff behavior. No schema changes. Deploy matching API before native publication. Verify role denial, stale versions, linked transfers and operator recovery in an approved environment; never retry an uncertain multi-record handoff blindly. No deployment was performed.

### Native confirmed-contact browsing prerequisite

MOB-38 requires GET `/admin/mobile/v1/contact-enquiries?id=...&page=...` plus linkedContactAvailable in lead responses. Reuses existing contactGroup schema and manager permissions. Deploy matching server before native publication; verify scope/projection and group-change rejection in an approved environment. No migration, schema provision or release performed.

### Follow-up snooze prerequisite

REMIND-02 requires the updated task mutation on web and mobile API. Native snoozeAvailable is returned by the updated follow-up API; older servers do not advertise the control. No schema changes. Existing reminder version/due validation rejects pre-snooze notifications automatically. Deploy matching CRM source before mobile publication; verify scoped snooze and reminder invalidation in the approved release environment. No rollout performed.

## Recurring follow-up release gate

Recurring follow-ups are default-off via `CRM_TASK_RECURRENCE_ENABLED`. Provision and verify the five optional task attributes before enabling; do not activate on the strength of source tests alone. Read [the recurrence contract and targeted recovery procedure](../docs/FOLLOW-UP-RECURRENCE-PLAN.md). Current checkpoint has not provisioned schema, deployed, activated workers or published a phone update.

## Overdue task escalation (release gated)

`ENABLE_TASK_ESCALATIONS=false` preserves ordinary assignee reminders. The new local schema definition adds optional `staff.overdueHours` and `notifications.escalationHours` strings (three characters each). Verify these and existing staff active query index before enabling. No setup or activation was performed by this feature checkpoint.

After an explicitly approved rollout, global management configures each responsible manager at Workspace setup or native More → Task escalation settings: zero/off, or 1–720 elapsed overdue hours. The directory uses the existing first-100-active-staff listing. Team-restricted managers are excluded. Enabling the flag does not start a worker; the existing background worker must separately be running. CRM and worker must share the same flag so inbox validation agrees with delivery. Deploy the compatible API before publishing native source.

Escalations remain internal in-app notifications. Resend remains the email provider, but escalation does not enqueue provider email. Ordinary assignee reminder email remains governed by its separate consent/outbox gates. Test one synthetic open task and configured recipient, exactly one escalation across retries, current-role/owner revocation, threshold changes, stale reminders and mark-read without task completion. Do not include customer records in release evidence. Lost notification acknowledgements deduplicate on retry. Unknown staff-setting writes retain the existing staff lock; stop its owners and reconcile the targeted setting before operator lock removal.

## Task type, priority and completion metadata (release gated)

Keep `CRM_TASK_DETAILS_ENABLED=false` until the optional `tasks.taskType` (40), `taskPriority` (20) and `completedAt` (40) string attributes are available and the matching CRM build is deployed. No index or historical backfill is required. Historical tasks display General / Normal and no invented completion timestamp. Classification is separate from lead priority; existing due-date ordering is preserved.

Once explicitly approved, enable on the CRM only after a synthetic create/edit/complete and recurring successor check. Classification edits require a reason and current version, invalidate stale task reminders, and preserve due date and recurrence anchor. Completion times are server-generated; recurring completion uses the first durable completion request timestamp. Unknown classification writes/audit finalization retain existing locks and need targeted operator reconciliation after owners stop. Native uses server capability/options; deploy API before compatible publication. Native cache stores task classification only with base task card fields, not outcomes or completion history. No schema setup, VPS rollout, APK/OTA publication or device tooling was performed by the source feature.

## Task delegation is not release-ready

Keep `CRM_TASK_DELEGATION_ENABLED=false`. The local schema defines four optional task binding strings (`delegatedFrom`, `delegatedTeam`, `delegatedBy`, `delegatedAt`); no setup was performed. Server lifecycle/API and web source are in progress; native controls and rendered acceptance remain pending. Do not enable on CRM or worker based on general tests alone. General lead permissions are unchanged; task-only grants require matching owner/team/current staff and Open status. Retained operation locks still require targeted reconciliation after owners stop. No deployment, worker activation, native tooling or phone publication is part of this checkpoint.

### Delegation source acceptance versus release

REMIND-06 shared/web/native source now has local synthetic acceptance (see `docs/TASK-DELEGATION-PLAN.md` and the session wall). Earlier in-progress release warnings remain historical; production readiness is still unproven. Keep `CRM_TASK_DELEGATION_ENABLED=false` until the four optional task fields are provisioned and matching API/native/worker releases pass scoped acceptance. Never enable only the worker or ship an older contact-caching client as the accepted delegation client. No schema, VPS, worker, device or OTA changes were performed.

### Configurable task reminder times (REMIND-07)

Source adds optional `tasks.reminderOffsets` (string, 16) and `notifications.reminderOffset` (string, 4); neither is provisioned by source edits. `CRM_TASK_REMINDER_OFFSETS_ENABLED` defaults off and must match across API and worker after coordinated acceptance. New native controls are advertised only by the updated API. Existing due-only reminder IDs and actual-due escalation remain unchanged. Advance notices are in-app only; existing optional Resend due-reminder delivery remains separately gated. No sends, schema setup, worker activation or application deployment performed here. Do not enable an unfinished source feature; consult the session wall and `docs/TASK-REMINDER-OFFSETS-PLAN.md` first.

### Appointment reminder timing (REMIND-08)

Source adds optional `appointments.reminderOffsets` (string, 16), using the optional `notifications.reminderOffset` (string, 4) from task timing. No schema was provisioned. `CRM_APPOINTMENT_REMINDER_OFFSETS_ENABLED` defaults off; existing one-hour behavior and notification IDs remain unchanged while disabled. After coordinated schema/API/worker/native acceptance, enabled defaults are one day and one hour. Management can select per-appointment settings; ordinary staff retain existing booking/outcome/reschedule rights. The one-day notice is in-app only; existing optional one-hour Resend behavior stays separately gated. No provider setup, sends, worker activation, deployment, device acceptance or publication occurred here.

Reminder setting writes revalidate current staff under locks. Unknown writes or audit failures retain reconciliation state; reloading a client does not release retained locks. Use existing targeted lock recovery only after stopping lock owners and inspecting the appointment version and audit. Never retry as a fresh booking to bypass uncertainty.

### Selected application deadline reminders and review (REMIND-09)

Source adds optional `cases.reminderOffsets` (string, 32) and `cases.reminderReviewer` (string, 36), reusing the optional notification offset field. No fields were provisioned. `CRM_CASE_REMINDER_OFFSETS_ENABLED` defaults off; the existing `ENABLE_CASE_REMINDERS` worker gate remains required. Keep both runtime capability and schema rollout coordinated across API/worker/native acceptance. No worker activation or release performed here.

Enabled settings allow management to select one-day, three-day and week notices and explicitly nominate one active global manager/owner/admin. No default management broadcast and no access grant. Restricted manager nomination remains unsupported. The roster is bounded to the first 100 active staff plus an eligible current selection. Inactive/revoked recipients and stale source/version/settings are suppressed on read. New advance/reviewer notices are in-app only; existing optional one-day owner Resend delivery stays separately gated. No provider sends performed by this work.

The worker scans at most seven days. Before deadline, bounded catch-up may create each configured eligible notice once; after deadline these notices are hidden. Unknown settings writes or audit completion failures retain reconciliation state. Reloading does not release a server lock: use targeted operator reconciliation after stopping lock owners, then inspect current case version, reminder fields and audit before any retry. Device, APK/OTA and VPS acceptance remain deferred.

### Durable native pending notes (MOB-39)

The server source now includes `staffId` in mobile sign-in and authenticated GET `/admin/mobile/v1/identity` returning current staff ID/role. No database schema or environment setting is added. Publish matching API source before a future mobile update; older cached sessions must sign in again to enable queueing. Legacy clients ignore the extra field. No VPS/OTA/APK deployment performed here.

Native pending notes use installed SecureStore, separate from disposable workspace snapshots. Up to five immutable notes are retained per account/origin; ordinary workspace clearing and sign-out do not erase them. Same-account sign-in restores access after expiry. Device loss, uninstall or inaccessible secure storage is not a backup/recovery guarantee. Sync uses existing idempotent note submission and current permissions; unknown delivery keeps the original ID. Global identity denial signs out locally, while per-enquiry denial/conflict requires review. No background worker or provider integration is involved.

Only an online-loaded enquiry form can create queued work in this source feature. Cold-offline saved-enquiry creation is still pending. Native type/runtime configuration is unchanged; compatible publication still requires separately approved handset acceptance and matching release verification.


## Native private uploads: future runtime 1.0.5 gate

The native source now uses SDK58 DocumentPicker and FileSystem. Its app/runtime is 1.0.5, Android version code6 and iOS build6. This is source configuration, not a built or installed release. The recorded1.0.4 binary lacks these modules: do not override the runtime to send this source to it by OTA. A future signed1.0.5 binary and real install, provider selection, cleanup, expiry/background and compatible-update/rollback tests are required. Publication and device tooling remain deferred.

Before any release, deploy the matching optional upload capability and authenticated bounded `document-upload` API, then verify private bucket, actual ClamAV daemon and proxy limits using the existing private-document runbook. Uploads retain a scoped immutable submission ID; completed same-payload retries confirm the existing record. Unresolved intents stop for administrator reconciliation and must never be worked around with automatic new submissions. Native temporary copies are sandbox cache files, separate from encrypted offline snapshots and notes; original user files are retained. Native download/export remains unfinished. Dependency advisories discovered during install also need the recorded remediation before release.


### Shared contact master rollout gate (CRM-04)

Source introduces private `contact_profiles`, keyed by existing confirmed contactGroup, with name/email/phone/version/updatedBy. `CRM_CONTACT_MASTER_ENABLED` remains default-off. Before enabling, review additive setup with `npm run appwrite:plan -- --only=contact_profiles`, apply through the normal authorized operator procedure, and verify empty collection/document permissions and narrow runtime access. No setup was applied during source work.

Deploy matched web/mobile API source before enabling native capability. Existing linked contact reads remain compatible while disabled. Global management only; no counselor or restricted-manager grant. Shared corrections preserve original enquiry records, contact consent and message recipient behavior. They do not silently change search keys or send messages.

Writes lock anchor lead, staff access and contact group. An uncertain audit/persistence outcome retains those locks. Stop their owners, inspect master version and private audit record, reconcile the requested correction, then remove only the verified locks using existing targeted recovery guidance. Do not blind-retry or remove locks from active processes. Test create/version conflict, relinking, deactivation and synthetic audit/write failures before rollout. Source tests and Git checkpoints are not production acceptance.


### Native expense receipts (MOB-44 source)

Native receipt metadata, upload and private binary download reuse the owner-only expense service and scanner. Matched server/mobile source is required; older servers retain the secure-browser handoff. Only scanned PDF/JPEG/PNG up to 5 MiB are accepted. Upload submissions bind the actor, expense and immutable file fingerprint; an unresolved write retains expense/staff locks. Stop lock owners and reconcile the private activity, expense metadata and storage before targeted lock removal or another submission. No automatic retry with a new submission or public file URLs.

Verify configured scanner and owner access before rollout; exercise synthetic upload, retry, denied access and download on the target host. Native viewer, actual phone and OTA acceptance are separate gates. No infrastructure or deployment was changed by this source work.


### Internal note corrections (CRM-08 source)

Corrections append private activity revisions and preserve original notes. Each note supports at most 100 corrections; history uses ten bounded multi-ID queries and rejects malformed, missing-intermediate or incomplete results. Existing activity collection and permissions are reused. Ambiguous correction writes retain lead/staff/note locks; stop lock owners and reconcile activity records before targeted lock recovery. Verify matched web/mobile versions, access changes, target performance and actual device behavior before rollout. Synthetic target query records were removed. No deployment performed.

### Counselor self-claim (source only)

`CRM_LEAD_CLAIM_ENABLED` defaults off. Before enabling, verify the target Appwrite query and indexes for owner, team and active stage, including null and empty team values and the counselor’s team. Verify current-role and team isolation, concurrent automatic routing and two-counselor claims with synthetic data on the target system. Deploy matching server and mobile versions before mobile acceptance. If an audit or assignment acknowledgement is uncertain, retain the operation locks and reconcile the lead and audit record before targeted operator recovery. Do not assume source verification means this feature is deployed.

### Duplicate consultation reconciliation (local source)

`CRM_DUPLICATE_CONSULTATION_MOVE_ENABLED` defaults off. The manager-only review moves one consultation at a time between confirmed duplicate enquiries with the same counselor and team; it preserves reporting attribution and historical enquiry activity. Do not enable until source acceptance and target synthetic scope, concurrency, audit and report checks pass. An uncertain audit or move retains operation locks; reconcile both the consultation and audit before targeted lock recovery. This does not execute a full enquiry merge.

### Duplicate application reconciliation (local source)

`CRM_DUPLICATE_APPLICATION_MOVE_ENABLED` defaults off. The manager-only review moves individual applications between confirmed duplicate enquiries with the same counselor and team. Each move increments the application version, invalidating older notices and edits; application details and historical activity remain intact. Before release, verify target synthetic access, concurrency, reminder-worker regeneration and recovery. Reconcile the application and audit before targeted lock recovery after an uncertain write. Full duplicate merging remains unfinished.

### Duplicate appointment reconciliation (local source)

`CRM_DUPLICATE_APPOINTMENT_MOVE_ENABLED` defaults off. A manager may move an individual appointment between confirmed duplicate enquiries with the same counselor and team; the existing time, owner and reservation stay unchanged, and the version changes to invalidate old notices. Verify target synthetic scope, booking concurrency, reminders and recovery before enabling. An uncertain transfer or audit retains both enquiry locks, the staff lock and the global appointment calendar lock; reconcile the appointment and audit before targeted lock recovery. Full duplicate merging remains unfinished.

### Duplicate private-document reconciliation (local source)

`CRM_DUPLICATE_DOCUMENT_MOVE_ENABLED` defaults off. The manager-only review changes the enquiry link and increments the document review version; it does not alter stored files, scan metadata, or review details. Both enquiries must have the same counselor and team. Ensure the optional document review version attribute is provisioned and verify synthetic target access, review/move contention, scanning and recovery before enabling. An uncertain write retains both enquiry locks and the staff lock; reconcile the document and audit before targeted recovery. Legacy unscanned documents still require scanned replacement before download. Full duplicate merge remains unfinished.

### Duplicate reference reconciliation (local source)

`CRM_DUPLICATE_REFERENCE_MOVE_ENABLED` defaults off. Managers can repoint an archived reference from a source enquiry to the retained enquiry only when all three match in contact, service, destination, counselor and team. Each record and its history stays intact; the reference version changes. Verify target synthetic role, query, version, cycle and recovery behavior before enabling. Uncertain writes retain three enquiry locks and the staff lock until targeted reconciliation. Full duplicate merging remains unfinished.

### Duplicate next-follow-up reconciliation (local source)

`CRM_DUPLICATE_FOLLOWUP_DATE_ENABLED` defaults off. A manager explicitly chooses the source or retained enquiry's existing date. The retained record is updated first when needed, then the source date is cleared; follow-up tasks remain separate. An interrupted or uncertain operation can leave both dates populated or partially reconciled. Both enquiry locks and the staff lock remain held after a partial/uncertain write: inspect both versions, dates and the audit before targeted recovery. Verify target synthetic access, interleaving and recovery before enabling. This is not a complete duplicate merge.

### Duplicate field comparison and priority (local source)

`CRM_DUPLICATE_FIELD_REVIEW_ENABLED` defaults off. Managers can compare original enquiry identity, stage, priority and attribution, then explicitly select which priority to retain. Contact details, consent, source attribution and stages are not overwritten; use the shared-contact correction workflow for contact updates. Verify target synthetic access, stale writes and recovery before enabling. Uncertain writes retain both enquiry locks and the staff lock until targeted reconciliation. This does not complete the duplicate merge.

### Native duplicate review and archive (local source)

`CRM_MOBILE_DUPLICATE_REVIEW_ENABLED` defaults off. With matching server and native releases, management can compare two confirmed linked enquiries and archive only after shared dependency/version checks pass. Mobile preview omits contact details and raw enquiry content; linked-record transfers remain web workflows. An uncertain archive is frozen for administrator reconciliation. Verify target scope, dependency blocking, offline/background behavior and recovery before enabling or publishing a compatible mobile update. Full duplicate merge remains unfinished.

### Native duplicate follow-up movement (source in progress)

`CRM_MOBILE_DUPLICATE_TASK_MOVE_ENABLED` and `CRM_MOBILE_DUPLICATE_REVIEW_ENABLED` both default off. With matching server/native releases, management can page through eligible open follow-ups and move one using the existing duplicate task audit and scope checks. Other unresolved linked work may block movement. Verify synthetic target access, paging, stale versions, offline/background recovery and matched releases before enabling. An uncertain move retains the same locks and requires administrator reconciliation; this does not enable automatic merge.

### Native duplicate priority and date decisions (source in progress)

`CRM_MOBILE_DUPLICATE_FIELDS_ENABLED` and `CRM_MOBILE_DUPLICATE_REVIEW_ENABLED` default off. Priority and date controls also require their respective shared web reconciliation flags. The mobile preview projects only the priority/date values needed for the decision; existing contact details and original enquiry contents are not exposed through this addition. The shared services enforce explicit choice, versions, scope, audit and partial-write recovery. Verify synthetic target behavior and matched server/native releases before enabling; uncertain changes require administrator reconciliation. Full merge remains unfinished.

### Native duplicate linked-record moves (source in progress)

`CRM_MOBILE_DUPLICATE_LINKED_MOVE_ENABLED` and `CRM_MOBILE_DUPLICATE_REVIEW_ENABLED` default off. Each consultation, application, appointment, document or archived-reference control also requires its existing shared web move flag. Native projects only the metadata needed to identify an item; file IDs, checksums, private notes and raw enquiry data are excluded. Shared services enforce scope, versions, locks, auditing and recovery. Before enabling, verify synthetic target permissions, pagination, each enabled kind, scanner/calendar dependencies, background behavior and matched server/native releases. Uncertain moves require administrator reconciliation; appointment moves can retain the global calendar lock. This is not an automatic merge.

### First-contact tasks (source in progress)

`ENABLE_FIRST_CONTACT_TASKS` defaults off. Before enabling, provision and verify the optional `leads.firstContactState` string attribute and its index with the standard scoped setup procedure, and accept the worker using isolated synthetic data. New public and manual enquiries then receive a pending marker; older leads are not backfilled. The existing intake worker can run this feature with or without automatic routing and requires the configured active management audit actor. `FIRST_CONTACT_DELAY_MINUTES` is elapsed time from enquiry creation, not a working-hours SLA. An assigned enquiry receives one deterministic generated task; an unassigned enquiry waits, and an enquiry advanced before generation is marked skipped. Existing manually created tasks do not automatically suppress the generated task. An ambiguous task/audit/marker outcome retains the lead and staff locks; stop the worker and reconcile the identified task, audit and marker before targeted lock recovery. No worker, schema or production activation was performed here.

First-response working-hours escalation is **incomplete and must remain disabled**. Source includes a default-off `CRM_FIRST_RESPONSE_ESCALATION_ENABLED` setting gate and an optional staff `firstResponsePolicy` attribute in the schema definition, and gated web controls, plus staged worker, web inbox and mobile settings code. Connected concurrency, rendered mobile and target checks are still incomplete. Do not enable the flag or apply the attribute for this unfinished feature as a release step; complete source and target acceptance first.

First-response source now declares a private `first_response_progress` collection for bounded long-schedule calculation. It has not been provisioned or accepted on the target. The worker and inbox changes must be released together only after progress-write failure/restart, access, target schema and rendered client checks pass. Keep `CRM_FIRST_RESPONSE_ESCALATION_ENABLED` disabled until then.

For an uncertain `first_response_progress` write, the staged worker retains the affected lead and staff locks. Recovery requires an authorized operator to stop the relevant worker and writers, ensure the remote write is no longer in flight, inspect the exact progress record and its lead/version/recipient/policy binding, and reconcile the record before releasing only those locks. Never release a lock while an earlier write could still complete. This procedure and schema remain unverified on the target.

Structured contact-attempt logging is staged behind `CRM_CONTACT_LOG_ENABLED`, which defaults to off. It reuses private activity records and must be released with a matching native client only after target access, retry and rendered/device checks. Logging a contact attempt does not automatically change stages, send messages or update first-response reporting.

The staged first-connected projection requires both `CRM_CONTACT_LOG_ENABLED` and `CRM_FIRST_CONNECTED_PROJECTION_ENABLED` and optional `firstConnectedAt` and `firstConnectedEvent` lead attributes. Keep the projection disabled until schema, recovery and target checks pass. The timestamp is when the first successful contact was recorded after projection was enabled; absent values do not prove that older enquiries were never contacted. An uncertain event/projection write retains the lead and staff locks; stop writers, ensure remote writes cannot complete late, inspect the event and lead pair, reconcile, and release only verified locks. This procedure has not been verified on the target.

With the staged first-connected projection enabled, the no-first-contact list additionally queries both connection attributes for empty or null values, and reports classify explicit connections, unknown history and malformed evidence. The source schema now declares indexes for both attributes. Apply and validate the exact queries, indexes, scoped reports and recovery against the target before enabling; missing values include legacy unknowns and must not be treated as proof of no contact.

### Native article metadata editing (staged)

`CRM_MOBILE_ARTICLE_METADATA_ENABLED` defaults off. The matching mobile editor changes title, excerpt, author and SEO fields only; it preserves the body, URL, media and publication status. Enable only after the matching server and mobile source pass target and device acceptance. On an uncertain save, stop relevant writers, wait for any in-flight write to finish, and inspect the article version, revision and audit intent before reconciling and releasing only the affected article and shared staff-access locks. A retained staff lock may block other staff-protected writes. Do not blindly retry or remove locks. No deployment or device acceptance is implied by source tests.

### Native article publication (staged)

`CRM_MOBILE_ARTICLE_PUBLICATION_ENABLED` defaults off and requires matching mobile and server releases. Only an active publisher, administrator or owner may publish, schedule, withdraw or archive. An active editor can submit a nonempty draft for private review using `POST /admin/mobile/v1/article-review?id=…` with just its current version. The server rechecks staff access, draft status and content under the write locks. The review request cannot supply a replacement body, status or time. Check a role downgrade, repeated submission and a stale version with synthetic records before making the option available to staff. The server checks article version and content, requires an explicit future timezone-bearing schedule, and preserves the body and URL. Before enabling, verify synthetic transitions and schedule behavior on the target and confirm the public provider/cutover separately; changing Appwrite status does not itself migrate Ghost. An unconfirmed result retains article and staff-access locks: stop writers, wait for in-flight operations, inspect the article, revision and audit, then reconcile before targeted lock removal. No target rollout, device or publication acceptance is implied.

### Native article text additions (staged)

`CRM_MOBILE_ARTICLE_APPEND_ENABLED` defaults off. Matching mobile and server releases allow authorized staff to append a heading and plain-text paragraphs while retaining existing rich article content. Only a publisher, administrator or owner may change a scheduled or published article. A version conflict requires reloading; an uncertain result retains article and staff-access locks. Stop writers, wait for in-flight writes, and reconcile the article, revision and audit before removing only the affected locks. Check target size limits, draft lifecycle and synthetic role/conflict cases before enabling. This is append-only; full editing and article creation are separate unfinished workflows. Ghost cutover is not implied.

### Native article draft creation (staged)

`CRM_MOBILE_ARTICLE_CREATE_ENABLED` defaults off. Authorized content staff can create a draft with a title, fixed section/slug and optional plain-text paragraphs. Before enabling, verify the posts collection has its unique section/slug index and test the matching server/mobile versions against synthetic data. The service uses a stable form identity, a shared creation lock and audit intent. If a response is uncertain, stop writers and wait for in-flight operations; inspect the intended article identity and audit before reconciling and releasing the retained creation and staff-access locks. Do not create a replacement blindly. This does not publish the draft or change Ghost delivery; target, lifecycle and device acceptance remain pending.

### Native article revision history (staged)

`CRM_MOBILE_ARTICLE_REVISIONS_ENABLED` defaults off. Matching mobile and server source can list and preview bounded sanitized revisions and restore article content while retaining its current URL and publication settings. Confirm revision query/index support and permissions on the target using synthetic articles before enabling. Published or scheduled articles require publisher access; restoring an empty body to those states is rejected. On an uncertain restore, stop writers and wait for in-flight operations, inspect the article version, revision snapshot and audit intent, then reconcile before targeted removal of article and staff-access locks. Preview simplifies formatting and is not a lossless representation. No target, device or provider cutover acceptance is implied.

### Native article cover selection (staged)

`CRM_MOBILE_ARTICLE_COVER_ENABLED` defaults off. Matching server/mobile source can select an already-public media-library image as an article cover; native upload and visibility changes are not included. Before enabling, verify the public HTTPS website origin, media query/index support, image visibility and matching target permissions with synthetic data. The write locks the article, selected media and staff access, rechecks current image visibility and article version, and snapshots/audits the change. For an uncertain result, stop writers, wait for in-flight writes and inspect article, image, revision and audit before targeted removal of all affected locks. A previously public image can later be made private, so existing cover links may cease to display. No target/device acceptance or Ghost cutover is implied.

### Native article media upload (staged)

`CRM_MOBILE_ARTICLE_MEDIA_UPLOAD_ENABLED` defaults off. Matching server/mobile source uploads a JPEG, PNG or WebP of at most 5 MiB to private media storage with required alternative text; publication is a separate publisher-controlled web operation. Verify bucket permissions, multipart limits, image signatures and target recovery with synthetic files before enabling. A server-issued identity binds each upload; uncertain storage, metadata or audit outcomes retain its media and shared staff-access locks. Stop writers, wait for remote operations to finish, inspect the identified file, media record and pending audit, and reconcile before removing the affected locks. Never blindly retry an uncertain upload or delete a file with a possibly committed metadata reference. The native picker uses an isolated temporary copy; validate cleanup and background behavior on devices. No rollout or Ghost cutover is implied.

### Native article media library and visibility (staged)

`CRM_MOBILE_ARTICLE_MEDIA_LIBRARY_ENABLED` defaults off. Authorized content staff can list media metadata and explicitly download a private image preview to an isolated temporary device cache; active publishers, administrators and owners can change visibility. Before enabling, verify the media query/index, private bucket permissions, preview size/signature validation and device cleanup on background, sign-out and failure. Visibility changes check the expected state and current publisher access under media/staff locks and record an audit. If a response is uncertain, stop writers, wait for any in-flight operations, inspect the media record and audit, and reconcile before targeted release of the retained locks. Making an image private can break public article image links. No target/device acceptance or Ghost cutover is implied.

### Native article HTML source editing (staged)

`CRM_MOBILE_ARTICLE_BODY_ENABLED` defaults off. Matching mobile/server source provides a bounded HTML-source editor with basic markup buttons, sanitized preview and explicit acceptance when sanitization changes the stored or submitted markup. It is not a visual block editor; the preview simplifies formatting and truncated previews cannot be saved from the mobile screen. The server rechecks current role and article version, snapshots and audits before changing only the body, and rejects empty published/scheduled content. Before enabling, verify synthetic imported content, sanitization and target permissions. If a save is uncertain, stop writers, wait for in-flight operations, inspect article version, snapshot and audit, then reconcile before targeted release of retained article and staff-access locks. No production rollout, device acceptance or Ghost cutover is implied.

### Native visual text blocks (staged)

`CRM_MOBILE_ARTICLE_VISUAL_ENABLED` defaults off. The matching client edits supported text and formatting, lists, tables and media operations. Protected or unsupported blocks stay intact. Use the web editor for source corrections. `POST /admin/mobile/v1/article-visual-preview?id=…` checks the current version and one proposal, rechecks authority and returns a sanitized reading preview without writing a revision. Preview success grants no permission to save. The separate guarded save still needs a current version. Test the fallback against a server without preview capability and keep video operations behind their separate switch. The server derives block positions from the current stored article under a versioned lock, escapes replacement text, snapshots and audits the write, and retains article/staff locks on uncertain results. Verify mixed imported content, target compatibility and device lifecycle with synthetic articles before enabling. For uncertain saves, stop writers, wait for in-flight operations, inspect article, revision and audit, then reconcile before targeted lock removal. This is not a complete rich block editor and does not imply Ghost cutover.

The staged visual editor also permits editing text inside canonical bold, italic and link markup without changing those existing tags or link targets. Unsupported markup remains protected; adding/removing formatting or editing links still requires the HTML or web editor. Verify mixed formatted and imported articles on the target before enabling the visual capability.

The staged visual editor can apply bold, italic and HTTPS links to non-overlapping selected ranges in supported text fields. The server validates boundaries, rejects surrogate splits, overlapping ranges, nested links and unsafe URLs, and escapes text and link attributes. Existing formatting is retained; removing existing formatting, changing existing link destinations and editing complex blocks still require the HTML or web editor. Test text selection and keyboard behavior on devices before release.

The staged visual editor can remove a simple single-text bold, italic or link wrapper and replace a simple existing link destination with a validated HTTPS URL. Only wrappers the server can identify unambiguously are exposed; nested or multi-part wrappers remain protected for source/web editing. Verify representative imported markup and device selection/lifecycle before enabling.

The staged native visual editor can insert plain paragraphs, headings and quotes, delete editable text blocks, and swap an editable block with the nearest other editable block. Protected fragments stay in their existing slots and cannot be deleted through this control. Operations use the current article version, snapshots and audit; uncertain writes retain article/staff locks and require the existing reconciliation procedure. Native interaction, imported content and target behavior remain unverified.

The staged visual editor can insert an image block from the public media library. The server locks the article, chosen image and staff access, rechecks publication and alternative text, and inserts an escaped figure/caption while retaining other source fragments. The shared public-image selector is readable when either the cover or visual editing capability is enabled. An image can subsequently be made private, causing public links to stop working. Inserted image blocks are protected from visual deletion or movement until dedicated safe image controls are implemented. For uncertain insertion, reconcile article, image, revision and audit before releasing the three retained locks. No target/device acceptance or Ghost cutover is implied.

The staged visual editor recognizes only exact, simple first-party media figures for image description edits, replacement, deletion and swapping. Imported or noncanonical figures remain protected. Replacement rechecks public visibility under the article/media/staff locks; description edits and removal use the article/staff locks. Synthetic tests cover protected figures, withdrawn replacements and preservation. Device and target verification remain required before enabling.

The staged visual editor supports creating, editing, deleting and swapping canonical plain-text numbered and bulleted lists. Nested, formatted, attributed or noncanonical imported lists remain protected; each item is bounded and escaped. Test imported list variants and native editing/selection on devices before enabling. List writes use existing version, audit and uncertain-lock recovery rules.

The staged visual editor supports canonical plain tables with one header row, up to 10 columns and 30 data rows. Cells are bounded and escaped; tables with merged cells, formatting, attributes or noncanonical markup remain protected. The mobile editor retains an in-memory draft while backgrounded, but device lifecycle must be verified before release. Table writes use existing version, audit and uncertain-lock recovery; the bounded structure request supports the maximum table payload. No target/device acceptance or Ghost cutover is implied.

The staged visual editor can edit supported text runs inside canonical formatted list items while retaining the list and inline markup. Nested lists, noncanonical markup and unsupported elements remain protected. Verify mixed imported lists and device editing before enabling; version, audit and uncertain-lock recovery remain unchanged.

The staged visual editor can edit supported text runs in nested lists up to five levels and 100 items; deeper or unsupported nested markup stays protected. Matching mobile/server versions are required for the item-path representation. Verify imported nested lists and device editing before enabling the visual capability. Existing version, audit and uncertain-lock recovery procedures apply.

The staged visual editor can insert a sibling or child item into supported canonical nested lists. It preserves existing markup, rejects ambiguous list types and enforces five-level/100-item limits. Nested item deletion and reordering remain unfinished. Confirm matching server/mobile versions and test imported lists and device interactions before enabling; uncertain-write reconciliation remains unchanged.

The staged visual editor also supports deleting or swapping supported nested list items. Nested children move or are deleted with their parent, and the native confirmation explicitly warns about deletion. A list must retain at least one item; unsupported markup remains protected. Verify imported structures and device interactions before enabling. Existing version/audit/uncertain-lock recovery applies.

The staged visual editor also permits text changes inside supported formatted table cells, preserving existing cell and inline markup. Merged cells, unsupported elements, attributes and noncanonical structures remain protected. Verify imported table variants with matching server/mobile versions before enabling; existing version, audit and uncertain-lock recovery applies.

`CRM_MOBILE_ARTICLE_FILTER_ENABLED` defaults off. Matching mobile and server source supports filtering the article library by publication status and website section across paginated results. Before enabling, verify status-only, section-only and combined equality queries with updated-time and ID ordering against the target Appwrite version and its indexes, including pagination and current content-role access. The existing source indexes do not prove those query shapes work on the target; add and verify indexes if needed. The control is not a title search. No schema or production activation is implied by this source change.

`CRM_MOBILE_ARTICLE_SEARCH_ENABLED` defaults off. Matching native/server source searches article titles using Appwrite full-text search, optionally combined with the status and section filters. The source schema declares a `title_search` full-text index on `posts.title`; it has not been provisioned or validated by this change. Before enabling, apply the reviewed additive index through the operator's normal schema process, wait for it to become available, then verify title tokenization, Unicode, 3–100 character validation, pagination, ordering, combined filters and content-role revocation against the target Appwrite version. Results are live and full-text semantics are determined by Appwrite; this is not substring or body search. Coordinate server/native rollout and leave Ghost public delivery unchanged.

The staged native visual editor can move or delete rows in supported formatted tables while preserving surviving cell markup. A table must retain one row; unsupported and merged tables remain protected. Use matched server/native versions and verify source preservation, revision/audit records, access, stale versions and uncertain-write recovery on synthetic target articles before enabling visual editing. No device or target acceptance is implied.

The staged formatted-table controls can also insert a plain-text row after a selected row without rewriting existing markup. New cells may be empty; tabs and line breaks are not supported in this insertion workflow. Tables remain bounded to 30 body rows and 10 columns. Verify matching versions and preservation on the target before activating visual editing.

The staged visual editor projects supported empty inline formatting wrappers as editable text runs, including within supported lists and tables. Verify retained markup, safe link changes, empty-to-text transitions and permission/recovery behavior on synthetic target articles before enabling; complex or unsupported markup remains protected.

The staged mobile article filters also support an exact stored author name (after trimming input; case matching depends on the target database). Source declares a `posts.author` index; it has not been provisioned by this change. Before enabling `CRM_MOBILE_ARTICLE_FILTER_ENABLED`, verify author-only and combined title/status/section queries, ordering and pagination on the target, including the reviewed additive index if required. This filter does not resolve author profiles or normalize historical names.

`CRM_WEB_ARTICLE_DISCOVERY_ENABLED` defaults off. The staged web blog inventory supports paginated title search and status, section and exact stored-author filters using the same source-declared posts indexes as mobile discovery. Before enabling, provision reviewed indexes if needed and test Appwrite full-text semantics, author collation, combined filters, ordering, pagination, content-role revocation and no-cache responses on synthetic target articles. With the flag off, the original recent-100 inventory remains in use. No index provisioning, activation or Ghost cutover is implied.

`CRM_ARTICLE_DUPLICATE_ENABLED` defaults off. Matched web/mobile source can create a separate draft from a saved article, with a new title and slug; the source version and active role are rechecked, and published/scheduled sources require publishing permission. The body must already match the sanitizer; otherwise duplication is refused for manual source review. The copy retains content, excerpt, cover, SEO text, author, tags, image alternative text/caption and type/length-validated social sharing fields, but does not copy legacy identity, publication state or other metadata. Invalid or unsupported tag metadata is rejected for manual review. Copied legacy social image URLs are preserved as stored; public projection filters unsafe URLs. Before enabling, test role revocation, collision, version, sanitizer, permission, source preservation and failure recovery on synthetic records. An uncertain write retains `post:new`, source `post:<id>`, and `staff:access` locks: stop all relevant writers, ensure any remote request has completed, inspect the target draft and audit state, then release only the confirmed locks under the operator's existing reconciliation procedure. Do not retry blindly. No target or deployment change is implied.

`CRM_ARTICLE_TAGS_ENABLED` defaults off. Matched web/mobile source can add public tags or remove a selected tag using a versioned mutation. Existing tag entries and unrelated imported metadata are preserved; malformed tag metadata is rejected for review. Published or scheduled articles require publishing permission. Validate imported shapes, content-role revocation, stale versions, audit/revision behavior and concurrent writes on synthetic target records before enabling. An uncertain write retains the source post and `staff:access` locks; stop writers, ensure the remote request cannot complete late, inspect article version and audit, then release only confirmed locks under the existing reconciliation procedure. No deployment or Ghost cutover is implied.

`CRM_ARTICLE_FEATURED_ENABLED` defaults off. Matched web/mobile source can store an explicit featured setting with version, role, revision and audit protections; unset values remain unknown. New Ghost imports preserve explicit boolean or numeric 0/1 featured values; previously imported posts are not overwritten, so compare their source flags and editorial changes before manual reconciliation. With `BLOG_FEATURED_DISPLAY_ENABLED=true` and the Appwrite provider, explicitly featured published posts receive a label in the education and immigration listings; ordering remains chronological. The flag defaults off and Ghost output is unchanged. Before enabling, verify target role/concurrency and uncertain-write recovery plus web/native behavior on synthetic articles. An uncertain write retains post and staff-access locks; use the documented stop-writers, inspect and targeted-release procedure. No deployment or migration cutover is implied.

`CRM_ARTICLE_IMAGE_DETAILS_ENABLED` defaults off. Matched web/mobile source edits feature-image alternative text and captions with version, role, revision and audit protections. Cover selection replaces the prior caption; supported revision restores recover the earlier caption. `BLOG_IMAGE_CAPTION_DISPLAY_ENABLED` separately defaults off and displays bounded captions as plain text on Appwrite-backed article pages only; Ghost output is unchanged. Before activation, test imported metadata, both restore paths, public escaping, access, concurrency and uncertain-write recovery on synthetic target articles. Uncertain writes retain post and staff-access locks; stop writers, inspect the article and audit, then release only confirmed locks under the existing reconciliation procedure. No deployment or Ghost cutover is implied.

`CRM_ARTICLE_REVISION_METADATA_ENABLED` defaults off. With matched web/mobile source, revision previews show tags and featured state, and an explicitly acknowledged restore replaces those two fields with the revision's values while preserving unrelated current metadata. Missing revision fields are restored as absent; malformed revision metadata is rejected. When the flag is off, legacy restore behavior remains. Before enabling, test old and new client compatibility, acknowledgement mismatches, imported metadata, permission, version, audit and uncertain-write recovery on synthetic target articles. Stop writers and follow the existing targeted post/staff lock reconciliation procedure after an uncertain write. No deployment or Ghost cutover is implied.

`CRM_ARTICLE_SOCIAL_ENABLED` and `BLOG_SOCIAL_DISPLAY_ENABLED` default off. Matched web/mobile source edits bounded Open Graph and Twitter title, description and HTTPS image URLs with role/version/revision/audit protections. Separately enabled Appwrite-backed article pages emit validated social tags; Ghost behavior remains unchanged. Revision restore preserves current social metadata unless the separately gated and acknowledged social revision restore is enabled. Before enabling, verify target imported metadata, image URLs, permissions, rendering, concurrency and uncertain-write recovery on synthetic articles. Uncertain writes retain post/staff locks and require the existing stop-writers, inspect and targeted-release procedure. No deployment or Ghost cutover is implied.

`CRM_ARTICLE_REVISION_SOCIAL_ENABLED` defaults off. With matched web/mobile source, revision previews show bounded social fields and an explicitly acknowledged restore replaces them with the revision's values while preserving unrelated metadata. Missing fields are restored as absent; malformed revision metadata is rejected. Old clients without the acknowledgement cannot restore while this flag is on. Verify combined editorial/social modes, target permission, acknowledgement mismatches, imported metadata and uncertain-write recovery before coordinated activation. No deployment or Ghost cutover is implied.

`CRM_ARTICLE_CANONICAL_ENABLED` and `BLOG_CANONICAL_OVERRIDE_ENABLED` default off. Matched web/mobile source edits an optional HTTPS canonical URL without credentials or fragments; the separately gated Appwrite-backed article pages emit valid overrides and fall back to their own URLs otherwise. External HTTPS destinations are allowed and must be editorially reviewed because they affect indexing. Ghost delivery remains unchanged. Existing imported canonical values are retained but not automatically activated; revision restore keeps the current canonical setting unless the separately gated and acknowledged canonical revision restore is enabled. Before enabling, verify imported values, SEO behavior, URL validation, access, concurrency, client compatibility and uncertain-write recovery on synthetic target articles. Uncertain writes retain post/staff locks and require the existing stop-writers, inspect and targeted-release procedure. No deployment or Ghost cutover is implied.

`CRM_ARTICLE_REVISION_CANONICAL_ENABLED` defaults off. Matched web/mobile revision previews show the prior canonical URL and require an explicit acknowledgement before restoring it. Missing fields are restored as absent; malformed metadata is rejected. Historical HTTP or otherwise invalid values may be retained in storage but are not emitted by the public override projection. Older clients without acknowledgement cannot restore while enabled. Verify combined revision modes, target permissions, SEO behavior and uncertain-write recovery before coordinated activation. No deployment or Ghost cutover is implied.

### Appointment calendar file gate

`CRM_APPOINTMENT_CALENDAR_ENABLED` gates the web download and shared generator; `CRM_MOBILE_APPOINTMENT_CALENDAR_ENABLED` additionally gates the native endpoint. Both default off. Before enabling, verify current staff/lead scope, synthetic web download, matching mobile/server release, device viewer import and temporary-file cleanup. The file contains title, time and location, and excludes internal notes. Other apps may retain copies. iOS calendar import through the viewer has not been established. No provider synchronization or automatic invitation is included.

### Appointment attendee editing

`CRM_APPOINTMENT_ATTENDEES_ENABLED` and `CRM_MOBILE_APPOINTMENT_ATTENDEES_ENABLED` default off. Existing booked appointment editing is staged, but the optional schema has not been applied and attendee entry during booking remains incomplete. Verify schema capacity, synthetic scoped permissions, stale/lost-write recovery, browser/device behavior and matched clients before activation. Unconfirmed writes or audit completion can retain locks; reconcile before targeted recovery. Attendee edits do not send invitations.

CAL-ATTENDEES-01 booking-time attendee entry is now staged on web/native as well as existing-booking editing. Gates and optional schema remain unchanged and unprovisioned; target schema capacity, role/concurrency/recovery, browser/device and coordinated-release acceptance remain required.

### Weekly appointment schedule

`CRM_APPOINTMENT_WEEK_ENABLED` and `CRM_MOBILE_APPOINTMENT_WEEK_ENABLED` default off. The staged personal view shows appointments starting in the Karachi week, paged over at most 500 candidates, with current scope rechecks. Verify target owner/start index, sort/range behavior and load, access races, matching client versions and browser/device navigation before enabling. Cross-boundary carry-over and team-wide views are not included.

CAL-WEEK-01 source now queries overlapping appointment intervals and offers global managers an all-counselor view. Additional indexes are defined only in source. Validate installed Appwrite range/filter and sorting support, index readiness and query performance before either gate is enabled. Team-restricted managers remain unsupported. Appwrite documents [multi-column ordering and index guidance](https://appwrite.io/docs/products/databases/tablesdb/legacy/order); verify behavior against the installed version.

CAL-WEEK-01 now stages a web-only restricted-manager team schedule. Team enquiry discovery is capped at 500; pages use appointment-reference cursors and can report incomplete results after changes. Verify target team and interval queries, authorization races and real browser behavior before activation. Existing native mobile authorization still rejects restricted managers.

CAL-WEEK-01 also stages an online-only, calendar-only native team-manager mode. `CRM_MOBILE_TEAM_CALENDAR_ENABLED` must be enabled in addition to the two weekly-calendar gates; all remain off by default. Existing general mobile endpoints remain unavailable to restricted managers. Verify login, current role/team changes, account switching, background/expiry, target queries and devices before activation. No offline team snapshot is provided.

### Application tracking details

`CRM_CASE_TRACKING_ENABLED` and `CRM_MOBILE_CASE_TRACKING_ENABLED` default off. The private `case_tracking_details` collection is defined in source and has not been provisioned. Before enabling, validate collection permissions, current lead/owner scope, stale and uncertain-write reconciliation, and real browser/device behavior. Restricted team-manager access remains unfinished; next-action text does not schedule a follow-up.

CASE-DETAILS-01 adds restricted-team web/native access. Native team tracking requires `CRM_MOBILE_TEAM_CASE_TRACKING_ENABLED` plus the shared case-tracking flag and all three team-calendar/session gates. General mobile endpoints remain blocked for restricted managers. Team application discovery is bounded to 500 enquiries; background drafts are memory-only and require a fresh scope check on return. Verify schema, role/team and account-switch races, retained-lock recovery, native router and real devices before enabling.

### Application-linked follow-ups

`CRM_CASE_FOLLOWUPS_ENABLED` and `CRM_MOBILE_CASE_FOLLOWUPS_ENABLED` default off; team-native additionally requires `CRM_MOBILE_TEAM_CASE_FOLLOWUPS_ENABLED` and existing isolated team workspace/case-tracking gates. The optional task case ID and indexes are source-only. Validate target indexes, role and case ownership changes, retry/audit recovery, worker reminders and real browser/device workflows before enabling. Separate duplicate moves of linked cases/tasks are intentionally blocked; coordinated movement remains unfinished, and application move checks fail closed after 1,000 scanned tasks.

### Coordinated application and follow-up moves

`CRM_DUPLICATE_CASE_TASK_MOVE_ENABLED` is a separate default-off gate in addition to `CRM_DUPLICATE_APPLICATION_MOVE_ENABLED`. When enabled, the existing manager application-move action moves the application and its linked open, closed and recurring follow-ups together. It refuses unresolved pending recurrence, inconsistent chains, more than 100 linked tasks, or an enquiry scan exceeding its safety bound. Both enquiries must have the same current owner and team. The audit records record identifiers and original versions; recurring journals record their previous parent version and enquiry. Prior notices become stale and require the existing worker to regenerate them. This is staged source, not evidence of target acceptance or deployment.

If the action reports an uncertain or partial move, do not retry or remove locks immediately. Stop every process that can write CRM records and its workers, confirm the original request has stopped, then take a private backup. Locate the pending `Coordinated application move requested` activity by the source enquiry. Its details identify the application, source, target, original case version, each task ID and original version, each original recurrence parent version, and recurrence-journal IDs. Inspect every listed record and journal; do not copy their contents into tickets or documentation. Check for writes or linked work not represented in the audit. If any value is neither its recorded original nor the expected moved value, stop and investigate rather than overwrite it.

For a verified partial move, an administrator can reconcile forward while writers remain stopped: each listed task must have the retained enquiry and original version plus one; a linked recurrence child must also have its original recurrence-parent version plus one. For each listed recurrence journal, the activity enquiry and stored child enquiry must be the retained enquiry, the stored parent version must equal the original parent version, and the stored child recurrence-parent version must equal the moved parent version. Preserve all other journal fields and append exactly one relocation entry recording the source, target and original journal parent version; avoid a duplicate entry if that journal was already moved. The application must have the retained enquiry and original case version plus one. Compare every field against the pending audit and its existing record before applying a missing patch. If the recorded plan is incomplete, recurrence is pending, an audit is missing, or any state cannot be established confidently, keep locks in place and perform a separate operator investigation.

After verifying every moved task, parent/child link, journal, application and retained owner/team, finalize the same activity as `Coordinated application moved` with state `completed`, preserving its recorded plan. Verify the intended state again and follow the existing targeted lock-recovery procedure only after the original owners have stopped. Restore writers and test synthetic recurrence recovery and reminder regeneration before enabling the gate. Never remove locks merely to make the action retry.

### Manual message templates

The staged `CRM_MESSAGE_TEMPLATES_ENABLED` and `CRM_MOBILE_MESSAGE_TEMPLATES_ENABLED` flags default off; `CRM_COMMUNICATION_PREFERENCES_ENABLED` is also required for lead use. The private `message_templates` schema and active index must be provisioned and verified before coordinated release. Template maintenance is manager-only. Preparation rechecks current staff, enquiry, preferences and template versions under the existing locks and rejects archived or restricted enquiries. WhatsApp and SMS require an explicit international number; WhatsApp uses the recorded WhatsApp number when present. Opening an external app exposes the selected message and destination to that app. No send or delivery is recorded, and users must confirm the message and their authority to contact the recipient. Unconfirmed template writes retain staff and template locks and require targeted reconciliation before retrying. Test target permissions, cross-version queries, lock recovery and actual browser/mobile app handoff before activation.

#### Optional enquiry fields in manual templates

1. Keep `CRM_MESSAGE_FIELDS_ENABLED` off during installation. Apply the additive optional `message_templates.templateFormat` string attribute (20 characters, empty default) from `scripts/appwrite-schema.mjs` in the existing private collection. Verify attribute availability and read/write permissions. No backfill is required.
2. Upgrade all serving CRM processes and the mobile API before enabling the flag. An older process would treat a personalised body as plain text. Leave the underlying communication preferences, template, maintenance and mobile feature gates under their existing permissions. Enable the field option on the upgraded processes only after the schema is verified.
3. In a synthetic manager session create one literal and one personalised draft. Only the latter uses format `fields-v1` with `{{name}}`, `{{country}}` and `{{service}}`. Confirm field insertion, preview, disabled handoff for a missing value, a changed record and a restricted contact. Confirm legacy brace text is unchanged. Verify an older manager client cannot silently overwrite the personalised format. Verify handoff with a test destination without sending anything.
4. For rollback disable the field option first. Upgraded servers block personalised handoff while disabled. Before running pre-field code, also disable manual template discovery and maintenance on every surface, or ensure no personalised rows remain in use. Do not remove the attribute or discard the template bodies.

#### Management reports

Upgrade the CRM before testing the new phone reporting flow. Follow-up drill-downs pass an ISO report time to the existing entries endpoint. This anchors the elapsed-time buckets for up to 24 hours. Current access, assignments and status are always rechecked. An expired link needs a new summary. Older unanchored requests still work. Use an account with report access to check paging, lead return, agency scope and partial counts. A management export is a fresh read. Do not send production data to test destinations.

### University and partner directory

`CRM_PARTNER_DIRECTORY_ENABLED` and `CRM_MOBILE_PARTNER_DIRECTORY_ENABLED` default off. The private `partner_directory` collection and active index are defined in source only. Before enabling, provision the optional schema and verify manager/staff roles, cursor queries, active-only discovery and targeted lock recovery against synthetic data. Managers maintain versioned names, destinations, types and entry-requirement notes. Staff may select an active entry while creating an application; the institution and destination are copied into the ordinary application fields and remain editable. Existing applications are never rewritten when the directory changes. Requirements are staff-maintained and must be verified with the institution. Ambiguous directory writes retain the directory and staff locks for administrator reconciliation. Target schema, browser/phone, rollout and mobile publication are not yet verified.

The source also defines a full-text index on directory names for searches of at least three characters. Before enabling, verify the target accepts active-filtered full-text searches with the selected cursor/order query and returns complete, correctly scoped pages. No directory index has been provisioned as part of this source change.

### Reusable application document checklists

`CRM_CASE_CHECKLISTS_ENABLED` and `CRM_MOBILE_CASE_CHECKLISTS_ENABLED` default off. Private `document_checklist_templates` (including its active index) and `case_document_checklists` are defined in source only. Managers maintain versioned templates by service and destination. Applying a template snapshots its selected existing document categories for one application; subsequent template changes do not silently rewrite that application. The checklist derives readiness from the enquiry's current document records and never uploads, moves or downloads files. Missing or malformed scan dates, malformed expiry dates and expired documents cannot count as ready. Existing general checklists remain available when no template is applied.

Before enabling, provision and verify the optional collections and index, then test synthetic manager/counselor roles, stale writes, country/service matches, current lead access, scan/expiry states, browser/mobile behavior and recovery. Unconfirmed template changes retain the template and staff locks; unconfirmed application changes retain the enquiry, template and staff locks. Stop the original writers and inspect the pending audit and affected records before using the existing targeted lock-recovery procedure. No target schema, scanner, device or production release is established by this source change.

### Internal follow-ups for incomplete application documents

`CRM_DOCUMENT_FOLLOWUPS_ENABLED` and `CRM_MOBILE_DOCUMENT_FOLLOWUPS_ENABLED` default off and also require the existing reusable-checklist and case-follow-up gates. Staff can explicitly schedule a case-linked internal task for an incomplete checklist category; this does not send a customer request and does not establish consent. On first creation the service validates current staff, owner, application and checklist versions and current incomplete status under the existing lead and staff locks. The submission ID and intended category are bound to the existing deterministic task/audit identity, so an exact retry cannot create a second task even if the document becomes ready later. Changed scope or an unconfirmed task/audit requires reconciliation; do not retry with a fresh submission ID until the original outcome is known. Before release, verify target schema/index, current owner/counselor scope, retry and retained-lock recovery, reminder worker behavior, and browser/mobile flows with synthetic records. No customer message, target change or deployment is implied by this source work.

### Recorded-activity inactivity review

`CRM_INACTIVITY_REVIEW_ENABLED`, `CRM_MOBILE_INACTIVITY_REVIEW_ENABLED` and `ENABLE_INACTIVITY_REVIEW` default off. The private `inactivity_review_policy` collection is source-only. The existing intake-routing worker bundle contains an additional opt-in, bounded inactivity page. It needs the configured active global-management audit actor and the existing private `locks`, `activities`, `tasks` and `worker_health` collections. Management selects 7–365 elapsed days and a UTC coverage start date from which CRM activity records are considered reliable. Leads without a valid recorded lead activity on or after that date are skipped; activity outside the CRM is not observed. The existing aged-enquiry report remains a record-update-age report, not last contact.

The worker checks current lead owner, stage, recorded activity and open tasks under the lead, policy and staff locks; it repeats the activity and assignment check before writing. It skips closed, duplicate, unassigned, inactive-owner, unknown-evidence and records with open or pending-recurring follow-ups. A deterministic task/audit ID per enquiry and source activity prevents duplicate tasks. Its internal task title identifies the recorded-CRM-activity basis; the audit timeline and task detail show the source timestamp and threshold. No customer message, consent or delivery is created. Policy edits and uncertain task/audit writes retain the relevant locks; stop the original process, inspect the policy/audit/task state and follow targeted lock reconciliation before restarting. Health reports only the worker's recorded cycles and becomes stale after three minutes.

Before enabling, verify the target's activity entity/order query, open-task query and cursor pagination; confirm all relevant activity writers coordinate with the lead lock, review historical recording completeness and choose a defensible coverage date, test role/scope changes, worker crash recovery, task/audit idempotency, health, and browser/mobile flows using synthetic records. Uncoordinated writers or unrecorded external contact can make a review task stale or incomplete. The feature and worker have not been activated by this source change.

Generated inactivity tasks cannot be moved independently between duplicate enquiries: their source activity belongs to the original enquiry. Resolve them before moving duplicate work. This guard applies even if the inactivity feature is subsequently disabled; coordinated evidence transfer is not yet implemented.

### Next-action policy: release blocked

The next-action feature is staged in source and is not ready to activate. Leave `CRM_NEXT_ACTION_ENABLED`, `CRM_MOBILE_NEXT_ACTION_ENABLED`, and `CRM_NEXT_ACTION_ENFORCE_ENABLED` disabled. Do not treat the source definition of `lead_next_action_exceptions` as a provisioned collection.

Before a future coordinated release, verify the private collection and the existing task/appointment lead ID and cursor queries against the target Appwrite version; test the actual single-process/distributed lock topology and failure recovery. Review assigned legacy enquiries and provide a real follow-up, future appointment/date or authorized expiring exception before enforcing. A source-staged path creates an initial follow-up during automatic routing, counselor claims and manual assignment when one is needed. It is not a database transaction: an uncertain or partial write retains locks and requires operator reconciliation. Do not enable enforcement before target failure/recovery and race checks pass. Confirm web and matching native behavior, device/browser access, offline review and staff handoffs with synthetic data before rollout. Public intake and the current live CRM should continue independently during this work.

Assignment recovery requires stopping all relevant writers first and ensuring any timed-out Appwrite request cannot complete later. Inspect the recorded assignment intent, enquiry version/owner, first-contact marker and exact initial task ID, owner, due date and status. A created task with an unassigned enquiry is a partial operation; do not blindly retry, release locks or create another follow-up. A trained operator must reconcile the recorded intended assignment and audit under the established lock-recovery procedure, then verify the enquiry and task together before releasing only the affected locks. Existing first-contact intent is intentionally deferred for separate review.

### Staged overdue digest preview

The personal overdue follow-up preview is source-only. Keep `CRM_OVERDUE_DIGEST_ENABLED` and `CRM_MOBILE_OVERDUE_DIGEST_ENABLED` disabled until the `owner_status_due` task index and current-access queries are verified against the target, and web/mobile acceptance is complete. It is a paginated live view, not a complete snapshot, a scheduled digest, or evidence of email delivery. The scheduled digest source is staged behind `ENABLE_STAFF_DIGEST_EMAIL`, which must remain disabled until acceptance. Configure `STAFF_DIGEST_HOUR` as an integer from 0–23 in Asia/Karachi only when preparing a release. It also requires the existing staff reminder email and Resend outbox gates, recipient allowlist, verified address, individual reminder-email consent, and separate individual digest consent. The worker uses a deterministic recipient/day run and generic workspace-link email, rechecks current consent, suppression and at least one accessible overdue task before sending, and does not include applicant or task details in email. Each scan is capped at 1,000 candidate tasks; a limit or provider failure requires operator review. Queued digests expire at the local date boundary and are not backfilled across days. Before enabling, provision and verify the source-defined task index, `staff.digestEmail`, `email_outbox.digestId` and private `staff_digest_runs` collection/index; test target locks, stop/restart, opt-out, suppression, retry, and an approved synthetic Resend delivery. No schema, provider or worker activation is implied by source changes.

Digest processing checks consent before scanning and again under the staff lock before delivery. The worker stops beginning new digest scans or sends after shutdown is requested. A failed recipient scan is reported as a failure without preventing the outbox from processing other recipients; inspect worker status and retry only after investigating any retained locks. The scan cap and synthetic checks do not establish target performance or query/index compatibility.

### Staged staff timezone preference

Keep `CRM_STAFF_TIMEZONE_ENABLED` and `CRM_MOBILE_STAFF_TIMEZONE_ENABLED` disabled until the source-defined `staff.displayTimezone` attribute, role access and current-value checks are verified on the target. The preference is applied only to the overdue digest preview so far; other screens continue using their stated timezone or device timezone. Existing stored UTC instants, appointment input rules, working-hour policies and digest scheduling are unchanged. Complete the remaining screen conversion and real browser/device acceptance before describing the preference as workspace-wide. No target schema or deployment has been changed.

### Native article metadata recovery

`CRM_MOBILE_ARTICLE_METADATA_RECOVERY_ENABLED` is default-off and also requires `CRM_ARTICLE_RECOVERY_ENABLED`, `CRM_MOBILE_ARTICLE_RECOVERY_ENABLED`, and `CRM_MOBILE_ARTICLE_METADATA_ENABLED`. The matching native source debounces private title, excerpt, author and SEO recovery; it preserves the existing recovered body and image fields. It does not publish or save the article itself. Before enabling, verify the existing private `article_recovery` schema, matched API/native versions, current role and cross-client revision conflicts, unconfirmed-write recovery, and device behavior. An existing unreviewed recovery draft blocks automatic saves. No schema, VPS deployment or OTA publication was performed.

`CRM_MOBILE_ARTICLE_VISUAL_RECOVERY_ENABLED` is default-off and requires the shared and mobile article recovery flags plus `CRM_MOBILE_ARTICLE_VISUAL_ENABLED`. The native block editor saves a private recovery copy of pending text and formatting edits, without changing the article. Recovery is reviewed in the existing recovery screen and can be loaded into either the block editor or the HTML source editor; source editing requires its own capability. Visual restoration checks that the saved changes reproduce the recovered HTML. Older drafts without block changes remain HTML-only. An existing unreviewed draft blocks autosave. Unfinished insert, image, list and table forms are saved privately and can be reviewed and restored without applying the operation. Recovery of text typed into a formatting-link input before choosing a formatting action is not included. Older clients cannot overwrite block recovery without reviewing or discarding it. Before enabling, verify private storage, matched API/native capabilities, access revocation, cross-client races, uncertain-write handling and device behavior. No target provisioning, deployment or publication is implied.

Detailed lead-record CSV is disabled unless `CRM_DETAILED_LEAD_EXPORT_ENABLED` is enabled; mobile additionally requires `CRM_MOBILE_DETAILED_LEAD_EXPORT_ENABLED` and the matching native source. It is restricted to global management, includes the lead's stored source-details JSON and separate columns for valid Espo source fields, and excludes linked records and files. A source-status column identifies records whose preserved Espo fields could not be expanded; their original details are still included. It rejects scans over 10,000 records or exports over 20 MB on web and 5 MB on mobile. The scan is not a snapshot; coordinate writes for exact reconciliation. Mobile uses the OS share sheet for CSV text, so destination behavior varies. Before rollout, verify target Appwrite field selection, access revocation and audit failure handling, and test the actual device/share target. No flag was enabled or application deployed by this source change.

`CRM_OFFLINE_FOLLOW_UP_CREATE_ENABLED` is default-off and enables versioned saved-enquiry follow-up creation forms and the matching mobile endpoint. Staff may queue up to five single, non-recurring follow-ups and explicitly sync while the app is active. The server rechecks access, assignment, open state and the saved lead version; changed leads need review. Retained locks or unconfirmed creation require existing targeted reconciliation before retry. Before enabling, verify the existing tasks, activities and locks schema and test access revocation, stale versions, lost acknowledgements and device storage against the actual target. This source change does not apply schema, deploy, or publish a mobile update.

`CRM_COMMUNICATION_REVIEW_ENABLED` is default-off and requires `CRM_COMMUNICATION_PREFERENCES_ENABLED`; native access additionally requires `CRM_MOBILE_COMMUNICATION_REVIEW_ENABLED` and a matching mobile release. The review scans at most 200 accessible enquiries per request and returns up to 25 matches with a continuation cursor. It holds the existing staff-access lock during the scan and is not a snapshot; verify target Appwrite ID equality, cursor and projection behavior, actual scope, lock contention and browser/device handling before enabling. Missing preferences remain unknown. Recorded communication permission is not marketing consent and this screen sends no messages. No target or release changes were made.

`CRM_DOCUMENT_REQUEST_HISTORY_ENABLED` is default-off and provides manual document request records and history for authorized non-team-restricted staff. Native access additionally requires `CRM_MOBILE_DOCUMENT_REQUEST_HISTORY_ENABLED` and matching mobile source. These records do not send a message or prove delivery. Before activation verify the existing private activities and locks schema, Appwrite ordering/cursor/index behavior, current lead access and retained-lock recovery after an unconfirmed write. The history scans 100 activity records per page and may show an empty page with older records available. No target change or deployment was performed.

Document version links are staged behind `CRM_DOCUMENT_VERSIONING_ENABLED`; native linking also needs `CRM_MOBILE_DOCUMENT_VERSIONING_ENABLED` and compatible mobile source. Provision and verify the private `document_version_chains` collection from the repository schema before enabling. Deploy all CRM writers together, including duplicate reconciliation, and test linked replacements, checklist readiness, access and uncertain-write recovery with synthetic data. Older clients can show superseded files without identifying them, so coordinate client rollout before activation. Linking keeps prior files, and linked documents cannot be moved individually during duplicate reconciliation. The source has not been deployed or its schema provisioned.

For historical featured review, run `node scripts/compare-ghost-featured.mjs /private/path/to/export.json` in the configured checkout. It only reads the Appwrite posts collection and writes `migration-reports/ghost-featured-comparison.json` locally. Review mismatches, unset or invalid target metadata, duplicate identities, missing posts and the edited marker before deciding any changes; an edited marker does not prove who changed a flag. The report is a point-in-time comparison, not authorization to overwrite staff edits or switch providers. Keep the export and report private. No reconciliation is performed automatically. For a unique valid match, the private report supplies an editor path and target version. An authorized editor can open that path, compare the displayed current version and featured value with the report, and explicitly set the reviewed value. If the version or identity differs, regenerate and review the report; malformed or ambiguous records need separate investigation. The server rechecks the current version and permissions and records the change. The native article editor also permits setting an unset value directly.

`BLOG_FEATURED_ORDER_ENABLED` defaults off and takes effect only with `BLOG_FEATURED_DISPLAY_ENABLED=true` and the Appwrite provider. Education and immigration blog listings then place featured articles first across pages, with chronological order within each group. This source implementation scans published metadata on each listing request and returns a retryable error above 10,000 articles or if detectable changes occur during the scan. Test actual Appwrite select/order/offset behavior, concurrent edits and load before enabling; an indexed, verified featured projection is needed before increasing the bound. Recent-post feeds, sitemaps and Ghost ordering remain chronological. Immigration blog pagination is available independently. Existing imports need separate featured review before switching providers.

Counselor availability settings are staged behind `CRM_COUNSELOR_AVAILABILITY_ENABLED` and `CRM_MOBILE_COUNSELOR_AVAILABILITY_ENABLED` (both default off). The source schema adds the optional private staff availability field. Staff choose one local-time window per day and an IANA timezone. Overnight windows and midnight end times require `CRM_COUNSELOR_AVAILABILITY_OVERNIGHT_ENABLED`, which defaults off; coordinate compatible clients before enabling. Older clients cannot save over an overnight schedule. Scoped booking views display the assigned counselor’s weekly hours. `CRM_COUNSELOR_AVAILABILITY_ENFORCE_ENABLED` defaults off; when enabled, new bookings and reschedules require a valid schedule and reject times outside it under the staff and calendar locks. Completed booking retries and non-time edits remain allowed. Days off use the separately gated `CRM_COUNSELOR_AVAILABILITY_LEAVE_ENABLED` and private staff `availabilityLeave` attribute. New bookings and reschedules respect stored days off when enforcement is on, even if leave editing is later disabled; existing bookings are unchanged. Up to 30 non-overlapping inclusive date ranges are supported, using the weekly schedule timezone; no reason is stored. Optional reasoned one-off overrides for global managers require `CRM_COUNSELOR_AVAILABILITY_OVERRIDE_ENABLED`; mobile controls additionally require `CRM_MOBILE_COUNSELOR_AVAILABILITY_OVERRIDE_ENABLED`. Both default off. Overrides can cover hours or days off but cannot bypass missing or invalid schedules or overlapping appointments. They are audited, and an uncertain write or audit retains locks for operator reconciliation. Verify business approval, all counselors’ schedules, compatible clients and target failure/retry behavior before enabling enforcement or overrides. Before activation, provision and verify the staff attribute, deploy compatible web/API/mobile source, and test authorization, concurrent changes, uncertain-write recovery, daylight-saving behavior and real clients. No target provisioning or deployment occurred.

`CRM_OFFLINE_LEAD_EDIT_ENABLED` defaults off. Matched native source can cache short-lived, account-bound edit forms for the staff member’s own saved enquiries, queue up to five encrypted stage/priority edits, and explicitly synchronize them while foregrounded. The server rechecks current staff, ownership and lead version under existing locks and reuses online closure, custom-field and next-action rules. A stable submission and private `leads.offlineChangeId` attribute support idempotent confirmation; a stale edit is held for review. Unknown write or audit outcomes can retain lead/staff locks and need operator reconciliation before retry. Offline drafts do not grant access or guarantee acceptance; edits may already have applied if acknowledgement is lost.

Before enabling, provision and verify the optional lead attribute, deploy compatible API and native source, and test scope changes, required fields, closure side effects, lost acknowledgements, retained-lock recovery, account switching and actual device lifecycle against synthetic records. No target schema, deployment or OTA publication was performed.

### Recorded communication-permission enquiry filter (staged)

`CRM_LEAD_PERMISSION_FILTER_ENABLED` enables the web filter only when `CRM_COMMUNICATION_PREFERENCES_ENABLED` is enabled. Native discovery additionally requires `CRM_MOBILE_LEAD_PERMISSION_FILTER_ENABLED`. Leave both filter flags off until target Appwrite cursor/order/index behavior, representative load and staff-access lock duration, and real web/mobile clients pass acceptance. The scan is capped at 10,000 candidate enquiries and releases the shared staff-access lock between batches; selected records are rechecked before display. Results and counts are live, not a snapshot. Narrow broad queries above the cap. The selected status is a recorded preference, not marketing consent or authority to send outreach. Bulk lead updates recheck status under the mutation locks; intake-filtered bulk updates remain blocked by the existing web action. Communication status is not included in saved views. Deploying code or setting a flag is not evidence of acceptance.

### Mobile bulk enquiry updates (staged)

`CRM_MOBILE_BULK_LEADS_ENABLED` defaults to false. The native manager workflow loads one scoped page, previews up to ten named enquiries, and reuses the CRM lead update policies for stage, priority and counselor changes. It rechecks access for each item and stops after an uncertain result or lost access. An unconfirmed batch must be reviewed record by record before retrying. Validate target schema, authorization, partial-write recovery, real mobile behavior and coordinated release before enabling. The mobile staff directory is bounded by the existing staff list.

### Counselor routing specialties (staged)

`CRM_ROUTING_SPECIALTIES_ENABLED` controls matching and web settings; `CRM_MOBILE_ROUTING_SPECIALTIES_ENABLED` additionally exposes native settings. Both default to false. The optional staff `routingSpecialties` attribute is source-only until provisioned. Before enabling, apply and verify schema, update the routing worker and web/native clients together, and test manager access, stale settings, concurrency, fallback and target workload. Existing empty rules match any value. Nonempty service, destination, team-reference and language lists all must match exactly (case-insensitive except team IDs). A restricted field with missing enquiry data does not match. Language is read from the saved communication-preference record; new enquiries often have no recorded language, so language-restricted counselors may not receive automatic assignments. No match leaves the enquiry unassigned for manager review. Optional branch matching uses the enquiry team’s active directory branch and requires `CRM_ROUTING_BRANCH_ENABLED`; native branch editing also requires `CRM_MOBILE_ROUTING_BRANCH_ENABLED`. Leave both off until worker, target schema, client compatibility and active-team behavior pass acceptance. Older clients cannot erase existing branch rules, and routing fails closed if saved branch restrictions exist while branch matching is disabled. Settings are limited to 100 active staff and ten values per field. An uncertain settings write retains the access lock and requires targeted reconciliation.

### Communication-filter saved views (source only)

`CRM_LEAD_PERMISSION_SAVED_VIEWS_ENABLED` defaults off and additionally requires expanded saved views, communication preferences and permission filtering. Mobile also requires its expanded-view and permission-filter gates. These views use a separate hashed staff namespace in the existing `lead_views` collection so older clients and older server releases do not receive a partial view. Keep the filter index and `filterJson` attribute provisioned and verify target permissions, query behavior, mixed-version clients and rollback before enabling. Saved filters describe recorded preferences, not marketing consent. No deployment or target acceptance is implied.

### Offline manual enquiry drafts (source only)

`CRM_OFFLINE_MANUAL_LEAD_ENABLED` defaults off. When explicitly requested by the native client, the workspace can issue one account-bound form identifier for an encrypted offline draft. The device reserves the identifier once and still requires an online, authenticated submission; it is not an automatic background upload. A crash between reservation and saving may consume that form without creating a draft, requiring an online refresh. Existing manual enquiry validation and duplicate safeguards apply on submission. Validate secure-storage failures, actual device lifecycle, role changes and compatible API/native releases before enabling. No target or release acceptance is implied.

### Availability-aware round robin (source only)

`CRM_ROUTING_AVAILABILITY_ENABLED` defaults off and requires `CRM_COUNSELOR_AVAILABILITY_ENABLED`. When enabled, both manual and automatic round robin consider the current local working-hours schedule and recorded days off. Counselors with missing or invalid schedules or invalid leave are ineligible; an unavailable roster leaves the enquiry unassigned and the automatic worker defers it. Manual assignment and appointment rules remain separate. Configure staff schedules before enabling, then verify target staff fields, distributed lock behavior, timezones, load and user-facing behavior. No production activation or target acceptance is implied.

### Consultation summary (source only)

`CRM_CONSULTATION_SUMMARY_ENABLED` defaults off. The web report and native manager report can request a live, filtered grouping by counselor and destination; the scan is bounded to 10,000 records and the display to 100 groups. Counts are not a snapshot. Team managers see counts only for their current team; the team scan can still reach the global scan limit and report incomplete results. Verify actual Appwrite pagination, date/filter indexes, team reassignment, representative load and proxy/mobile timeout before enabling. No target or production acceptance is implied.

Consultation summary CSV export performs a new scoped live scan, rejects scans exceeding 10,000 records or 5 MiB, escapes spreadsheet formulas and writes an audit event before download/share. The export includes all groups within those limits and contains counselor names and identifiers; share with trusted destinations. Mobile shares CSV text and may require a compatible receiving app. Existing team scan limitations and target verification gates still apply.

### Counselor personal consultations (source only)

`CRM_PERSONAL_CONSULTATIONS_ENABLED` defaults off. The web and native list shows a counselor only consultations credited to them whose enquiries are currently assigned to them. A bounded scan may require narrower filters after 5,000 scanned records; counts are not global totals. Ownership and current counselor access are rechecked before returning each page. Verify Appwrite counselor/cursor and owner queries, reassignment races, target load and real clients before enabling. Historical consultations tied to reassigned enquiries are deliberately hidden. No deployment or target acceptance is implied.

#### Consultation review on web and Staff · 29 December

A web download uses a dedicated resource route. The tracking report uses `/admin/reports/consultations.csv`. The personal report uses `/admin/my-consultations.csv`. Existing summary download bookmarks with the export query redirect to those authenticated routes. Preserve query parameters at Nginx and keep these responses private. No additional host, rewrites or port are required. Keep the aggregate downloads separate from the detailed lead export.

Personal breakdowns depend on the personal list and `CRM_PERSONAL_CONSULTATION_SUMMARY_ENABLED`. An audited personal CSV also requires `CRM_PERSONAL_CONSULTATION_SUMMARY_EXPORT_ENABLED`. Keep both opt-in controls off until separately reviewed. The export rechecks the summary, refuses a changed or incomplete result and contains destination counts only. Management exports include recorded staff references. The Staff management API remains unavailable to restricted team managers. Use their scoped web report.

1. In staging, verify the filtered date, destination, counsellor, enquiry and ID queries on the current Appwrite version. Keep existing access restrictions. Review missing indexes or timeouts separately. This change adds no schema or background jobs.
2. With fictional records test supervisor, restricted team manager and assigned counsellor access. Check an off-page session by opening the enquiry, then check again after reassignment. Confirm that recorded credit remains and personal visibility follows current ownership. Test unavailable entries and denied roles.
3. Confirm the two downloads use the authenticated resource paths, private cache policy, CSV attachment and an audit event for each successful export. Include a second page and verify a partial scan cannot produce a complete download. Exclude customer details from summaries. Do not send CSVs to an external destination.
4. On the signed Staff pilot verify the matching backend. Older clients ignore the optional selected session. An older server may only show the selected session when it is present on the visible history page. Use the web report for full history in that case. Keep queued changes and the prior client intact.

### Offline manual enquiry queue (source only)

`CRM_OFFLINE_MANUAL_LEAD_QUEUE_ENABLED` defaults off and requires `CRM_OFFLINE_MANUAL_LEAD_ENABLED`. A compatible workspace prepares five unique account-bound identifiers; the native app can freeze and queue up to five encrypted enquiries, review them under Account and updates, and explicitly sync while online. The separate sync endpoint checks the current assignment role under the staff lock and uses the existing idempotent manual-lead creation. Unknown responses keep the original immutable submission for retry. A queue transfer can leave both a frozen draft and pending copy if interrupted; retry the same transfer and review pending entries before discarding. Device storage is not a backup; no background upload is performed. Verify real device lifecycle, encrypted-store failure, identity changes, target locks and coordinated API/native release before enabling. No production activation is implied.

### Lead CSV mapping review (source only)

[Seven-column lead sheet](../docs/LEAD-SHEET.md) covers the direct preset and operator sequence. The preset stores the original values in existing lead details. No new collection is needed. Deploy a matching web server and job worker before enabling staging. Keep production import and the Espo bridge stopped while an earlier import or lock is unresolved. Check the effective request size at the CRM proxy including multipart overhead. Direct files use the review, preflight and recoverable job controls below. A job requires an explicit request before the worker will process it.

`CRM_CSV_REVIEW_ENABLED` and `CRM_MOBILE_CSV_REVIEW_ENABLED` default off. Owner/admin users can inspect a UTF-8 CSV up to 20 MiB and 10,000 rows, map source columns, statuses and counselors, validate in memory on the server and download or share an advanced mapping for the existing operator workflow. This does not write leads, test target duplicates, create a durable import job or replace final reconciliation. Preserve a stable source-system identifier and treat mappings as private staff information. The mobile picker uses an app-cache temporary copy; normal exit removes it and a later review clears leftovers, but an interruption can leave a copy until then. Reverse proxies may buffer uploads to disk: secure and clean the configured body-temp location, avoid logging request bodies, and scope an appropriate body-size limit before enabling. Verify target preflight, runtime memory/load, real browser/device upload and coordinated release; do not start a second importer during an active run.


CSV target preflight is separately controlled by `CRM_CSV_PREFLIGHT_ENABLED` and is off by default. It reads the target using the existing bounded importer assessment. Direct sheets include row numbers and reason codes for up to 20 conflicts without contact details. Results can change before import. Verify target access, server memory, request/proxy timeouts and load before enabling. This does not start or authorize an import.

CSV job staging is separately disabled by default. Before enabling, an operator must provision a service-owned 0700 directory outside the repository, set its path through the service environment, and establish encryption, backups, retention and supervised cleanup. Staged files contain applicant data. Execution, unrequested-job deletion and completed-job source retirement exist behind separate default-off gates; a staged job does not import records and automatic retention is not implemented.

CSV job execution is source-only and disabled by default. Its operator worker requires both the CSV execution and existing Espo importer gates, a validated private job directory and explicit `--accept-reviewed-export`; never run it concurrently with an existing import. The local exclusive worker lock coordinates only processes sharing that directory; it is not a multi-host lock. Crashes, ambiguous writes, conflicts or retained locks require a supervised journal and target reconciliation before any recovery. Progress is the last recorded event, not a liveness guarantee. Do not enable until backup, recovery, retention, single-writer and target acceptance have been established.

After all previously listed acceptance gates, a single-host scheduler may invoke `node scripts/csv-import-worker.mjs --next` once per cycle with both execution gates enabled. It processes at most one explicitly requested job and refuses jobs with existing progress; it does not automatically retry failures. Do not start the scheduler until the interrupted Espo import and its retained locks have been safely reconciled. A queued request may execute later. Request creation is gated, requires the staged job creator to confirm the reviewed export and repeats target preflight. Queue/progress logs contain aggregate counts and are not proof of worker liveness. Failed, uncertain or retained-lock jobs require supervised reconciliation; no automated recovery or retention policy is implemented.

Optional CSV reconciliation and deletion are independently disabled by default. Reconciliation is a live read-only aggregate comparison, not an atomic snapshot or proof that a worker has stopped. Deletion removes only a creator-owned, never-requested staged job after confirmation; requested or started jobs and their evidence remain protected. A crash can leave an operation lock or a private deletion tombstone, which needs supervised inspection. Establish a separate completed-job retention and lock recovery procedure before enabling.

Optional CSV recovery inspection is disabled by default. It checks the staged journal against target records and target lock ownership, and reports local lock presence. The shared worker lock can belong to another job. Neither an absent nor present lock proves that a process or in-flight request has stopped. Inspection does not release locks, retry writes or replace supervised recovery.

Completed CSV job source retirement is disabled by default and requires an explicit creator confirmation. It verifies the completed journal, source lock, current access and a live comparison with every row matched and unchanged, then removes the staged CSV and mapping while keeping journal, progress and hash-bound retention evidence. The worker lock is local to the job directory and does not coordinate standalone or multi-host importers. Verify single-writer operation, backups, authorization, retention policy and recovery on a disposable target before enabling. A failure after retention intent retains locks and requires supervised inspection; do not remove locks or retry blindly. The live comparison is not a transactional snapshot.

Supervised recovery of interrupted CSV source retirement is separately disabled by default. Only newer tokenized retention locks and a matching intent/journal are supported; missing, legacy or changed evidence fails closed. Before confirming recovery, an operator must establish that the original operation and all delayed requests have stopped and that all processes share the same job directory. The application cannot prove those conditions. Recovery is irreversible for remaining staged source files; it preserves the journal and writes private recovery evidence. Failures can retain locks for manual inspection. This does not recover interrupted lead-import locks.

The staged operator recovery command remains confirmed-only by default. Pending begin/intent phases require the additional `--acknowledge-unconfirmed-write` flag and a matching or absent target record. Even an absent record does not prove an in-flight request has stopped. Verify stopped/drained requests and exclusive maintenance independently; lock deletion is not an atomic compare-and-delete. Do not use on the interrupted live import until disposable-target acceptance and those conditions are established.

Current-stage age reporting is separately disabled for web and mobile. It reads up to 51 recent activity entries per enquiry and at most 25 enquiries per page, with a 10,000-record browsing cap. Confirm target entity/date query behavior, indexes and load before activation. Audit time may precede a save; incomplete, imported, ambiguous and offline-recovered histories show unknown. Results are live and ordered by reference, not age.

Current Converted-stage cohort reporting is disabled by default on web/mobile. Before enabling, verify the lead schema and duplicate marker, scoped scan/index and 10,000-record cap, audit permissions, load, browser/device and export behavior. Rates describe the exact current Converted stage among unmarked enquiries in UTC creation cohorts, not historical conversion or verified enrollment. Current source/team can change and the bounded scan is not transactional; truncated scans suppress rates and export.

Application cohort reporting is disabled by default on web/mobile. Before activation, verify lead and case schema, batched lead/case query indexes, team rechecks, 10,000-record limits, audit permissions, load, browser/device and export behavior. Counts are current linked case states per enquiry, not historical milestones or verified enrollment. Invalid case states produce unknown enrolled status, excluded from enrolled rates. Current source/team/case data can change during a non-transactional scan; incomplete scans suppress rates and export.

Document checklist readiness is disabled by default and requires checklist and document-versioning gates and target collections. Verify case, document and version-chain query/index behavior, document scan markers, team queue 500-enquiry limit, scoped rechecks, audit permissions, load and browser/device export before activation. The report counts only applied categories and current enquiry-shared documents; missing checklists and inventories above 100 remain unknown. Current-page CSV contains application references and institutions and is audited. The live result is not proof an application is complete.

For the paired cohort and readiness release, keep the three web switches and their Staff counterparts off until each report is accepted separately. Deploy the compatible CRM and Staff API first. Existing routes accept a client without a report version. Updated clients bind the report version to the actor, scope, period or page and returned counts. Changed selections return 409, repeated selectors return 400 and incomplete scans refuse CSV. This comparison is a fresh scan and cannot freeze concurrent database writes. Older unversioned servers allow the new app to read consistent results with sharing disabled. No schema or worker change is included.

On a private synthetic target, use the cohort scenario from `npm run preview:leads`. Check current-stage conversion and enrolment with two cases for one enquiry, a missing checklist, an unknown stage, page two and a stale file after a record change. Verify the page-two export excludes page one and a restricted account cannot read an unrelated team. Recheck audit access and real index latency before enabling any flag. Roll back a report by disabling its mobile switch and then its web switch. Preserve existing data and checklist settings.

### Paginated enquiry activity history

`CRM_ACTIVITY_HISTORY_ENABLED` defaults off. The web and mobile source adds a scoped, cursor-paged history beyond the recent 100 entries; it does not change the existing activity records. Before enabling, verify the target Appwrite query combining `entityId`, `entityType`, descending creation time and ID with cursor pagination, including tied timestamps, appropriate indexes, current staff access/reassignment and representative lock/load behavior. Confirm mixed-version clients, browser and device behavior. Counts and page positions can change between requests. No index, deployment or activation is implied by this documentation.

### Lost reason aggregate export

`CRM_LOST_REASON_EXPORT_ENABLED` defaults off and depends on the existing lost-reason and qualification report flags. Web and authorized mobile team/global managers can request an audited aggregate CSV. Export re-runs the live report and refuses truncated, capped or changed scans; it excludes free-text and applicant records. Verify target permissions, representative scan/load and audit behavior, and browser/device access before enabling. The report is not a transactional snapshot or historical conversion analysis.

### Matching operational report periods

Deploy the CRM and Staff API together before distributing the new mobile reports. No collection, index, data rewrite or new switch is required. Keep the existing projection, qualification, export and team switches at their approved settings. The connection report needs the already provisioned first-contact projection. Its absence remains visible in Staff.

Use fictional enquiries in staging. Compare a team manager with a workspace manager for three UTC creation months. Reconcile intake with earlier, invalid and future dates. Confirm that a current loss counts in the enquiry's creation month and an enquiry outside the team never appears. Check the first 10,000 record limit and the 500 eligible loss limit. Connection and intake in Staff retain their existing workspace-only access.

Keep query strings intact on the two private CSV routes and the matching Staff API. A changed aggregate must return HTTP 409 when sent the previously displayed snapshot. Reload before sharing. Older installed clients can still use their original URLs. New clients can read compatible older results and require a matching snapshot to share aggregates. The separate full directory export has its own permissions and confirmation. No production export is needed to verify this change.

### Workload and enquiry age

Ship the Staff API with the CRM. The new optional owner-page and update-time parameters use existing report routes. Preserve query strings and private response headers. Leave stage age behind the existing web and mobile switches. This checkpoint introduces no new switches, migrations, scheduled jobs or background data writes.

Before enabling the updated Staff screens, exercise a manager with a team and an organisation manager against fictional staging records. Check owner paging past 20, an empty final page after a transfer, ties on creation or update time, and a 90-day cutoff across two pages. Verify the target supports sorting by creation time descending or update time ascending with record ID ascending, combined with current stage, assignee and team filters. The first 10,000 records cap applies to the owner summary and stage review. Never treat those counts as exhaustive when marked partial.

Confirm the old app can use page one without the new selectors. Older servers can recalculate the age cutoff and may omit owner paging. Reject a stale selection or changed scope, show a renewed cutoff after 24 hours and check that a missing stage event remains unknown. Reverting the paired CRM and API release requires no data conversion. Do not distribute a Staff update as part of this check.

### Recoverable CSV staging

`CRM_CSV_STAGE_IDEMPOTENCY_ENABLED` defaults off. With the matching web and native clients and this gate enabled, a client supplies a job identifier before staging. An identical retry resolves to the existing private job; a different owner or changed source/mapping is rejected. An incomplete directory is left for operator review, not automatically removed. Status lookup is restricted to the creating administrator, including after source retirement. New clients hide staging when recoverable staging is unavailable. Older clients and servers require coordinated rollout: legacy clients cannot safely use the new gate, and old servers must not receive the new clients' requests. Verify the shared private filesystem, interrupted writes, ownership, retry and target preflight using synthetic data before enabling. This does not start the worker, prove request quiescence or authorize recovery of the stopped Espo import.

Before staging, the matching web client saves an opaque job ID in account-scoped browser storage and the native client saves it in account-bound device SecureStore. No CSV, mapping or applicant data is saved in these references. Storage failure prevents the staging request. An administrator can explicitly forget a local reference without deleting the server job. Browser storage may be cleared, device storage can be unavailable, and filesystem interruption can leave incomplete directories; inspect private server state when a reference or status is unavailable. Validate restart, account switching, storage failure and process-crash behavior on the target and actual devices before release.

The matching clients block staging a different job while a saved local reference remains; operators must record or reconcile it before explicitly forgetting the local reference. Browser storage does not provide a cross-tab atomic lock, so keep one staging tab/device active for an operator and verify the server job state. Local reference removal does not delete a server job.

### Private CSV job-reference discovery

`CRM_CSV_DISCOVERY_ENABLED` defaults off and requires the recoverable-staging and CSV review/staging gates. Matching web and mobile clients can list up to 50 creator-owned opaque references per page; no CSV rows, mappings or applicant information are returned. A newly published private staging intent is written before its job directory, allowing a crash-interrupted attempt to appear as uncertain. An intent does not prove that the writer or network requests have stopped; uncertain jobs cannot be requested or deleted until an operator reconciles them. Legacy incomplete directories without a valid intent cannot be attributed and may only appear as unavailable metadata. Discovery scans at most 10,000 directory entries and is not a transactional snapshot. Test private filesystem sync/crash behavior, directory permissions, concurrent requests, actual target load and both clients before rollout. No activation or recovery of the original Espo import is implied.

The updated source writes a durable private deletion reservation before removing an unrequested job and records completion after removal. Matching staging requests cannot reuse the ID; interrupted or contradictory deletion is reported as uncertain. These metadata reservations are retained and count toward the 10,000-entry discovery limit; a safe long-term retention strategy is not implemented. Mixed older servers can ignore reservations, so require a coordinated rollout. Do not rely on a reservation, deletion or missing local reference as proof that old requests have drained; verify filesystem crash behavior and coordinate writers before enabling.

Supervised interrupted deletion recovery is separately disabled by default (`CRM_CSV_DELETION_RECOVERY_ENABLED`) and requires CSV review, staging and deletion gates. The creating administrator can inspect bounded, hash-checked private evidence and explicitly confirm completion from matching web or native clients. Unattributed or changed evidence blocks recovery; post-intent failures retain locks for manual review. Before confirming, an operator must establish that the original process and every delayed request have stopped and that exclusive maintenance covers all writers and hosts. The application cannot verify quiescence, and older servers may ignore these locks. Test actual crash and filesystem behavior on a disposable target before enabling. This feature does not recover the stopped Espo import or authorize removal of its locks; recovery metadata has no automated retention policy.

Supervised recovery for an intact CSV staging job with a retained staging intent is separately default-off (`CRM_CSV_STAGE_INTENT_RECOVERY_ENABLED`) and requires CSV review, staging and recoverable-staging gates. The creating administrator can inspect matching, hash-verified files and explicitly confirm recovery on compatible web/native clients. Partial, changed or unexpected files fail closed. Before confirming, independently establish that the original staging process and all delayed requests have stopped and exclusive maintenance covers every writer and host; the application cannot verify this. A recovery interrupted after its private intent retains locks and requires manual review. Recovery metadata remains private and has no automatic retention policy. Test actual crash, shared filesystem and mixed-version behavior on a disposable target before enabling. This is unrelated to recovery of the stopped Espo import.

Native custom-field definition settings are separately disabled by default (`CRM_MOBILE_CUSTOM_FIELD_SETTINGS_ENABLED`) and require the existing custom-field gate and schema. Managers can create, edit, archive and restore definitions using the shared version, scope, audit and lock checks. Visibility and stage requirements affect existing enquiries. Verify authorization, stale writes, uncertain recovery, app background behavior and compatible clients against a disposable target before enabling; this does not activate the feature or alter existing definitions.

Native Finance CSV text sharing is separately default-off (`CRM_MOBILE_FINANCE_EXPORT_ENABLED`) and reuses existing owner-only audited monthly and annual exports. Monthly sharing includes full expense details and voided records regardless of filters; the native UI requires confirmation. Share destinations receive the data and may not save a file. Verify the Finance schema, owner revocation, audit, export size, background behavior and compatible native client on a disposable target/device before enabling. The Finance application and scanner remain subject to their existing deployment prerequisites.

Finance month reads recheck the current owner after querying, and web/mobile monthly and annual reads revalidate their session before returning. Annual summaries perform multiple month reads and therefore additional staff checks; verify Appwrite permissions and representative load on the target. The native screen requires an online Finance access check after backgrounding and preserves an unfinished draft; a changed budget version blocks stale saving. Test actual session revocation, app lifecycle and expense draft behavior before release.

Native Finance device drafts are separately disabled by default (`CRM_MOBILE_FINANCE_DRAFT_ENABLED`) and require compatible owner sessions, Finance services and a matching mobile client. One explicitly saved expense draft is encrypted in device SecureStore; it is not an expense until an online owner check and explicit submission. Attempted drafts retain the same ID/details on uncertainty and must not be discarded blindly. Offline access cannot immediately detect server-side revocation, old encrypted storage banks are cleaned up best-effort, and separate devices/older clients do not share a lock. Verify account switching, expiry, storage failures, process death, retry and actual target/device behavior before enabling.

Filtered native monthly Finance CSV sharing is separately disabled by default (`CRM_MOBILE_FINANCE_FILTERED_EXPORT_ENABLED`) and requires the native Finance export gate. It applies validated search, category, payment method and status filters to a fresh bounded server read, then rechecks owner access and audits the count without saving the search text. Results may differ from an earlier screen; exports contain private expense details. Verify target role changes, load and device sharing before enabling.

### Team-scoped application deadline reviewers

The source supports nominating an active team-restricted manager as a deadline reviewer only for an enquiry in that manager's active team. `CRM_TEAM_CASE_REVIEW_ENABLED` and `CRM_MOBILE_TEAM_CASE_REVIEW_ENABLED` default to false; the latter also requires the existing team workspace and case-tracking gates. The web/API and reminder worker must use consistent settings. Existing global reviewer and first-response escalation behavior is unchanged. The team inbox filters each recipient page to currently accessible case-review notices, so a page can be empty while a next page exists. Review notices are internal and do not add provider email delivery or require a new schema.

Before enabling, verify the target's existing case reminder schema and indexes, team membership and active-team checks, nomination and revocation, worker retry, cross-team denial, and authenticated web and mobile workflows with synthetic records. Disabling the gates hides team access; previously created notices remain stored but are revalidated before display. Source checks do not establish deployment, worker activation, device acceptance, or OTA publication.

### Assigned enquiry first-contact review

`CRM_ASSIGNED_FIRST_CONTACT_ESCALATION_ENABLED` defaults off and also requires `CRM_FIRST_CONNECTED_PROJECTION_ENABLED` in both worker and CRM. The existing manager first-response policy supplies working hours and target; its settings UI requires `CRM_FIRST_RESPONSE_ESCALATION_ENABLED`. The worker scans the same bounded paged first-contact stage queue and creates private in-app notices for configured active global managers. Working time starts at enquiry creation, so assigning an already-overdue enquiry can produce a notice immediately. Notice identity binds the current enquiry version, owner, manager and policy. The inbox rechecks those values, current owner access and recorded connection; unknown contact history is not proof that no earlier contact occurred. It sends no customer message or provider email.

The source adds optional `notifications.assignedOwner` (string, 36); provision and verify this plus the existing first-response progress and connection projection schema before any coordinated API/worker activation. Before release, validate target query/load and working-hours behavior, deduplication, assignment and connection races, revoked staff, restart/progress lock recovery and authenticated web/mobile flows with synthetic data. Old records and contacts recorded before the projection was enabled can have unknown history. This source checkpoint is not proof of provision, activation or deployment.

### Dashboard unread reminder summary

`CRM_REMINDER_SUMMARY_ENABLED` and `CRM_MOBILE_REMINDER_SUMMARY_ENABLED` default off. The summary uses the existing current-access inbox checks and scans at most four pages of 25 stored notices. It is a changing live scan, not a snapshot; a capped result is labelled as a lower bound. Old or inaccessible notices may consume scan capacity. Failure shows the count as unavailable, not zero. Mobile displays it only while the workspace is online. No schema or provider changes are required.

Before enabling, test current staff access and reassignment, stale notices, capped pages, target query/load cost (each visible source can require additional reads), and authenticated web and device presentation. Keep disabled if the extra dashboard reads are too costly. No target or deployment action is implied.

### Document expiry review

`CRM_DOCUMENT_EXPIRY_REVIEW_ENABLED` and `CRM_MOBILE_DOCUMENT_EXPIRY_REVIEW_ENABLED` default off and require `CRM_DOCUMENT_VERSIONING_ENABLED` and its private version-chain collection. This source-only review shows expired documents and documents expiring in the next 30 elapsed days; dates display in Pakistan time. Replaced versions are excluded and unscanned records are labelled. It does not send reminders or customer messages. Global management sees a global queue; counselors see only enquiries they currently own. Restricted team managers require `CRM_TEAM_DOCUMENT_EXPIRY_REVIEW_ENABLED` and, on mobile, `CRM_MOBILE_TEAM_DOCUMENT_EXPIRY_REVIEW_ENABLED` plus the existing team-calendar session gates. Team access is limited to the current active team; native team metadata updates additionally require `CRM_MOBILE_TEAM_DOCUMENT_EXPIRY_UPDATE_ENABLED` and the existing team-calendar session gates. Managers can change status and expiry only for a scanned, current document; the app does not inspect document contents. Uncertain writes require targeted reconciliation before retry.

The counselor and team scans fail closed above 5,000 scoped enquiries and fetch document candidates in batches of 50 enquiry IDs, four batches concurrently. Empty or limited pages can result from changed access or replaced records. The list is a live view, not a snapshot; malformed expiry values are not included. Before enabling, verify the existing owner, expiry and lead indexes and the combined target query behavior, private version-chain schema, current assignment and revocation races, target load at realistic volumes, scanner state, and authenticated web/mobile workflows. No schema provisioning or deployment is implied.

### Native team document-expiry preview (source staged)

`CRM_MOBILE_TEAM_DOCUMENT_EXPIRY_PREVIEW_ENABLED` defaults off. It depends on the existing document-expiry, versioning, team-review and mobile-review flags, an active restricted team manager, and a scanned supported document. Coordinate API and native releases, validate the scanner, private storage, current team/lead access, replacements and viewer cleanup on a test device before enabling. Opening a system viewer gives that application a temporary copy that cannot be remotely revoked; the app attempts to remove its own copy on return. Source staging is not evidence that this is deployed or enabled.

### Mobile duplicate field comparison (source staged)

`CRM_MOBILE_DUPLICATE_FIELD_COMPARISON_ENABLED` defaults off and requires the mobile duplicate-review and shared duplicate-field-review capabilities. It exposes contact and attribution fields only to current global-management users during an online, no-store duplicate review. Coordinate the API and native releases and verify authorization, screen privacy and target behavior before enabling. Original submissions are unchanged; this comparison does not perform a merge.

Duplicate-derived shared-contact drafts additionally require `CRM_DUPLICATE_CONTACT_GUARD_ENABLED` (default off). The matching web/API and native releases must be coordinated: new clients offer draft preparation only when the server advertises the guard, and guarded saves check both enquiry versions under locks. Keep previous staged clients and draft URLs disabled until compatible versions and target lock/recovery checks are accepted. Ordinary shared-contact edits remain separately available under their existing controls.

### Assignment timestamp (source staged)

`CRM_ASSIGNMENT_TIMESTAMP_ENABLED` defaults off and requires the optional `leads.assignedAt` attribute to be provisioned and verified first. Coordinate every lead owner writer, including the dashboard, claim and routing workers, before enabling. Existing assignments have no backfilled date and display “Date not recorded”; this timestamp does not change first-response reminder timing. Current updated ownership writers clear previously stored dates when the flag is disabled and the owner changes. If older binaries or external writers run while this flag is disabled, previously stored dates can become stale; do not re-enable until an operator has reconciled affected values. No schema or production change is implied by this source update.

### Assignment-based first-contact timing (staged)

The worker and CRM can optionally start assigned first-contact working-time calculations at the recorded assignment date. `CRM_ASSIGNED_FIRST_CONTACT_FROM_ASSIGNMENT_ENABLED` and `CRM_ASSIGNMENT_TIMESTAMP_ENABLED` must both be `true`, in addition to the existing assigned-first-contact and connected-contact projection prerequisites. Both remain off by default. Missing historical assignment dates fall back to enquiry creation; malformed or future assignment dates fail closed. Existing notification identities and read state are retained; assignment-based long-running progress uses a separate identity.

Do not enable until the optional assignment field is provisioned, every owner-changing writer is coordinated and verified, and the web/API and worker run matching releases and flags. Previously generated notices may be hidden until the new timing is due. Rollback to receipt-based timing can reveal an existing notice sooner. Verify with isolated test records before release; no activation or deployment is implied by this note.

### Interrupted handoff: staged operator-selected repairs

`scripts/handoff-repair.mjs` is source-only and disabled unless `CRM_HANDOFF_REPAIR_ENABLED=true` is explicitly set in an isolated operator environment. It repairs explicitly selected non-delegated open/pending-recurring follow-ups and applications to the enquiry's current owner. Appointment repairs additionally require `CRM_HANDOFF_APPOINTMENT_REPAIR_ENABLED=true`; that gate defaults off. It never releases locks, changes the enquiry or its pending audit, or establishes that a handoff is complete. These restrictions require further target, calendar and operational acceptance before use.

Before considering use, independently stop all relevant writers and workers, drain in-flight and delayed requests to Appwrite, establish exclusive maintenance, verify a restorable backup and have an authorized operator review the specific pending audit, current enquiry owner/version and every selected record. The audit lacks a full pre-handoff manifest: the operator must establish why each selected change is correct; the tool cannot infer provenance. Do not use this tool on the paused Espo import. Inspect all retained lead, staff and calendar locks separately; this tool never releases them. Appwrite writes are not conditional and the tool's re-reads are safe only while exclusive maintenance remains effective.

Prepare a private JSON plan outside the repository with owner-restricted permissions. The shape is `{ "leadId": "...", "auditId": "...", "leadVersion": 1, "owner": "...", "reason": "...", "records": [{ "collection": "tasks", "id": "...", "owner": "...", "version": 1, "status": "Open" }] }`. Every record needs its reviewed current owner and version; use `cases` and an empty status for applications without a status field. Maximum 100 records; delegated tasks, unrelated owners and changed versions are rejected. Appointment entries additionally require the exact reviewed `startsAt`, `endsAt` and `status`. Booked appointments require an active eligible destination counselor and a complete conflict-free owner-calendar scan; scans stop rather than approve at the 1,000-record bound. A separate opt-in is required for appointment audit resolution too. Do not put real plans, audit files or customer data in the repository.

After completing the above verification, the operator runs the tool only with an absolute private plan path and a new absolute private audit path, plus `--confirm-stopped-and-requests-drained` and `--confirm-exclusive-maintenance`. Each intent and confirmed write is synced to a newly created owner-only audit file. A failed or lost acknowledgement stops the process; preserve the audit and investigate the exact record before taking any further action. A `repair-complete` entry confirms only the selected records, not the complete handoff, unselected appointment state, lock safety, or permission to restart. Review all linked records, appointments, pending audit and locks independently before deciding the next operational step. No automated lock deletion or restart is provided.

The staged repair now creates a deterministic pending CRM activity before each selected record write and confirms that activity after verifying the record. The CRM event identifies a supervised system repair; it does not authenticate or identify the human operator. Keep the private journal and operator authorization evidence together. An unconfirmed CRM audit creation prevents the record write; an unconfirmed completion after a write stops the run for manual reconciliation. A duplicate audit ID stops rather than repeating the change. Both the private journal and CRM activities require target and crash/recovery acceptance before use; never clear locks or repeat a repair solely because an activity is pending.

For a pending repair activity whose record outcome has been independently reviewed, the staged CLI also accepts `--resolve-collection`, `--resolve-record`, `--decision` (`applied` or `not-applied`), and `--declared-operator`, together with the same original private plan and both maintenance attestations. It checks the exact plan-derived audit, record, lead and source activity, confirms that the declared staff ID is currently an active global manager, and creates a separate pending/confirmed resolution activity. It changes audit events only, not the linked record or retained locks. The staff ID is an operator declaration made using a server key; it is **not authenticated human identity**. Retain independent authorization evidence. Lost acknowledgements or an already-completed/duplicate resolution stop for manual review. The path remains disabled and requires isolated target, crash and operational acceptance before use.

The staged repair rechecks every non-empty destination account and conservatively rejects restricted-manager destinations, including cases where another workflow might otherwise permit team access. Appointment inspection timestamps are stored values, not a confirmed calendar snapshot. Follow-up inspection classifications cover open and pending-recurring tasks only.

A separately disabled `CRM_HANDOFF_RESOLUTION_RECOVERY_ENABLED` gate permits the same supervised CLI to resume an already-created pending resolution activity with `--recover-resolution`, the original plan, collection, record, decision and declared operator. Both stopped-and-drained and exclusive-maintenance attestations remain mandatory. It validates the exact source audit, repair audit, resolution activity, linked record, lead and declared active manager; then updates only the matching audit events and records a new private journal. If the resolution activity is already confirmed and all evidence agrees, no CRM audit write is repeated. Missing or contradictory evidence, changed records or uncertain acknowledgements stop for manual review. A missing resolution activity is not created by this recovery mode. The declared operator is still not authenticated by the server key. No record update, lock release, worker restart or proof of full handoff is included. Target, crash and operational acceptance remain pending; do not enable in production on the basis of synthetic tests alone.

### Staged review closure of an original handoff audit

A third independent flag, `CRM_HANDOFF_AUDIT_CLOSURE_ENABLED`, defaults off. With `CRM_HANDOFF_REPAIR_ENABLED`, an independently verified stopped/drained writer set, exclusive maintenance and a reviewed private plan, `--close-handoff --decision applied --declared-operator <staff-id>` can stage closure of the original pending handoff audit only if the current lead matches every recorded after-field and version. It scans tasks, applications, appointments and lead activities twice; rejects missing source evidence, unknown statuses, live/pending ownership changes, delegated active tasks, mismatched owners, calendar conflicts and scans reaching 1,000 records per collection; and writes a separate pending/confirmed review audit. `--decision reviewed-prior` additionally requires `--acknowledge-incomplete-prior-state`. That mode records a **review**, not proof the handoff was never applied: the original audit did not capture a complete pre-handoff image. The declared active global manager is not authenticated by the server key.

This path changes audit events only and never changes linked records or releases retained locks. A pending review audit, ambiguous acknowledgement or interrupted closure must be manually investigated; no automatic retry or closure-audit recovery is implemented. The scan relies on complete, correctly indexed target queries and a known list of pending related operations; future writers and externally modified records require separate review. Verify optional task delegation attributes, target query/index behavior, calendar data, crash recovery, permissions and operator identity in an isolated target before considering activation. No production activation or target acceptance has been performed.


### Returning to follow-ups across web and Staff

This source change needs no schema changes, new flags, background jobs or external services. Keep current settings during rollout. Test on an isolated review candidate using [the return workflow](../docs/LEAD-WORKSPACE.md#return-to-a-follow-up-list). The existing filters and task delegation still require their separate acceptance. A limited task grant does not grant enquiry access. With delegation enabled, the task detail response includes an optional `enquiryAvailable` decision from the current access check. The client still opens the enquiry through the normal protected endpoint. An older API leaves the shortcut hidden for contact-only responses.

Use two roles to verify the filtered list, completion, contact-only restrictions, prior page, date cutoff, retry and sign-out. Repeat a read failure with [the disposable preview](../docs/PAIRED-PREVIEW.md#check-follow-up-navigation-and-recovery). If needed restore the previous reviewed CRM release and revert the matching Staff update independently. Return bookmarks are temporary. Inspect an uncertain task outcome before resubmitting it. No data restoration is required for a navigation rollback.

### Follow-up due filters: read-only readiness check

`CRM_TASK_DUE_FILTER_ENABLED` stays off until the staged web/native releases, current authorization and the target's string-date queries are verified. A server operator can run `npm run tasks:due-preflight -- --limit=10000` from the CRM checkout with the normal private Appwrite environment. The command reads open-task IDs and due dates but prints only aggregate canonical/other counts, a truncation flag and whether the manager and owner-scoped query shapes were accepted. It does not update tasks or enable the feature. Exit 0 means this bounded scan saw only canonical UTC millisecond strings and both query shapes were accepted; exit 2 indicates other date formats or truncation, and exit 1 indicates a configuration or query failure. The maximum scan limit is 100000.

This is a live scan, not a consistent snapshot: concurrent writes can change records while it runs. A clean result is not proof of full database integrity, access correctness, adequate query performance, or safe activation. If it is truncated or finds other formats, do not enable the filter; investigate privately and plan any correction separately. Check access and query performance with isolated records and coordinate mobile and server releases before any deployment.


For the separately gated follow-up type/priority filters, provision and verify the optional classification attributes and appropriate target indexes, then use `npm run tasks:due-preflight -- --limit=10000 --classification` to additionally probe manager and owner-scoped default-or-null query shapes. This probe does not prove index efficiency or consistent results under concurrent changes. Enable `CRM_TASK_CLASSIFICATION_FILTER_ENABLED` only after scoped target, legacy-default, browser and native acceptance; it also requires `CRM_TASK_DETAILS_ENABLED`.


Global-management follow-up owner filtering is separately controlled by `CRM_TASK_OWNER_FILTER_ENABLED`; team-restricted managers remain on their existing team queue. Before enabling, verify manager scope, current role rechecks and target owner indexes. The `npm run tasks:due-preflight -- --owner-filter` option additionally probes empty-or-null unassigned owner queries, including the due window. Add `--classification` to probe a combined owner, type, priority and due-window shape. The staged selector loads staff in pages and labels inactive entries; deleted staff records are not available in the directory. The check is read-only and does not prove query performance, scope or live concurrency safety.


The paged follow-up owner directory can be probed read-only with `npm run tasks:due-preflight -- --owner-filter --owner-directory`. This tests the first staff-directory query without printing names; it does not verify cursor pagination or authorization. Verify those separately on an isolated target before enabling.

Appointment service classification for existing appointments is source-staged behind `CRM_APPOINTMENT_SERVICE_TYPE_ENABLED` and the additional mobile gate `CRM_MOBILE_APPOINTMENT_SERVICE_TYPE_ENABLED`, both default off. The optional appointment `serviceType` attribute is not provisioned. Verify schema, authorization, concurrency, audit recovery and actual browser/device behavior before activation. Existing appointments are unclassified until explicitly updated; offline choices require an unexpired cached capability and online revalidation.

Customer payment references are incomplete source only. `CRM_PAYMENT_REFERENCES_ENABLED` defaults off; do not enable until the private collection, authorization, recovery, web and mobile acceptance are complete. No payment processing is implemented.

Customer payment reference mobile access additionally requires `CRM_MOBILE_PAYMENT_REFERENCES_ENABLED`; both flags default off. Private schema, private history schema, uncertain-write recovery and authenticated client acceptance remain incomplete.

Read-only owner payment inspection is separately gated by `CRM_PAYMENT_REFERENCE_INSPECTION_ENABLED` and, for mobile, `CRM_MOBILE_PAYMENT_REFERENCE_INSPECTION_ENABLED`. It reads a single record and history version plus at most 100 lead activities. Evidence may be incomplete or stale and does not prove an earlier write has stopped. It never modifies records or releases locks; supervised recovery remains unfinished.

The owner-only payment recovery queue is gated by `CRM_PAYMENT_RECOVERY_QUEUE_ENABLED`; native access additionally requires `CRM_MOBILE_PAYMENT_RECOVERY_QUEUE_ENABLED` and the existing mobile payment/inspection gates. The queue needs the source-defined activity event and payment-history state indexes, which are not provisioned. Results are bounded live evidence; overlapping or moving rows are possible. It never modifies records or releases locks.

Confirmed-write payment reconciliation is source-staged behind `CRM_PAYMENT_RECONCILIATION_ENABLED`, default off. It requires independently verified writer drain and exclusive maintenance, a private plan/journal and an active declared owner; human identity is not authenticated. It changes history/audit only and never releases locks. Absent writes, interrupted reconciliation and target acceptance remain unresolved; see `deploy/PAYMENT-RECONCILIATION.md`.

### Consultation confirmation and recovery

The existing `consultations` collection and original creation keys remain in use. The deployed CRM must include both the consultation form and `POST /admin/mobile/v1/consultation-receipt` before the phone can offer an explicit check. The mobile client detects support from history and retains same-request retries on older servers. Web recovery uses a same-tab session reference and requires HTTPS with browser storage. The mobile reference is scoped to the signed-in staff member and enquiry in SecureStore. Neither stores the session text or report rows.

Test in an isolated workspace with a counsellor and a manager. Record a completed session, interrupt its response, and read the saved status with the same staff account. Verify one entry and its credit after reassigning the enquiry. Check that the previous owner cannot access it. An unconfirmed lookup can also occur while a write is pending. Use the original save identity or request administrative reconciliation. Keep the existing report summary gate separate.

### Customer document email through Resend

This capability is switched off by default. The document history log and an internal follow-up remain independent of customer email. Installing this code alone must never initiate contact.

1. Deploy matching server and worker code on an isolated target first. Leave previous staff and digest opt-ins unchanged. Check that the worker runtime can import `scripts/document-email.mjs` and its two TypeScript domain dependencies. Install the schema additions using the scoped setup process after a reviewed dry run. Keep deployment logs private.
   ```sh
   node scripts/setup-appwrite.mjs --only=email_outbox
   node scripts/setup-appwrite.mjs --only=email_outbox --apply
   node scripts/verify-appwrite.mjs --only=email_outbox
   node scripts/verify-appwrite.mjs --only=email_events
   ```
2. Verify no public collection permissions. Confirm `case_category`, `due`, `provider` and the webhook suppression index, case snapshots, document version links when enabled, current communication preferences and CRM locks. The worker needs private read access to the current staff, leads, cases, checklists, document metadata, communications, version chains and events. It needs lock and outbox writes. Do not grant client access.
3. Use the existing verified Resend sender, signed webhook and suppression procedure above. Keep `RESEND_API_KEY` only on the worker. Configure the same `RESEND_FROM` and a dedicated random `CRM_DOCUMENT_EMAIL_SECRET` of at least 32 characters on the CRM and worker. Store it in the private environment. Rotating it invalidates outstanding approvals. Drain or reconcile the queue first.
4. Both processes need `CRM_CASE_CHECKLISTS_ENABLED`, `CRM_COMMUNICATION_PREFERENCES_ENABLED`, `ENABLE_RESEND_OUTBOX` and `CRM_DOCUMENT_REQUEST_EMAIL_ENABLED`. Configure `CRM_DOCUMENT_VERSIONING_ENABLED` consistently. The mobile capability also checks `CRM_MOBILE_CASE_CHECKLISTS_ENABLED` and `CRM_MOBILE_DOCUMENT_REQUEST_EMAIL_ENABLED` on the API server. Enable only on an approved test target after the prerequisites. Run the single existing email worker. A document-only worker filters for document jobs. Never run a competing outbox worker.
5. Open an application checklist as an authorised staff member. Only an outstanding, expired or replacement item with explicit email permission, preferred email channel and no restriction is eligible. A preview expires after ten minutes. Verify the address and exact message, then explicitly approve the test request. The delivery window is 09:00 inclusive to 18:00 exclusive in the recorded contact zone, with Asia/Karachi when absent. Invalid zones block the request. There are no attachments, public upload links or automatic follow-ups.
6. On isolated test data verify an interrupted queue response, a double click and competing approvals from two staff members result in a single request. Use **Check email status** before retrying. Verify cancellation before processing, a changed owner, revoked permission, a new document, a stale checklist and a blocked address. Require synthetic provider interception before running tests. Confirm old staff reminders and digests still work. Only use a designated test inbox for a separately authorised provider check.
7. Queued, accepted, delivered, bounced, complained, cancelled, suppressed, failed and review are different outcomes. The signed delivery event supports the delivered label. Acceptance does not prove delivery. A fresh request requires a new preview and is unavailable for a queued or uncertain job. An accepted job has a 24-hour cooldown. Investigate uncertain attempts by their private reference without creating a replacement. Avoid sharing recipient, payload, webhook or key data in diagnostic output.
8. To pause, stop the email worker and disable both customer email gates on the CRM. Preserve pending rows. Review the shared queue and any in-flight provider requests privately before restarting. A worker without the customer feature suppresses document jobs it processes. Restore the prior tested server and worker together if needed, leaving additive fields intact. No setup, provider call or rollout is implied by this guide.

The paired development preview and its `/__preview/connection` recovery controls are loopback test tools. Keep ports 4173 and 8091 out of the VPS and Nginx configuration. Only the authenticated CRM service belongs behind the live CRM hostname.

## New Espo leads during cutover

Use the [one-way Espo reader and aggregate status handoff](../docs/ESPO-ONGOING-SYNC.md). The bridge is an isolated one-shot command. Its read-only preview can identify missing history and later arrivals. Do not put integration credentials, global write flags, migration inputs or journals in the web release. The optional admin panel only reads an owner-protected aggregate file. No new Nginx location or database schema is required.

### Older unread reminders

The inbox reuses existing notification records, current staff permissions and linked work. The personal and team Staff reminder GET routes accept an optional `seek=unread` with the next page cursor. The reply contains only the previous-page cursor for the selected results and whether unread work was found, more pages remain or the end was reached. The ordinary list is fetched again under the current account. Existing Staff builds continue using the unchanged list. Newer Staff clients can scan at most four normal pages if an older CRM returns its ordinary list instead of the new reply.

No new schema, account, key, feature flag, delivery provider or background job is required to read existing reminders. New reminders still depend on the separately configured worker. On a non-production copy, exercise both a personal inbox and the restricted team reviewer, including denial after a change to membership. Confirm a single acknowledgement changes only the notification, a failed subsequent GET can be retried, and the linked follow-up remains open. A previous CRM build can still read the same notification records. This is source guidance and does not authorise a rollout or sending any reminders.

### Personal overdue preview and return to reminders

The revised CRM and Staff preview uses the existing personal read endpoint. The CRM requires `CRM_OVERDUE_DIGEST_ENABLED`. Staff additionally requires `CRM_MOBILE_OVERDUE_DIGEST_ENABLED` and the capability advertised in its inbox. Preserve the installed settings. This change needs no new collection, index, scheduled task, sender or delivery switch. With task delegation off, the CRM links to the owning enquiry. With delegation enabled a current task grant permits only its existing task detail.

For acceptance, use disposable accounts and synthetic data on an isolated target with sends disabled. Run the older unread → overdue page two → task → return → inbox path in [paired preview](../docs/PAIRED-PREVIEW.md) and on the candidate. Check an empty page, a temporary read failure, task completion, revoked access, changed team and a delegated task. Confirm current assignments, the staff time zone, return focus and that viewing did not change reminders or email preferences. Stop if the target cannot be isolated. Keep this separate from email activation, mobile publication and production rollout.

### Appointment agenda and saved meetings

Use the release process in [DELIVERY.md](DELIVERY.md). The schedule work is source only until the operator verifies an isolated target. Do not deploy the workspace branch or change public Ghost routing. No new attributes or outbound deliveries are introduced. Existing calendar, availability, service, attendees, reminders and saved-draft switches remain independent.

- Check the target can filter by appointment end time with owner, booked status and start-time order, plus stable reference ordering and team queries. Confirm prior and future bookings, current meetings, page two, a long title and the same-day return on the target Appwrite version. A task preflight does not check these appointment queries. A missing dated query must lead to a visible unavailable state with All records accessible. The saved agenda can fall back to a partial future-only snapshot on an older store. Treat missing or incomplete results as a rollout gap.
- Check an old Staff client without a window and a new client against the current and previous servers. Require the new server to enforce selected-enquiry versions. Exercise lost access and a reassignment before a booking. Validate that search terms stay out of routes, shared caches and logs. Disable request-body and query logging for staff data in the proxy and application monitoring.
- On a disposable account, confirm scope, enquiry selection, one booking, conflicting times, outcome, attendee/service and reminder changes. Verify automatic Today refresh after a confirmed save and no replay when its read fails. Check an expiring offline snapshot, a cold restart and a retained draft on the authorised signed device. Keep sends disabled. Verify the old entry point still works before a controlled rollback.
- Roll back web/API and Staff independently. Reconcile any uncertain creation or edit against the stored appointment and activity before retrying. Do not recreate bookings, reset data, change schema, run an import, enable a worker or publish an update in this procedure.

## Application deadline queue and Staff compatibility

This source checkpoint changes CRM and Staff API behaviour. It adds no collection, environment switch, scheduled sender or worker. Keep existing capability flags. Check the current target backup and release evidence using the delivery runbook before any approved rollout. Test on staging with isolated records and mail delivery disabled.

1. Check the existing cases collection for the scope queries used by `app/admin/case-list.server.ts`. Exercise exact stage and active-stage lists plus a lower and upper deadline bound, deadline ordering, and the permitted owner or lead filters. Test the restricted team cursor separately. Verify page two and a closed case. Record only status, query shape and aggregate counts. Check target index availability before planning any separate schema work.
2. Verify `/admin/applications` and the matching Staff `applications` request with `caseList=1`. Staff opts in to filtering before pagination. Unflagged clients keep their previous contract. An unsupported filtered query should show recovery or HTTP 503. Date windows are anchored in Pakistan time. A team page keeps reference-order cursor semantics and sorts visible rows only.
3. Verify the personal agenda with at least two cases on the same enquiry. If a stage-index query is rejected with HTTP 400, Today can retry the existing owner and deadline query and label the result limited. It drops closed cases. A denied scope must never trigger that retry. No current appointment or deadline index is proved by the follow-up preflight.
4. Exercise scoped staff, a manager and a restricted manager. Include reassignment, a stale version, an unavailable reviewer, a cancelled checklist, an expired filter and a lost reply. Confirm no email or worker action is implied by a case update. Verify Android build, channel, signed session, existing drafts and saved-view refresh separately before a mobile update.

Keep CRM deployment, public site, mobile update, schema/index changes and imports independent. Reverting the app release cannot undo a confirmed record change.

For a site already using tracking and case tasks, verify the existing case tracking version and case plus lead task query with ordered due time and task ID. The API adds display context and a case identifier to acknowledgements. An older client can ignore the extra fields. Check a multiline tracking save, the linked task return and the restricted team boundary. Do not activate disabled tools as part of this check.
