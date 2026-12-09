# CRM-ACTIVITY-HISTORY-01

The default-off source adds 25-row cursor pages of an enquiry's activity on web and native beyond the existing recent 100 entries. Each page rechecks active staff and current lead scope under the lead/staff locks, validates returned entity ownership, then rechecks access after resolving labels. Old and pending records are not rewritten. Mobile closes its history view when activity is unavailable or the app backgrounds and resolves owner labels server-side. Live concurrent changes can shift results between requests.

Synthetic authenticated mobile API tests cover two pages, an inaccessible enquiry and invalid cursor; native interaction tests cover older/newer paging and denied access. An initial test used a nonexistent lead and was corrected to use the existing inaccessible fixture. Actual target query/index/lock behavior, browser/device and rollout remain pending. The original Espo import and locks remain unchanged. [[../Feature Ledger]]

CRM verifier passed typecheck, full tests and build; an additional web rendering check passed. Native typecheck, lint and 283 tests passed; native commit `7553c4f` remains local. The extra web test was added after the full verifier and run separately. No target or real-client acceptance has occurred.
