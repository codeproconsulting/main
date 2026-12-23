# Push delivery for ProConsulting

[One-time Hermes instruction](HERMES-CICD.md) · [Workflow](../.github/workflows/delivery.yml) · [GitHub Actions](https://github.com/codeproconsulting/main/actions/workflows/delivery.yml)

## What goes live

This is one web repository with two independently versioned services. A branch selects the application. The existing VPS continues to own its domains, certificates, settings and storage. Enabling a deployment switch is a production action.

| Push in `codeproconsulting/main` | Service | Original loopback | Release slots | Receiver | GitHub Actions variable |
|---|---|---|---|---|---|
| `main` | Public website at [proconsulting.uk](https://proconsulting.uk/) | 3000 | 3110 and 3111 | 3190 | `PC_WEBSITE_DELIVERY` |
| `crm-production` | Staff CRM and mobile API at [crm.proconsulting.uk](https://crm.proconsulting.uk/admin/login) | 3001 | 3120 and 3121 | 3191 | `PC_CRM_DELIVERY` |
| `crm-workspace`, `release-delivery` | Verification and isolated Ubuntu rehearsal only | — | — | — | none |
| Pull request | Source checks only | — | — | — | none |

A direct push or merge to a production branch starts release checks. The delivery job runs only after verification and the installer rehearsal succeed and the matching variable is exactly `enabled`. The corresponding VPS controller must be enabled too. GitHub can replace an older pending job with a newer one for the same service. The VPS checks the branch head before work, after building and immediately before switching. A superseded job cannot intentionally deploy an older commit. See [GitHub concurrency](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency).

The production CRM branch is an explicit promotion boundary. Preserve the existing Git history. Only advance it to a reviewed, tested compatible release. Never merge the entire CRM development line into the website branch to trigger a release. For the first rollout, pin the chosen head and compare its requirements against the live installation. If further work on the development line is incomplete, use a scoped candidate built on the current CRM release. For ordinary release work, a tested fast-forward promotion to this branch triggers deployment, subject to branch protections. If a review is required, merge the approved change there instead.

The following remain separate operations with their own acceptance checks.

- Appwrite collection or permission changes, imports, CSV writers, schema repairs, financial currency changes, background jobs and external communications. Delivery runs no migrations, workers or mail commands.
- The existing public site uses Ghost and its local intake route. A CRM release does not move public forms or articles to Appwrite. Keep the Ghost source until its acceptance checks pass.
- The native Staff repository and Expo release process. The CRM host provides the Staff API. A web push alone cannot update the installed mobile UI. Publish only a compatible runtime after the API pilot. A change to native modules requires another compatible signed binary. See [Expo runtime versions](https://docs.expo.dev/eas-update/runtime-versions/).

## Trust and isolation

A GitHub-hosted runner checks the tracked tree, frozen installs, production dependency advisories, typecheck, build, application tests and controller tests. The CRM also runs private Chromium fixtures. An isolated Ubuntu runner installs the actual controller twice, checks account boundaries, builds a temporary local commit, switches both PM2 slots through local Nginx, rejects anonymous requests and tests the original fallback. This includes preparation under an operator shell with a restrictive file mask. The public website and CRM must keep private pages out of shared caches and omit public marketing tags. The runner has no production environment or production deploy key. The Ubuntu test script is exclusively for hosted test runners.

On a production branch, only the release job may request a short-lived [GitHub OpenID Connect identity](https://docs.github.com/en/actions/reference/security/oidc). It submits a zero-body HTTPS POST to the exact path `/_pc/delivery/v1` on the selected domain. The VPS verifies the issuer and signature with GitHub's public keys. It checks the audience, expiry, owner and repository identities, workflow, event, branch, revision, run and attempt. Each service accepts only its own delivery identity. Polls are authenticated GET requests for the same run and attempt. No caller-supplied commands, filenames, target hosts, archive URLs, SSH keys or application credentials enter this protocol.

On review branches a separate isolated job tests the real GitHub signature with a dedicated test audience. Neither live receiver accepts its audience or branch. The job submits and polls a loopback recorder with that identity. It contacts only GitHub and the local recorder.

The VPS fetches from the fixed repository with a read-only deployment key. The checked-out workflow and trigger must match the separately installed versions. The VPS rejects tracked private paths, non-regular source entries or the wrong application tree. Only the selected source and lockfile enter the build. The app receives the resulting build, dependencies, server entry point and package metadata. Runtime configuration and mutable data remain outside releases.

The controller is installed once under `/opt/pc-delivery`. An application push cannot install a different privileged helper. The limited sudo rules list exact helper actions per account. GitHub write access to a production branch still confers the ability to run application code with that service's privileges. Restrict production pushes to approved maintainers, disable force pushes and deletion, and review dependencies and sensitive paths. Use [protected branches or rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) where available. If branch policy requires reviews, deployment follows the merge. If policy or repository plan prevents safe control, restrict repository writers and resolve the gap before enabling.

| Identity per service | Permitted work | Isolation |
|---|---|---|
| `pc-ship-SERVICE` | Read its Git mirror, store the release journal and invoke a fixed service-specific helper | No runtime or build settings, no private website data |
| `pc-build-SERVICE` | Read the source archive and public build settings, install dependencies and build in scratch | No sudo, Git identity or runtime files |
| `pc-app-SERVICE` | Run one PM2 process per slot, read runtime settings and access approved private storage | No delivery or Git credentials, no modifying releases |
| Root operator | Install reviewed programs and units, authorize recovery, configure the existing HTTPS hosts | No executing the application or its package scripts as root |

Each `SERVICE` above is literally `website` or `crm`. PM2 runs in the foreground under systemd with a separate PM2 home per slot. Avoid global PM2 actions. Old PM2 processes continue serving until the first verified switch and remain available for recovery.

## Checks before enabling

The procedure assumes a Debian-style systemd host with system Nginx, Node 24, npm, PM2 runtime and the existing ports listed above. It uses a root-owned, read-only archive of the reviewed delivery code. It does not handle container-managed edge proxies or rewrite vhosts. See [the installation handoff](HERMES-CICD.md) for configuration, Git access, Nginx includes, private file adoption and first activation.

Under `/srv/proconsulting-delivery/SERVICE`, protect `source.git/`, `state/`, `work/`, `scratch/`, `shared/` and `releases/`. Keep old installation backups elsewhere. Place public build settings in `shared/build.env` and service-only runtime settings in `shared/runtime.env` with permissions 0600 and the correct owner. The files must use Node environment-file syntax without shell substitution. Never put privileged values into Vite variables or execution flags. The builder may bundle the public Vite settings.

- Website build accepts `VITE_APP_URL`, `VITE_GHOST_API_URL`, `VITE_GHOST_URL`, `VITE_GHOST_CONTENT_API_KEY` and `VITE_GOOGLE_SHEET_SCRIPT_URL`. The public Ghost API URL and read-only Content API key are required. Preserve currently active integrations and use only publishable client values. Keep any Ghost Admin key out. Website runtime accepts an optional owner-only `APPLICANT_ADMIN_TOKEN` and `VITE_APP_URL`. Generate the former privately using 32 cryptographically random bytes encoded as unpadded base64url, store in a password manager and deliver to the owner only through an authorized secure channel. If unset the legacy enquiry console is disabled. The public form can still save records. Local owner sessions are short-lived, host-only and process-local. A website release or restart requires signing in again to that console. These sessions are separate from staff authentication.
- CRM build accepts only the same public names, usually empty. Preserve the existing valid server-only Appwrite endpoint, project, database, least-privilege application key, session secret, dashboard origin, feature switches and actual external storage paths. Never copy worker-only keys, sender credentials, setup keys or shell startup options. Keep `CRM_OFFICE_CURRENCY` aligned with verified data. A PKR cutover needs its own checks. Check approved staff installers, CSV job storage and external status paths as the new runtime identity. A path under a protected home directory may require a planned external location and ownership adjustment. Keep one authoritative store per workflow.
- The service supplies the bind address, port, runtime surface, production mode, revision header, previous static assets and website data directory. The installer leaves both services paused. The `prepare` command can prebuild the current branch before storage adoption, with no traffic change. Finalize public settings first. Releases are cached by SHA. To change public settings after building, use a new reviewed application commit. Never replace the files of a running release.

## Routine checks and rollback

Use the service name in place of `crm` where needed. The journal records the last 128 attempts. It contains revisions and stages only.

```sh
sudo pc-delivery crm status
sudo pc-delivery crm check
sudo systemctl is-active pc-delivery@crm
sudo nginx -t
```

The receiver accepts no parameters, upload body, or query string. Anonymous requests should return 403. It is normal for login and API probes to require the real hostname. Only the original upstream may omit the revision header. The CRM login must be ready and private, the workspace must reject an anonymous read, and the manual enquiry endpoint must reject a GET. The public site must show the branded homepage, original logo and protected owner sign-in surface. Verify a representative Ghost article and any existing lead intake integration separately. A successful release checks both loopback and the public HTTPS hostname with a unique query, without submitting any customer changes. Verify the running SHA from a trusted network.

```sh
curl --fail --silent --show-error --dump-header - --output /dev/null https://crm.proconsulting.uk/admin/login | grep -i '^X-Proconsulting-Release:'
curl --fail --silent --show-error --dump-header - --output /dev/null https://proconsulting.uk/ | grep -i '^X-Proconsulting-Release:'
```

A failing preflight or build leaves traffic on the existing release. The first successful build uses blue. Subsequent pushes use the inactive slot and keep the previous release and its assets. After a failed live check, the controller restores the old upstream and verifies it. A restart during cutover replays recovery from the private journal. Service-specific reloads share one Nginx lock. [Nginx reload behavior](https://nginx.org/en/docs/control.html) allows old connections to drain. See also [PM2 process configuration](https://pm2.keymetrics.io/docs/usage/application-declaration/).

```sh
sudo pc-delivery crm pause
sudo pc-delivery crm status
# When phase is idle and the previous target is known good
sudo pc-delivery crm rollback
sudo pc-delivery crm status
```

A pause rejects new deliveries and prevents pending releases from switching at their next check. A request already switching may finish. The rollback command pauses, drains the controller, checks the prior slot, restores it, verifies public health and leaves delivery paused. Never restore a database, change Git history, remove a lock or delete records as part of code rollback. Do not revert the commit that stops tracking private data in a way that puts the file back into Git. On the first website rollback the original upstream rejects submissions and hides historical admin URLs. Keep it read-only until the authoritative shared file is reconciled or a corrected release is active. The old process must never write to a stale copy.

| Observation | Action |
|---|---|
| Release skipped | Check event, exact branch, both GitHub and VPS switches and successful prerequisite jobs. |
| Preflight failed | Verify identity and branch reachability, pinned workflow and trigger, Nginx, storage permissions, running SHA, disk and previous health. Test private service configuration without printing it. |
| Paused, stale, or lost acknowledgement | Read the journal. Never assume a cancelled runner stopped an accepted deployment. A stale run cannot advance the branch. Wait for the newest successful run or dispatch the correct branch again. |
| Automatic recovery or failed canary | Confirm serving SHA and prior slot. Keep writes protected, correct the release, then use a new verified attempt. |
| `recovery_required` | Pause delivery and inspect the real Nginx target, slot services and journal privately. Restore the recorded live route using the trusted fixed helper only after verifying its health. Restart the matching receiver to finish recovery and recheck status. Never hand-edit or delete its state. |
| Re-enable after a hold | Confirm no in-flight release and a verified target. Use `sudo pc-delivery crm check`, then `sudo pc-delivery crm enable` and a fresh workflow run on the intended branch. |

Treat controller, workflow, trigger, schema and operating system changes as reviewed infrastructure maintenance. Pause both controllers, drain them, compare the reviewed new code and installed files, preserve the old programs, units, snippets and state, test on a disposable host, and replace only reviewed files under root control. Keep the journal version compatible. The installer refuses to overwrite different installed logic. A routine push never rewrites its own trust policy or Nginx configuration outside the fixed target include.
