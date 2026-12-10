# Personal mobile timezone refresh

Source stages cross-device preference refresh for ordinary staff on an online foreground Today or More screen. Account identity, workspace generation and the original local preference are checked before applying a response; protected drafts and stale/background requests are not overwritten. A protected draft also prevents a late authorization error from clearing it. Existing team-only refresh remains separate. An unchanged timezone preserves the existing session object to avoid unnecessary downstream resets.

Refresh is deliberately skipped on other screens or while protected; it retries on a later eligible transition. The saved offline workspace may retain its previous timezone until a normal workspace refresh. Synthetic account-switch, newer local preference, draft and background checks plus native typecheck/lint/368 tests pass. Native commit `111a6f1` is local only. Real lifecycle/device, target and release acceptance remain pending. No schema, deployment or OTA action.

Continuation: a synthetic interaction using the actual navigation guard confirms that a delayed timezone response cannot replace an active draft; a later eligible transition can refresh. Native test commit `c532226` is local only. Full workspace/device and target checks remain pending.
