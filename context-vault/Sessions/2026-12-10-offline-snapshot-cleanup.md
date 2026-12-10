# Offline enquiry snapshot expiry cleanup

Native source deletes expired, validly parsed saved enquiry snapshots for the currently signed-in account and configured origin when that account reads its saved enquiries. Unknown data, other accounts and other origins are retained. Deletion failures are reported instead of claiming cleanup. Expired bytes can persist until the account next reads snapshots or saved data is cleared; no background timer is implied.

Six synthetic storage checks and native typecheck, lint and 362 tests pass. Native commit `24ae3c2` is local only. Physical-device secure-storage behavior, target, deployment and OTA remain pending. Team case-review source remains staged with authenticated rendered and release checks pending; see [[2026-12-10-team-case-review]].
