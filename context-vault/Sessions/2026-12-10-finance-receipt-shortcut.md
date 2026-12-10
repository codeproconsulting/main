# Mobile Finance receipt shortcut

After a confirmed mobile expense write, the owner can open the existing receipt workflow for that expense. Confirmed device-draft writes return the same ID to the Finance view. The existing native receipt capability selects native attachment or the secure browser handoff. Status-only reconciliation does not expose an ID and does not offer a shortcut.

Synthetic interaction tests cover direct action visibility and saved-draft ID propagation. Scanner configuration, authenticated target, physical device, deployment and OTA remain unverified. No lead import action was taken.

The combined screen flow verifies the receipt action after device-draft submission. Missing or malformed confirmation IDs are treated as uncertain and do not clear an attempted device draft.
