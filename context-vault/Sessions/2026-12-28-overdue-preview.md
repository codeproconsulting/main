# Keep your place in the overdue preview

[[../Session Wall]] · [[../Feature Ledger]] · [[2026-12-28-reminder-inbox]]

## Scope

W043 and the corresponding M015 review. Show personal overdue items, page status, a way back after opening work and an explicit way to retry a failed page. Keep the inbox scope when closing the preview. Preserve personal and delegated access, protect uncertain settings, and keep viewing and sending independent. No worker, external email or delivery changes.

## Implemented

- CRM preserves the originating inbox view and older page, checks assignment, staff scope and the enquiry again, opens existing task detail when available and falls back to the owning enquiry when appropriate. The preview re-reads on return. Keyboard focus goes to the matching task or page status. Empty, partial and failed reads keep ways to navigate.
- Staff opens a separate personal view. A single accessible target displays the subject and local due time. Re-entry restores the page and highlights the last task, or explains that it has moved. In-flight saves block conflicting navigation. Email preferences remain independent and explicit.
- A changed role, changed team or pending revocation prevents the personal page from being disclosed. A revoked owner invalidates the delegated task grant. Invalid task data and stale responses cannot replace the current Staff view.

## Local verification

CRM typecheck, 1,256 tests and production build passed. The synthetic browser exercise covered keyboard acknowledgement, narrow and desktop return, page two, completion and the original inbox. Staff `216f5d6d` passed typecheck, lint, 715 tests, Android compatibility and Android/iOS exports. The local Android API 36 exercise completed a task on the second page, saw seven rows become six and returned to the older inbox. The final compact layout displayed six complete rows on the tested screen, and Android Back restored the highlighted item and unread page in order.

No email or worker run, target mutation, import, production promotion or mobile publication. See [[../06 Deployment]] for the live verification boundary and [[../Session Wall]] for continuation.
