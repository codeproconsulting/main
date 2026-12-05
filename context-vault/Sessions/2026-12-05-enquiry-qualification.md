# CRM-QUAL-01 — qualification and lost reasons

Implement the approved structured qualification result and lost reason across web and native, preserving original intake and existing closure/audit behavior. Start by inspecting the existing lead lifecycle and scope rules. Target, deployment and device acceptance remain separate.

Scoped source for qualification result, lost reason and contextual notes now exists across web, API and native. The record is independent of stage and original intake, and duplicate records are read-only. Focused synthetic tests cover access, conflicts, revocation, uncertain writes and client integration. Target/browser/device acceptance remains pending.
