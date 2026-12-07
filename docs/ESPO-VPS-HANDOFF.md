# Espo migration: VPS handoff

The live CRM has been reachable, but its authenticated mobile workspace did not advertise the eleven Espo-only statuses on the last check. The user has authorized migrating the leads; deployment itself remains an operator action. The CSV and private mapping are on the user's Mac, not automatically on the VPS. Do not print or copy credentials or customer records into Git or chat.

## First inspect the existing checkout

In the actual CRM checkout (the user reports its folder is named `main`), record only the current Git commit, branch and clean/dirty status:

```sh
git rev-parse HEAD
git branch --show-current
git status --short
```

Do not reset a dirty checkout. Fetch updates and compare the deployed commit with the reviewed migration source; the repository's public `main` and the CRM feature branch have different histories, so do not assume that switching to either branch is a safe release. Keep the existing website and CRM processes intact until the exact release diff and rollback procedure are reviewed. The staged source currently lives on `codex/crm-workspace`; it includes other staged features, so do not deploy its entire head blindly.

## Release acceptance

Prepare a compatible release against the actual deployed revision, including the original Espo status values, scoped display of source fields and imported-date labeling. Review related lead status filters, counselor authorization and versioned edits, then run the appropriate tests and build. Preserve a rollback reference and the existing runtime configuration. Deploy only through the authorized VPS process, preserving Nginx/TLS and the public site. Verify the exact deployed revision and, with a staff test session, confirm that the mobile workspace advertises all eleven additional Espo statuses and that the web lead UI accepts them. Close the test session. Do not expose account or applicant information in the verification transcript.

## Import and reconciliation

The target Appwrite schema and empty lead count were checked read-only, but they can change. The Mac-side migration scripts, current limits and recovery instructions are in `docs/ESPO-LEAD-MIGRATION.md`. Before writing, recheck the exact target, source mapping, current lead count, counselor scope, backup, status support, source opt-out/consent handling and concurrent CRM writers. A source-scoped importer lock does not stop normal intake. The source export contains separate leads with repeated contacts; preserve them as distinct records. The staged importer requires explicit enablement and a private new journal; do not run it until its target and recovery gates are accepted.

After the authorized import, compare the count and source identity of every exported lead, assignments and status values, inspect any conflicts, and keep EspoCRM active until reconciliation and user acceptance. Source timestamps have no explicit timezone; do not infer one. The CSV does not include all related activity and attachments.
