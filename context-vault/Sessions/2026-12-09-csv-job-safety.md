# MIG-CSV-JOB-SAFETY-01

The staged web/native CSV review workflow now clears job-specific confirmation, status, reconciliation, inspection and retention evidence when a different job is staged or a status check begins. Unconfirmed request or job-action failures also clear these values; the operator must check current status and confirm again before retrying. Successful requests clear old evidence too. Staged-job messaging now explains that checking status reveals available next actions; merely reviewing or staging does not import leads.

Focused synthetic web/native interactions cover uncertain requests, required fresh status and new confirmation. This is client-side safety, not proof of worker shutdown, target quiescence or durable import recovery. The original Espo import and retained locks were not changed. Actual worker, target, browser/device and release acceptance remain pending. [[../Feature Ledger]]

CRM verifier passed typecheck, full tests and build. Native typecheck, lint and 285 tests passed; native commit `eb02759` remains local. No target worker or device acceptance has occurred.
