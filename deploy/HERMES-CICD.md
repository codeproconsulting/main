# One-time Hermes instruction for the existing ProConsulting VPS

Use this entire document as my instruction to install, verify and activate GitHub push delivery for the two existing web services. Execute the work on the VPS. Report the real results and finish each safe service independently. Read [the operator guide](DELIVERY.md) in the same reviewed revision. Use shell tracing off, a private work directory and a restrictive umask for operator files. Do not send me secrets, applicant information, authentication material, environment values or raw logs.

## 1. Discover and protect the current deployment

1. The existing repository directory is named `main`. On 31 December Hermes reported the active PM2 process `proconsulting-crm` on `286c3663` and rollback `6456c0d8` with four local documentation changes. The proposed delivery controller and mirror were absent. Follow [the scoped Espo handoff](../docs/ESPO-VPS-HANDOFF.md) for that independent operation. The public process was called `proconsulting-main`. Treat those as hints. Discover the actual process owners, working directories, current Git revisions and dirty paths, existing systemd/PM2 boot behavior, Nginx include graph, loopback upstreams, TLS, DNS, cache and worker owners. Inspect sensitive output only in private. Do not paste an environment, PM2 dump or full Nginx configuration into chat. Preserve modified and untracked vault files.
2. **Never pull, reset, stash, clean, check out another revision, run a build or install dependencies in an active checkout.** The new revisions stop tracking mutable enquiry records. The working website may have the only current copy. Never use a Git copy as production data. Preserve the actual website file, current Appwrite data and storage, configuration, PM2 startup, current upstreams, Nginx files, worker paths, import journals and locks. Confirm the existing private backups can restore to an isolated location. Do not restore anything over live data. Verify the active file type and count privately. No exports, imports, lock clearing, currency changes, new workers, email, permissions migrations, app distribution or Ghost cutover.
3. Check whether the public site currently uses local `data/applicants.json`, an Appwrite intake route, a separate API or a mix. The provided website release expects local data plus existing configured integrations. If the live public site depends on a different backend, preserve that site and its routes and pause only website delivery pending a compatible branch. Do not downgrade an Appwrite form to a local form. CRM rollout can continue independently. Check the legacy website admin and React Router data URLs are blocked at the edge during preparation and rollback. Never request, print or cache actual records to test it. Preserve CRM subdomain access.
4. The code assumes system Nginx on a Debian-style systemd host, HTTPS for both domains, the original HTTP backends bound to loopback 3000 for website and 3001 for CRM, and free loopback 3110, 3111, 3120, 3121, 3190 and 3191. No new public port is required. Verify both local and public base responses, valid certificates, loopback-only listening, healthy Appwrite, available RAM and sufficient free disk for the mirror, npm cache, builds, rollback and private storage. Preserve other domains and upstreams including Ghost, Appwrite and ACME. Do not replace an existing edge or redirect all hosts. If the topology differs, prepare the equivalent reviewed configuration and do not switch that service until the actual upstream is verified.
5. Check for old automated pull jobs. Preserve their configuration. Prevent only a confirmed conflicting ProConsulting auto-deployer from racing this pipeline during activation. Do not stop unrelated jobs. Check the current repository visibility with the owner. Treat historical tracked applicant data as a separate incident. Restrict access through the owner, review copies and arrange a separately approved history cleanup. No force pushes, rewrites or deletion here. Confirm runtime keys have been rotated through the private secret manager.

## 2. Verify the intended source without modifying running directories

Use the canonical repository `codeproconsulting/main` on GitHub. Confirm its numeric repository ID is `1222281986` and owner ID `264601047` under an authorized account. Use the two release commits provided in the handoff. The intended public website branch is `main` and the intended CRM and Staff API branch is `crm-production`. The development branch `crm-workspace` only runs checks. Never merge it into the website. Keep the standalone native app separate.

Use an isolated directory as an unprivileged operator with read access. In Bash, fetch approved heads without checking out older files. Set `SITE_SHA` and `CRM_SHA` to the full reviewed revisions from my prompt. Do not hardcode an old deployment example.

```bash
set -euo pipefail
umask 077
unset GIT_TRACE GIT_TRACE_PACKET GIT_CURL_VERBOSE
work=$(mktemp -d)
git init -q --bare "$work/review.git"
review() { git --git-dir="$work/review.git" "$@"; }
review remote add origin git@github.com:codeproconsulting/main.git
review fetch --quiet --no-tags origin refs/heads/main:refs/heads/main refs/heads/crm-production:refs/heads/crm-production
test "$(review rev-parse refs/heads/main)" = "$SITE_SHA"
test "$(review rev-parse refs/heads/crm-production)" = "$CRM_SHA"
review diff --quiet "$SITE_SHA" "$CRM_SHA" -- deploy/delivery .github/workflows/delivery.yml
for revision in "$SITE_SHA" "$CRM_SHA"; do
  test -z "$(review ls-tree -r --name-only "$revision" -- data .env migration-reports)"
done
```

If either head moved, establish the new approved SHA and its successful GitHub checks before activation. Verify `verify` and `rehearsal` are green on each exact release commit. A previously skipped `release` is expected before opt-in. Inspect [Actions](https://github.com/codeproconsulting/main/actions/workflows/delivery.yml). If using an authorized GitHub CLI account, inspect only the sanitized run status, job names and SHAs. Confirm Actions and hosted runners are available, the workflow is enabled on the default branch, and both production variables are initially disabled or absent for a first setup. Never disable another working installation or reset an established journal.

Confirm who can push to the production branches. Preserve existing stronger protections. Restrict writer access to intended maintainers, protect against deletion and force pushes and require review where available. Keep checks and review in place. Do not create a second daily task, install a production self-hosted GitHub runner, store a personal token in the repo or add an unauthenticated webhook. The release job uses short-lived GitHub OIDC and the VPS only needs read access to fetch.

## 3. Install the controller once, with delivery paused

Ensure system-wide Node 24, npm, PM2 including `pm2-runtime`, systemd, Nginx, git, tar, curl, CA certificates, openssh-client, sudo, visudo, util-linux, coreutils, and iproute2. Use approved package sources and the existing stable Node installation if compatible. Install any missing runtime alongside the current one without changing the executable used by live PM2 processes. Test as a service user with a clean PATH. A root-only NVM directory is unsuitable. The build and PM2 units use `/usr/local/bin:/usr/bin:/bin`. Review the installer and exact source diff before using root. Confirm the existing controller is absent or identical.

```bash
archive=$(sudo mktemp -d /var/tmp/pc-reviewed.XXXXXXXX)
review archive "$SITE_SHA" .github/workflows/delivery.yml deploy/delivery |
  sudo tar -xf - --no-same-owner -C "$archive"
sudo chmod -R go-w "$archive"
sudo env -i PATH=/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin /bin/bash "$archive/deploy/delivery/bootstrap.sh" install
sudo nginx -t
sudo pc-delivery website status
sudo pc-delivery crm status
```

The installer creates service accounts, checked controller files under `/opt/pc-delivery`, the isolated Git mirrors, account-specific environments, constrained sudo helper, units, rate zones and Nginx snippets. It starts the two loopback delivery receivers paused and leaves serving vhosts untouched. It may be rerun with identical files. If it reports an existing configuration or a conflicting file, review and preserve it. Never replace installed programs from an unreviewed checkout. Never run `deploy/delivery/test/ubuntu.sh` on this VPS.

For each service, configure its own **read-only** GitHub deploy key for `pc-ship-website` and `pc-ship-crm`. Use the account home under `/var/lib/`. Reuse only an approved key dedicated to that service. If missing, generate an Ed25519 key under its own private `.ssh`, never print the private key, and use existing authorized GitHub repository administration to add only the public key as a read-only deploy key. Never grant write access. Ensure SSH is noninteractive, uses only that identity and verifies GitHub against [official host fingerprints](https://docs.github.com/en/authentication/connecting-to-github-with-ssh/githubs-ssh-key-fingerprints). Do not turn off host-key checking or trust unsourced scan results. Verify read-only access to the precise branch from the ship account with `git ls-remote --exit-code`. Do not copy an existing privileged login or personal key into the service.

If a trusted operator already has GitHub CLI administration permissions, this is the registration pattern for each newly created key. Use the operator's session only. Use unique titles and check first to avoid duplicate registrations.

```bash
for service in website crm; do
  ship=pc-ship-$service
  home=/var/lib/$ship
  sudo install -d -m 0700 -o "$ship" -g "$ship" "$home/.ssh"
  if ! sudo test -e "$home/.ssh/id_ed25519"; then
    sudo -u "$ship" ssh-keygen -q -t ed25519 -N '' -C "pc-$service-read" -f "$home/.ssh/id_ed25519"
    sudo cat "$home/.ssh/id_ed25519.pub" > "$work/$ship.pub"
    gh repo deploy-key add "$work/$ship.pub" --repo codeproconsulting/main --title "VPS $service read"
  fi
done
```

When administrative access is unavailable, complete safe local preparation and provide the owner with the exact private public-key file paths, [deploy-key settings](https://github.com/codeproconsulting/main/settings/keys), missing non-secret variable names and remaining commands. Do not ask for credentials in chat. Resume from the verified step after the owner authorizes the keys. Do not enter website maintenance until GitHub and SSH access are ready.

## 4. Prepare both applications before a traffic change

1. Use the service files described in [the operator guide](DELIVERY.md#checks-before-enabling). The private files are `/srv/proconsulting-delivery/SERVICE/shared/build.env` owned by `pc-build-SERVICE` and `runtime.env` owned by `pc-app-SERVICE`. Keep 0600. Fill them from the existing private configuration using a private editor or secure secret-manager delivery, with no terminal echoes. Do not copy a whole environment file into build settings. Keep build-time Ghost settings public and read-only. Never bundle customer data, Appwrite server credentials, session secrets, Resend secrets or signing keys. Retain only already approved feature flags and actual currency settings.
2. Confirm CRM schema compatibility using the read-only metadata checks from the reviewed CRM commit, in a private temporary inspection directory. See `deploy/STAFF-ANDROID.md`, `deploy/CRM-DEPLOYMENT.md` and `deploy/FINANCE-PKR.md` on the CRM branch. The commands include `node scripts/check-staff-schema.mjs --group=workspace`, then relevant enabled module groups, and `node scripts/check-finance.mjs` when Finance is in use. Run only inspected read-only commands with the required private access. No enabling extra features, applying setup scripts or changing database permissions. If an essential module is incompatible, keep the current CRM release and report the exact missing prerequisite. Confirm current Staff clients remain supported. Existing workers must remain compatible and single-instance on their known release. Do not migrate worker jobs as part of this action.
3. Prepare both candidate builds while original traffic is still active. Run `sudo pc-delivery website prepare` and `sudo pc-delivery crm prepare` independently. Compare printed SHAs to the intended heads. These commands are for the first installation before activation. They neither read applicant files nor route traffic. Do not proceed to a site cutover with an unverified revision.
4. Check for storage needs outside the release tree. The new identities must be able to use the same authorized storage. Protect CSV jobs, signed installers, status files and their permissions. Use a coordinated migration only with explicit owner approval. Never copy a running queue, change an Appwrite API key's scopes as a shortcut, move a lock or distribute the APK.

## 5. Integrate Nginx on each existing HTTPS host

Back up the relevant vhosts and include files first. Keep the current HTTPS configuration, certificate renewals, proxy limits, login throttling, domain redirects, dashboards, downloads, static assets and unrelated services. Verify `/etc/nginx/conf.d/pc-delivery-zones.conf` is loaded exactly once in the existing HTTP context. Add the matching receiver snippet **inside** each existing TLS server block for the exact domain. Do this first without changing the existing app location.

```nginx
# On crm.proconsulting.uk only
include /etc/nginx/snippets/pc-crm-receiver.conf;
# On proconsulting.uk only
include /etc/nginx/snippets/pc-website-receiver.conf;
```

The two includes belong in different servers. Keep each release header visible. If a CDN serves the domain, bypass HTML caching on the owner paths, CRM paths and health probes. Purge any legacy cached admin HTML and React Router data responses without requesting customer data. Proxy the exact path without redirect, login challenge, CDN caching, authorization-header stripping, body rewriting or request logging. Preserve all other edge protections. Verify the existing edge and local proxies do not log authorization. Test `sudo nginx -t` before each `sudo systemctl reload nginx`. Verify both domains still serve their expected pages. For each receiver, anonymous GET and empty POST must return 403 and a no-store response. Use only the response code, never request signed identities manually. If the exact location is intercepted, inspect vhost ordering, the default location and any CDN configuration. Stop that service if secure HTTPS delivery is impossible.

In each existing app-proxy location replace **only** the old application `proxy_pass` with the matching target include. Never include a target at server level. Preserve all host and origin checks, upgrade headers where required, path and query forwarding, body limits and timeouts. Remove duplicate proxy header declarations. Each effective location must override forwarded Host, scheme and real IP, not accept them from public clients. Keep CRM private responses out of all caches. Retain the CRM routing allowlist for login, login data, mobile sessions, admin, admin data, manifest, assets, logo and other existing app routes.

```nginx
# Replace only the CRM upstream in every CRM app location
include /etc/nginx/snippets/pc-crm-target.conf;
# Keep the existing CRM proxy-header include or its equivalent
```

For the website, edit only the verified app locations on the apex and any serving www host. Leave Ghost, Appwrite, media, separate form/API upstreams and ACME locations alone. The original website target blocks legacy admin access and all new application writes. **Reload this target only in the short coordinated website cutover in step 6.** The normal setting after a successful release has a single loopback proxy pass. A representative website app location has these directives, alongside any necessary existing settings.

```nginx
location / {
    include /etc/nginx/snippets/pc-website-target.conf;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_cache off;
}
```

Check the actual CRM and public hosts still use their original backends before the first release. Keep the revision response header visible. Inspect the exact response to a non-customer probe and assure the CDN bypasses cache for checks. Do not probe an unprotected legacy admin by retrieving real data.

## 6. Activate independently and verify immediately

Start with the CRM if ready. Only after the corresponding receiver, vhost, runtime, storage and branch checks pass, run the following under the authorized operator. Use [repository Actions variables](https://github.com/codeproconsulting/main/settings/variables/actions), never repository secrets, for the two plain switches. The `gh` CLI commands are equivalent to creating each non-secret variable and running **ProConsulting delivery** on the selected branch in Actions.

```bash
sudo pc-delivery crm check
sudo pc-delivery crm enable
gh variable set PC_CRM_DELIVERY --body enabled --repo codeproconsulting/main
gh workflow run delivery.yml --ref crm-production --repo codeproconsulting/main
```

Track the newly dispatched run by branch, event, time and SHA. Use `gh run watch RUN_ID --exit-status --repo codeproconsulting/main` or watch the exact run in Actions until verification, rehearsal and release all succeed. Confirm `sudo pc-delivery crm status` is idle on the approved revision, `nginx -t` succeeds, and the public revision header, login, mobile workspace 401, manual enquiry GET 405, private cache policy and permitted user sign-in work. With approved test access check existing team restrictions, a read-only Finance view and Staff API compatibility. Never create real leads, payments or sessions for other people. Record any gated check for which a session is unavailable.

For the website, minimize maintenance. Prepare the candidate and complete the initial green GitHub checks before draining. Once all checks and GitHub access are ready, replace the legacy website upstream with its protected target include, run `nginx -t`, reload gracefully and verify writes to all affected entry points are blocked. Wait for existing connections and requests to finish. Confirm exclusive writer control and verified backups. Identify the **real original** `data/applicants.json` from the live process working directory. Never initialize an empty file over a missing, ambiguous or damaged source.

```bash
sudo pc-adopt-website /absolute/verified/live/data/applicants.json --writers-drained --restore-tested
sudo pc-delivery website check
sudo pc-delivery website enable
gh variable set PC_WEBSITE_DELIVERY --body enabled --repo codeproconsulting/main
gh workflow run delivery.yml --ref main --repo codeproconsulting/main
```

Substitute the verified real path above. The copy is exclusive and checked privately. If a destination already exists, reconcile it privately and avoid any overwrite. Keep the previous app's writes blocked. Watch the website deployment to completion. Confirm the public revision header, homepage, asset requests, featured Ghost pages, existing form rendering, any www redirect and that the owner console cannot return records anonymously. Check that both private HTML pages omit public analytics and use private, no-store caching. Verify the adopted file is still the authoritative file and reconcile the count without exposing data. Do not post a fake customer, trigger tracking or send anything to a third party. Notify the owner if a separate approved test submission is required.

## 7. Prove delivery, recover safely and report

After each successful service, dispatch the same approved branch once more. Confirm the receiver reports an unchanged deployment without starting duplicate apps or workers. Subsequent pushes to the corresponding production branch now follow the same path automatically. No one needs to log in and pull. Never create a dummy production commit solely to demonstrate this.

If something fails, pause only the affected service with `sudo pc-delivery SERVICE pause`. Inspect `sudo pc-delivery SERVICE status` and the private journal. Do not assume a lost job reply means the deployment stopped. Check the actual live revision and Nginx route before any retry. A failed live probe should automatically restore the preceding upstream. If a successful release needs reverting, verify the previous slot and use `sudo pc-delivery SERVICE rollback` while idle. It leaves delivery paused. Never roll back twice without checking what is live. On first website rollback the original site is read-only for safety. Keep new records in the shared file and restore full intake only after confirmed reconciliation or a corrected release. No restores over live data. For initial setup failures before any switch, restore only the previous route and only after proving the original file is still authoritative and no other writer exists. Keep unauthenticated legacy admin blocked. See [incident handling](DELIVERY.md#routine-checks-and-rollback).

Return a concise, redacted report per domain including the discovered original and live SHAs, branch, GitHub run link, check results, active slot, verified public release header, Nginx result, applicant storage protection, backup verification, status of the two delivery switches, unchanged dependencies, remaining blocked checks and any exact owner action. Say explicitly whether tested production pushes are automatic **for each service**. Never mark a skipped deployment as live. Do not expose records, raw diagnostics, secrets or private settings.
