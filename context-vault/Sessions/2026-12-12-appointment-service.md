# Appointment service classification

Scoped staff can classify existing appointments in staged web and native source. Existing appointments remain unclassified, and service selection during online booking is staged; drafts saved from online forms retain it and recheck availability on booking; entirely offline-prepared drafts use validated cached choices when available. Version checks and audit records protect writes; uncertain writes retain locks for operator reconciliation. Both flags default off and the optional Appwrite attribute is not provisioned.

Synthetic service and mobile API tests passed; the native test suite passed 449 tests. Actual browser, device, Appwrite schema and deployment acceptance remain open. The Espo import remains paused pending verified exclusive maintenance and recovery evidence; no import data or locks were changed.
