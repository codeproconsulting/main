# Communication permission review

CRM-COMM-REVIEW-01 stages a scoped web/native review of recorded communication permission and do-not-contact restrictions. Missing records are unknown, invalid records need review, and a do-not-contact flag takes precedence. This is not marketing consent and does not authorize outbound messages. Staff see only currently accessible enquiries; a bounded ID-cursor scan advances through the full list without relying on a provider total. The service scans at most 200 enquiries and returns at most 25 matches per request, rechecks selected enquiry versions/access and current staff scope, and uses the shared staff access lock. The scan is live, not a snapshot.

The feature is default-off and requires the existing private communication collection. Target Appwrite ID equality/cursor/projection compatibility, actual browser/device behavior, multi-process coordination, deployment and OTA are unverified. No target records or infrastructure changed.
