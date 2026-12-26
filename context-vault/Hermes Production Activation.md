# First push deployment · 26 December 2026

The website and CRM candidates both passed their verification and Ubuntu rehearsal jobs. The release jobs were skipped. The VPS operator must verify activation. See [[06 Deployment]] and [[Sessions/2026-12-23-push-deploy]].

Copy the following block as one message. Check that neither release branch has moved before using it.

```text
Hermes, please finish the one-time GitHub Actions setup on my existing ProConsulting VPS. After activation a successful push to main should update proconsulting.uk and a successful push to crm-production should update crm.proconsulting.uk and the Staff API. Keep crm-workspace for tests only. Work on each service independently, CRM first.

Use codeproconsulting/main on GitHub. Use these exact first-release revisions.
SITE_SHA=293c5689e903f0126dc112c255aeb9ac1858a583
CRM_SHA=67e9ae439b94329cce43150e9ba110e68a84dc28

Use my authorized operator access and a new private directory outside both active checkouts. Never pull, reset, clean, install dependencies or build in either active checkout. Use a bare fetch limited to the two heads with --depth=1 --no-tags. Match both SHAs and verify the repository and owner IDs, 1222281986 and 264601047. Confirm the verify and rehearsal jobs on the exact commits at https://github.com/codeproconsulting/main/actions/runs/51314366508 and https://github.com/codeproconsulting/main/actions/runs/51903843750. Stop and report any changed revision before activating it.

Read deploy/HERMES-CICD.md and deploy/DELIVERY.md from the pinned website commit using git show. Follow all seven sections of the first file and the operator guide, including target discovery, tested backups, private runtime configuration, restricted read-only deploy keys, installation, Nginx, activation, live verification and rollback. In section 2 add --depth=1 to the review fetch. Use depth-one initial fetches for both mirrors to avoid copying private historical data. Verify both release trees exclude mutable runtime files. Keep GitHub owner permission, read-only deploy keys, job identity, backup restore evidence and controller prerequisites separate. Use official SSH host keys. Run source inspection as an unprivileged user. Preserve existing PM2 processes, local edits, data, workers and routing for other services. Do not change the repository visibility, rewrite history or rotate keys yourself. Flag unresolved exposure or keys for the owner. Never activate the website without first confirming how it stores enquiries, draining writes and protecting the authoritative copy. If the backend differs, keep the website on its current upstream and continue the CRM checks independently.

During section 3, on first installation only, after installing the controller and confirming read-only SSH access as each ship user, seed each empty private service mirror before running prepare. For website use SERVICE=website, BRANCH=main, EXPECTED=$SITE_SHA. For CRM use SERVICE=crm, BRANCH=crm-production, EXPECTED=$CRM_SHA. Verify that the existing mirror remote is the approved GitHub repository. Use this block once per empty mirror in a trusted Bash shell, aborting on errors.

set -euo pipefail
case "$SERVICE/$BRANCH" in website/main|crm/crm-production) ;; *) exit 1 ;; esac
mirror="/srv/proconsulting-delivery/$SERVICE/source.git"
ship="pc-ship-$SERVICE"
read_mirror() { sudo -u "$ship" -H env GIT_TERMINAL_PROMPT=0 git --git-dir="$mirror" "$@"; }
test "$(read_mirror remote get-url origin)" = "git@github.com:codeproconsulting/main.git"
refs=$(read_mirror for-each-ref --format='%(refname)')
test -z "$refs"
read_mirror fetch -q --no-tags --depth=1 origin "refs/heads/$BRANCH:refs/remotes/origin/$BRANCH"
test "$(read_mirror rev-parse "refs/remotes/origin/$BRANCH")" = "$EXPECTED"

If a mirror already has refs, inspect it privately and preserve it. Do not reinitialize it or overwrite prior deployment state.

Complete sections 4–7 in order. Confirm anonymous requests to /_pc/delivery/v1 return HTTP 403 with no-store on each configured HTTPS host. Enable each verified VPS controller and its matching GitHub Actions variable independently. Dispatch the workflow on the correct branch, verify a successful release job, HTTPS revision header, live slot, login and API checks, then dispatch the same SHA again to prove it reports unchanged. Count a deployment only if the release job completed successfully and the public header and private status both match the reviewed SHA. Recheck the head before enabling each service and before dispatch. If a head changed, pause that service and get a fresh reviewed commit. Do not create a dummy commit, migrate data, alter Appwrite schemas, trigger imports, switch Ghost, change currency, activate workers, send messages or publish any mobile update.

If a permission or prerequisite is missing, complete safe preparation and identify the exact missing action without exposing secrets or records. Report each host's before and after revision, Actions URL, health checks, active slot, both switch states, rollback readiness, remaining blockers and whether future verified pushes are automatic.
```
