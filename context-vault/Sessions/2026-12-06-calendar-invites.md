# CAL-INVITE-01 — appointment calendar files

The approved plan calls for downloadable calendar invitations. Implement scoped, explicit calendar file generation for web and native, avoiding private notes and automatic delivery. Real device/target acceptance and provider synchronization remain separate. [[Feature Ledger]]

MOB-MANUAL-DRAFT-01 remains staged with Router/device/process-death and target acceptance open. [[2026-12-05-manual-draft]]

## Staged implementation and limits

Web serves an authenticated, private/no-store ICS download. Native requests the same scoped content, rechecks the appointment version and opens a private temporary file in a compatible viewer, clearing it on normal return or next startup. File content includes title, time and location, excluding internal notes. Downloads and other apps may retain their copies. Synthetic checks cover UTC/escaping/folding, access revocation, cancellation, stale versions and cleanup failures. Native typecheck, lint and 141 tests passed; native commit `8004cb0` is local only.

Both feature gates are default-off. Actual target/browser and Android/iOS calendar import remain unverified, including whether iOS Quick Look offers import. No automatic invitation or provider sync, infrastructure change, APK or OTA publication occurred.
