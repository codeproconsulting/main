# Paste into Hermes: ProConsulting Espo status release

I need the live ProConsulting CRM to support the original Espo lead statuses before staff edit the imported leads. Work on my existing VPS; preserve the running public website, CRM, Appwrite, Nginx, TLS, PM2 configuration and all local documentation changes. Do not print or send `.env` values, API keys, passwords, sessions, applicant records or raw command output containing them. Do not delete or change the source Espo CRM records.

The focused release candidate is GitHub branch `espo-compat`, commit `e6417be`, whose parent is `6456c0d87181c81d35532859c1f963ce4b34b601`. The last reported live PM2 process was `proconsulting-crm`, using a checkout named `main` at that parent commit in detached HEAD state. That checkout had modified `context-vault/03 Implementation Status.md`, `context-vault/06 Deployment.md`, and `context-vault/session-state.json`, plus an untracked `context-vault/Changes/2026-11-27-crm-deployment.md`. These facts may have changed: verify them again and preserve all current local work.

The GitHub default branch `main` is a separate public-site line and does not contain this focused release. The broader `crm-workspace` branch contains many additional staged features, several disabled or not yet accepted on the target. **Do not deploy that entire branch as part of this migration.** A branch does not have to be named `main` to deploy: fetch the reviewed `espo-compat` candidate and use the verified release method below. Do not merge or force-push either branch. If the live state differs from the known parent or the candidate conflicts with local changes, stop and report the exact non-secret Git state instead of guessing.

## 1. Inspect and protect the live installation

Locate the actual PM2 checkout and verify which process runs the public site and which runs the CRM. Report only process names, working directories and executable paths; avoid dumping PM2 environment variables. In the actual CRM checkout:

```sh
pwd
git rev-parse HEAD
git branch --show-current
git status --short
git remote -v
git fetch origin main crm-workspace espo-compat
git rev-parse origin/espo-compat
git diff --name-status 6456c0d87181c81d35532859c1f963ce4b34b601 origin/espo-compat
```

Confirm the candidate resolves to `e6417be`, has the reported live commit as its parent, and that its changed paths do not overlap any modified or untracked local paths. Preserve the existing four reported files and any later changes. Never use `git reset --hard`, `git clean`, force push, or a checkout that overwrites them. Capture a rollback reference to the actual running commit, retain the current working application build, and record the PM2 configuration and deployment procedure privately. This focused candidate changes application code and tests only; it contains no database schema migration, backfill or data rewrite. A database restore exercise is not a prerequisite for preparing and releasing this code-only update. Keep database backup and restore verification as a separate operational task, and do not alter Appwrite or its data as part of this release. If code rollback is needed, the older CRM still lacks the imported Espo status options: keep imported leads read-only until a compatible version is restored.

## 2. Prepare and validate the focused release

If and only if the live checkout is still at the candidate's parent and all local changes can be preserved, prepare the exact `e6417be` tree using your existing safe deployment procedure. A separate release worktree may be used if it can reuse the existing private configuration without exposing or committing it; do not replace the public website's process or guess a new port. If using the existing checkout, Git must accept the transition without overwriting local changes; a refusal is a stop condition. Keep the previous release available for rollback.

Run the candidate's applicable typecheck, tests and production build with the VPS's existing private runtime configuration. Confirm that the public website and CRM can continue serving during preparation. Preserve the current Nginx routing for `proconsulting.uk`, `crm.proconsulting.uk`, and Appwrite. Do not add or alter environment values in Git or chat.

## 3. Release and verify

Deploy only the focused, validated CRM candidate through the established PM2 procedure, using the existing CRM process, working directory, port, environment and reverse proxy. Reload/restart only the appropriate CRM process, and report the exact running commit. Confirm Nginx remains valid and both public website and CRM respond as expected. After deployment, verify the web lead stage selector, mobile API status list and scoped access with an authorized staff account if a test session is available, without exposing account or applicant information; close the temporary session. Lack of staff credentials is not a reason to request or reveal passwords: report authenticated verification as pending, and the operator on the other computer can perform it separately. Do not claim that staff can safely edit imported leads until those checks pass.

The import on the operator's computer was paused at the user's request and has a private journal; **do not start, resume or replace it**. Do not edit imported leads until the status-compatible release is verified, because the older edit form can silently default an unrecognized status to `New`. Do not delete, clear or override any importer locks or journals. Coordinate other lead writers during later reconciliation.

Report: (1) prior and deployed commit, (2) whether every pre-existing local change was preserved, (3) tests/build results, (4) public site and CRM smoke results, (5) status-option and scoped-access verification, and (6) any blocker. Treat a pushed branch as source availability, not proof of deployment. If you cannot safely perform any step, stop before it and explain what remains.
