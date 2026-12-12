# Native manager settings after return

The native partner directory and communication-template settings editors now require fresh manager access and an unchanged selected-record version after being disabled and restored. An unchanged record keeps unfinished edits; a changed or missing record remains locked, while revoked access invokes the denial path. Partner revalidation checks the original page and search, and conservatively locks if the entry is no longer on that page.

Synthetic interaction checks cover preserved edits, changed versions and revoked access for both screens. Actual Router/background transitions, account changes, physical device, Appwrite target and release acceptance remain pending. These changes do not alter server authorization or enable feature gates.

Native commit `13e8e33` is local only. Native typecheck, lint and 442 tests pass.
