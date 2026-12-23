# ProConsulting delivery

For the existing VPS use [the one-time Hermes handoff](HERMES-CICD.md) with [the operator runbook](DELIVERY.md). The release controller builds the website and the CRM with the Staff API separately. Public pages ship on `main`. Dashboard releases ship on `crm-production`. `crm-workspace` is for verification. Keep the mobile client in its own repository and publish its compatible update after the API pilot.

**Do not pull into any live checkout.** This release stops tracking mutable enquiry records. Preserve the existing files, configuration, journals, workers and modified notes. The historical one-shot scripts now stop before making any changes.

## Reference material

- [CRM deployment and feature prerequisites](CRM-DEPLOYMENT.md) covers roles, storage, feature settings, Nginx, PM2 and migration checks. The new controller handles only routine release traffic after opt-in.
- [CRM first installation](CRM-FIRST-INSTALL.md) applies to a fresh environment. [Staff setup](STAFF-ANDROID.md) covers the separately signed app.
- [PKR finance checks](FINANCE-PKR.md) and [payment reconciliation](PAYMENT-RECONCILIATION.md) remain separate operator tasks.
- [The session wall](../context-vault/Session%20Wall.md) records source acceptance. It does not indicate a deployment.
