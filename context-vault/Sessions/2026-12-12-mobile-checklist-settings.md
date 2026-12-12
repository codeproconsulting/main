# Native checklist template settings

Global managers can maintain reusable document checklists on web, and staff can apply them to applications on web/native. This continuation stages separately gated native manager creation, editing and activation by service, destination and existing document categories. Existing applications retain their selected snapshots.

The mobile API reuses the shared service's current-role checks, version checks, audited writes and retained-lock behavior for uncertain mutations. Synthetic HTTP tests cover gate, counselor denial, manager creation, invalid category, stale versions and deactivation; native interaction tests cover category selection, creation and uncertain-write freeze. The first native interaction fixture failed because its label helper did not handle text fragments; the helper was corrected and the focused rerun passed. Actual Router/background/role changes, Appwrite storage and audited recovery, device and coordinated release acceptance remain pending. No production data or configuration was changed.

Native commit `0f200c7` is local only. Native typecheck, lint and 435 tests pass.

## Return-to-app access

Native commit `af3b327` is local only. When the screen is disabled and later available again, native source now requires a fresh manager/template version check before editing or saving. An unchanged record preserves in-memory edits; a changed version stays locked, and revoked access invokes the existing denial path. Synthetic component tests cover all three. Actual Router, process death, physical device and target acceptance remain pending.

The native partner and communication-template settings screens use similar in-memory editors; their return-to-app revalidation should be reviewed separately before release. This checklist-specific change does not establish their lifecycle behavior.
