# Finance spending breakdown

Status: web and native source implemented and synthetically tested; target and device acceptance pending. Native commit `1a28bd8` remains local.

The owner can expand a breakdown of currently filtered monthly active expenses by category and payment method in both clients. Each group shows a count and GBP total, includes missing payment methods as not recorded, and excludes voided records. It uses the existing owner-scoped monthly expense response and inherits its 1,000-entry limit. The mobile default month uses the device-local date.

Synthetic tests cover combined filtering, voids, absent methods and native screen interaction. CRM session verifier typecheck/tests/build passed; native typecheck, lint and 344 tests passed. Actual web browser, phone, target and deployment/OTA acceptance were not performed. Expense values are not copied into documentation.

Continue remaining approved finance and mobile work. Espo import recovery remains dependent on Hermes verifying drained writers and exclusive maintenance.
