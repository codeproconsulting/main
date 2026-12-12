# Native internal appointment notes

The web appointment editor already stores internal notes. This continuation stages a separate gated mobile detail read and versioned edit with current appointment/enquiry scope, lead/staff/calendar locks and private audit metadata. The native editor preserves an unsaved draft on an uncertain response and requires reload before retrying. Notes are excluded from the existing calendar invitation; no content is copied to audit events.

Synthetic service and HTTP tests cover gating, no-store responses, scope denial, stale versions, invalid input, lost write acknowledgement and audit privacy. Native interaction checks cover editing and unconfirmed-save freeze. The first local command attempted to edit server files from the mobile directory and failed before modifying them; paths were corrected before verification. Actual Router/background, target concurrency and audit recovery, device and coordinated release acceptance remain pending. No target data or production configuration was changed.

Native commit `7fa8714` remains local. Native typecheck, lint and 444 tests pass.
