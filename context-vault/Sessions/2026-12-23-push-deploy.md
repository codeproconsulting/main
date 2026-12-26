# Push delivery for the existing VPS

See [[../Session Wall]], [[../06 Deployment]] and [[../09 Git and Background Work]]. Keep the current public website and CRM in their own processes. No staff data, live settings or credentials belong in delivery logs.

## Delivery boundary

The [operator guide](../../deploy/DELIVERY.md) and [one-time Hermes handoff](../../deploy/HERMES-CICD.md) cover one web repository with distinct production branches. Website `main` retains its current public pages and Ghost. `crm-production` targets only the web dashboard and versioned mobile API. `crm-workspace` only verifies source. The separate Staff application stays at its own main revision `c384d70`. There was no Expo publication, migration, import or worker change.

The owner has reported a working VPS with PM2 and Nginx. Verify the actual processes and checkouts again on the VPS. The old detached release, modified documentation, private configuration and live storage must be left in place. The one-time website transition requires a verified private backup and a write drain. Keep the old upstream read-only if rolling back after adoption.

## Source and local acceptance

- Public base `0397d6de` was missing a clean typecheck and was storing runtime data in Git. Corrected route typing, service startup and runtime isolation. The public admin now checks server authorization before loading records, exporting, updating or deleting data. A private operator credential is optional and starts disabled. No local browser record copy. Locking and atomic file replacement protect website intake. Failed submissions remain visible.
- Removed the current mutable file from the two release lines and ignored runtime data. Kept the original local file outside version control. The earlier public history and older branch references require an owner-led incident review. A named rollback tag for the old main stays local. No history rewrite.
- Website typecheck, production build and three HTTP suites passed with fictional records. Tested unauthorized HTML and data routes, same-origin checks, owner access expiry, mutation denial, login throttling, both website intake paths, restart, stale change protection, a concurrent writer and missing or unreadable storage.
- CRM clean package installation, `npm run session:verify` and 1,217 application tests passed. The independent `npm test --prefix deploy/delivery` passed 16 checks across both branches. Production dependency audits for both applications and the delivery controller returned no known issues at verification time. ShellCheck and actionlint passed.
- The isolated Mac rehearsal used the real selected sources, temporary Git origins, clean builds, PM2 runtime 6.0.14 and Nginx 1.31.11. For each service, two successful releases were followed by a failed external health check. The old serving slot was restored and verified. The manual rollback then served the prior healthy release and held further deployment. This used only loopback with synthetic settings. Public DNS, live Appwrite and production TLS were not involved.
- [Review-branch identity and Linux check](https://github.com/codeproconsulting/main/actions/runs/51310910233) verified a real GitHub signature with an unusable production audience. [Website main](https://github.com/codeproconsulting/main/actions/runs/51311387893) passed on `9ecb6ee3`. It installed the controller twice on a disposable Ubuntu host, exercised three service identities, built a private local test revision, served both slots, tested anonymous rejection and rerouted Nginx. Release was skipped. This is evidence of rehearsal only.

The updated CRM build also passed the real web lead return, duplicate review and lost acknowledgement flows. The layout check measured 64 role/page pairs across 448 views and 7,924 controls. The private paired sample checked the existing Staff client, the versioned API and role boundaries including Finance. These tests perform no target acceptance.

## Integration and release checks

[CRM workspace integration](https://github.com/codeproconsulting/main/actions/runs/51312096498) at `c95c4133` passed the hosted application tests, Chromium checks, GitHub signature verification and Ubuntu rehearsal. This leaves the running VPS unchanged.

A follow-up isolated the operator CLI from a restrictive shell mask and added a test of runtime read access while keeping private settings and delivery state restricted. GitHub now also submits and polls a disposable receiver with a signed test identity. The website owner console excludes marketing scripts, including its alias and trailing-slash routes. Login and owner health probes reject unexpected tracking or shared caching. A local Chromium check, with browser traffic confined to a local application and fictional data, passed denied sign-in, valid sign-in, status update, persisted status on the other route and logout. It detected no page exceptions or Google/Meta tracker requests.

## 26 December · Release check

[[../Changes/2026-12-26]] records the failed Chromium step at `1a2be240` and the successful correction. Website main 293c5689 and CRM production 67e9ae43 passed GitHub verification and Ubuntu rehearsal. The CRM workspace also passed signed identity verification. Both production jobs skipped release. The one-time VPS installation and independent live checks remain with the operator. See [[../Hermes Production Activation]].

[Website](https://github.com/codeproconsulting/main/actions/runs/51314366508) · [CRM workspace](https://github.com/codeproconsulting/main/actions/runs/51903325966) · [CRM production](https://github.com/codeproconsulting/main/actions/runs/51903843750)
