# ProConsulting delivery

Use [the one-time Hermes handoff](HERMES-CICD.md) and [the operator runbook](DELIVERY.md) for the existing VPS. They cover the website and the CRM API independently. `main` serves the public website. The dashboard release is selected separately on `crm-production`. The Staff application has its own build and update process.

**Back up and verify the active website's private enquiry records before changing anything.** This revision removes the historical data file from Git. Do not run a pull, checkout, clean or reset in the working production directory. Keep the original installation intact and copy its validated file only after writes have drained. Use the new guarded process for all further deployments.

The public routes, including Ghost, remain in service. The website's owner-only local review page requires a separate private access key to open local records. It otherwise shows the Staff sign-in link. It is independent from CRM staff roles.

The old install and pull scripts now exit without changing the machine. The example vhost in this branch describes the old upstream and does not replace an existing HTTPS configuration.
