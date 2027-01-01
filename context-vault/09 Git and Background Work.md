---
tags: [git, scheduling, operations]
updated: 2027-01-01
---
# Git and background work

## 1 January 2027 · Hosted service test diagnostics

The workspace delivery job still runs the serial service suite. Failures now produce a GitHub annotation scoped to a test file and line with a short category. The hosted reporter excludes free text, nested error output, HTTP bodies and command lines. Local runs keep the normal Node spec reporter. Preserve the workflow and trigger pins. See [[Changes/2027-01-01#Batch rehearsal and hosted checks]].

29 December · The application checkpoint at `74a6a3a7` and Staff `41110f03` used the requested SSH signing identity. [Hosted workflow 52415775860](https://github.com/codeproconsulting/main/actions/runs/52415775860) passed verification, identity checks and the Ubuntu rehearsal. Release was skipped. The following Staff report checkpoint `cbcc60f5` is also signed and confirmed on its remote. See [[Sessions/2026-12-29-consultation-return]].

## Project author and signing · 29 December

Use `vzyree619` for new commits in both projects. Local Git configuration in each repository now selects the project author and SSH key. The two author maps preserve published commit IDs. Git mailmap-aware history resolves 745 earlier CRM and 463 earlier Staff commits on the checked branches. GitHub can still associate raw historical objects with the old account. Do not rewrite protected shared history. The CRM identity checkpoint `562580bb` passed [hosted verification](https://github.com/codeproconsulting/main/actions/runs/52409561376) with release skipped. The Staff identity checkpoint was `4b1f0c65`. Local SSH verification passed. GitHub identified the requested account but did not recognise the key as a signing key when checked. Authentication and signature verification are separate.

28 December · [[Sessions/2026-12-28-appointment-agenda]] pairs CRM workspace source with Staff `f6590a7b`. The previous CRM workspace `a181a103` passed [run 52272628717](https://github.com/codeproconsulting/main/actions/runs/52272628717) with release skipped. Keep pushes to reviewed release branches separate from source checkpoints.

## Reminder delivery boundary · 28 December

[[Sessions/2026-12-28-overdue-preview]] follows the successful inbox checks on `crm-workspace` and Staff source on `main`. No activation or background job is part of preview navigation. Track the CRM verification run separately from the VPS candidate and the Staff channel.

## Follow-up queue and inbox · 28 December

Staff `c82f905f` and `a49986cc` are on the Staff repository's main branch. CRM `5d9f7584` is on `crm-workspace`. Its [verification run](https://github.com/codeproconsulting/main/actions/runs/52258719639) timed out when reopening a saved enquiry. [[Sessions/2026-12-28-reminder-inbox]] includes the saved-version fix and subsequent evidence. Source branches and the VPS release heads remain separate.

## Follow-up checkpoints · 28 December

Task totals were pushed to CRM workspace `12ac1e6c` and Staff `fb8b2046`. [Hosted checks](https://github.com/codeproconsulting/main/actions/runs/52246827544) verified the source with release skipped. Staff return support followed on `c82f905f`. [[Sessions/2026-12-28-follow-up-return]] records the associated CRM change. Both reviewed release refs remain separate. No publishing, new scheduled tasks or worker changes.

## Remote heads · 26 December

[[Changes/2026-12-26]] · Website main stayed at `293c5689`. After review and a successful workspace run the CRM branch advanced by fast-forward from `1a2be240` to `67e9ae43`. Both target branches passed verification and rehearsal. [[Hermes Production Activation]] records the pinned revisions. Subsequent crm-workspace checkpoints are for verification only.

## Release branches · 23 December

[[Sessions/2026-12-23-push-deploy]] · The current public website line is `main`. Reviewed CRM releases use `crm-production`. Use `crm-workspace` for source checkpoints. Both production branches can trigger traffic changes after service-specific activation. See the [push workflow](../.github/workflows/delivery.yml) and [operator guide](../deploy/DELIVERY.md). The public integration uses a dedicated review branch and merge commit. Preserve a local-only rollback ref when a historical commit contains private files. Do not rewrite history, alter a live checkout or run release actions from a maintenance heartbeat.

The Staff application's own main branch and Expo channel stay separate. When the hosted workflow and server are installed, a developer laptop is unnecessary for delivery of an already-pushed change.

## User-authorized workflow

The user requested pulling new GitHub work and periodic commit/push checkpoints. Fetch before substantial implementation, inspect upstream changes, preserve local work in a commit, integrate with focused conflict review, rerun checks, and push the development branch. Keep source and the session wall together.

The branch is `crm-workspace`. The initial implementation checkpoint is `46baa46`; the verified upstream merge checkpoint is `27013ec`. Both were pushed to GitHub. The repository now uses its existing project-specific ProConsulting SSH identity through local Git configuration, without changing global SSH configuration. Integration includes the 16 main commits through `407977c`, preserving public destination, service, location, and assessment changes. The user now explicitly authorizes merging accepted, feature-tested work into main. Preserve a rollback reference to the previous main before a reviewable merge. Staged CRM modules must not be included just because they compile. Follow `docs/RELEASE-AND-ROLLBACK.md` for release isolation, local testing, merge, and data-safe recovery.

Never commit `.env`, API keys, private original exports/settings, applicant records, or ignored migration reports. Do not force push. Keep the current feature and unfinished acceptance criteria in [[Session Wall]].

## Current scheduled work

The daily 09:00 Asia/Karachi heartbeat is **documentation maintenance only**. It is local and requires this computer and the app to be running with the repository available. It does not build features and cannot work against this folder while the computer is off. The user does not need to be present during an eligible unattended run; limits, missing information, or approvals can still interrupt progress.

## Laptop-off development

A published Codex Cloud environment can provide its own repository workspace; local files, `.env`, browser logins, and VPN access do not transfer automatically. A separately configured always-on VPS runner or GitHub Actions workflow is another possible execution location. No cloud feature-building environment, VPS coding runner, or GitHub Actions coding schedule has been configured here.

Before scheduled implementation, configure its execution location, repository branch, secure access, cadence/timezone, usage budget, and review boundaries. Each run should read the session wall, work on one bounded feature, run acceptance checks, update the handoff, commit and push a development branch, and report blockers. Deployment and public content cutover remain separate actions.

Sources checked 29 October 2026: [Scheduled tasks](https://learn.chatgpt.com/docs/automations), [Codex environments](https://learn.chatgpt.com/docs/environments/modes), [Codex GitHub Action](https://learn.chatgpt.com/docs/github-action).

## Tested-feature merges and rollback

On continuation, the user authorized merging tested features into main. `rollback/main-2026-10-29-407977c` preserves the existing main baseline; each later release must preserve its own prior-main ref. The development branch contains staged modules, so merge only an isolated accepted candidate or complete the remaining acceptance checks first. A branch alone is not a deployment rollback; see `docs/RELEASE-AND-ROLLBACK.md`. CMS-02 readiness is complete with 32 tests/build/typecheck; the public provider and production deployment have not changed.

The CRM branches were renamed to `crm-workspace` and `espo-compat` on GitHub and locally. The user asks for descriptive names and only necessary release isolation.

## Staff source

Staff `3aa6a69` was pushed to the existing mobile main on 21 December. A local rollback branch preserves `fca0109`. The separate CRM workspace still contains staged features and is not a safe blanket merge to production. See [[Changes/2026-12-21#Staff workflow checkpoint]].

The sibling checkout `../Proconsulting-App` uses `main` tracking `origin/main` in `codeproconsulting/proconsulting-app`. Earlier notes about local-only `mobile-staff` describe the period before the 17 December push. [[Changes/2026-12-20]] records the checked revisions. See [[06 Deployment]] for the separate installer and CRM rollout.
