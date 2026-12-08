# Espo migration: VPS handoff

The live CRM has been reachable, but its authenticated mobile workspace did not advertise the eleven Espo-only statuses on the last check. The user has authorized migrating the leads; deployment itself remains an operator action. The CSV and private mapping are on the user's Mac, not automatically on the VPS. Do not print or copy credentials or customer records into Git or chat.

## First inspect the existing checkout

In the actual CRM checkout (the user reports its folder is named `main`), record only the current Git commit, branch and clean/dirty status:

```sh
git rev-parse HEAD
git branch --show-current
git status --short
```

Do not reset a dirty checkout. Fetch updates and compare the deployed commit with the reviewed migration source; the repository's public `main` and the CRM feature branch have different histories, so do not assume that switching to either branch is a safe release. Keep the existing website and CRM processes intact until the exact release diff and rollback procedure are reviewed. The staged source currently lives on `crm-workspace`; it includes other staged features, so do not deploy its entire head blindly.

## Release acceptance

Prepare a compatible release against the actual deployed revision, including the original Espo status values, scoped display of source fields and imported-date labeling. Review related lead status filters, counselor authorization and versioned edits, then run the appropriate tests and build. Preserve a rollback reference and the existing runtime configuration. Deploy only through the authorized VPS process, preserving Nginx/TLS and the public site. Verify the exact deployed revision and, with a staff test session, confirm that the mobile workspace advertises all eleven additional Espo statuses and that the web lead UI accepts them. Close the test session. Do not expose account or applicant information in the verification transcript.

## Import and reconciliation

The target Appwrite schema and empty lead count were checked read-only, but they can change. The Mac-side migration scripts, current limits and recovery instructions are in `docs/ESPO-LEAD-MIGRATION.md`. Before writing, recheck the exact target, source mapping, current lead count, counselor scope, backup, status support, source opt-out/consent handling and concurrent CRM writers. A source-scoped importer lock does not stop normal intake. The source export contains separate leads with repeated contacts; preserve them as distinct records. The staged importer requires explicit enablement and a private new journal; do not run it until its target and recovery gates are accepted.

After the authorized import, compare the count and source identity of every exported lead, assignments and status values, inspect any conflicts, and keep EspoCRM active until reconciliation and user acceptance. Source timestamps have no explicit timezone; do not infer one. The CSV does not include all related activity and attachments.

## Focused release candidate prepared from the reported VPS revision

The user reported the live process `proconsulting-crm` at detached commit `6456c0d87181c81d35532859c1f963ce4b34b601`, with local changes in three context-vault files and one untracked deployment note. Preserve all four files. A narrowly scoped candidate is available at commit `e6417be` on `origin/espo-compat`; its parent is the reported live commit. It changes only CRM status/lead-detail/mobile API code, focused tests, and a new non-conflicting session note. It does not update the three modified files or the untracked note. Local typecheck, 194 repository tests, build, and a synthetic scoped mobile-stage filter passed. This is a release candidate, not a deployment or import.

When the user authorizes rollout, Hermes should fetch and verify that the current live revision and local status still match the reported state, compare `git diff --name-status 6456c0d e6417be`, preserve a rollback reference, and choose a release method that preserves the dirty documentation. Git's refusal to overwrite a dirty path is a stop condition, not something to bypass. Do not reset, clean, stash away or discard those notes. Run the applicable server tests/build using the existing private environment and preserve the website, Nginx and current PM2 configuration. After rollout, verify the exact running revision and authenticated workspace status options and scoped lead editing; then coordinate import and reconciliation. A pushed candidate is not evidence of deployment.

The staged import command supports a separate current Espo export for full row comparison, or the explicitly accepted reviewed-export option when the user chooses the older snapshot. A passing comparison cannot prove the export is fresh or that Espo has stopped changing; obtain it independently and retain the existing coordination and reconciliation gates. No automatic production import is performed.

## Clarification after VPS review

The user paused the separate lead import. The focused `e6417be` diff contains no database schema migration, backfill or data rewrite. The status-only application release may be prepared and deployed with a verified code/config rollback path without making an Appwrite restore exercise a prerequisite; database backup/restore assurance remains a separate operational concern. Do not touch the suspended importer, its locks, its journal or Appwrite data. If staff credentials are unavailable on the VPS, report authenticated checks as pending so the operator can perform them separately; do not request credentials in chat. Reverting to the old CRM would restore its unsafe status-edit behavior, so imported leads must remain read-only until the compatible release and authenticated checks pass. See `docs/HERMES-ESPO-RELEASE-PROMPT.md`.
