# Mobile offline Finance summary

The owner may explicitly save a fresh authorized monthly spending total and budget in device-only secure storage. The saved aggregate excludes expense details and expires at the earlier of one hour and the session expiration. It is account and origin bound, read-only, labelled with its saved time, and cannot verify revocation while offline. Sign-out, expiry, denial and saved-data removal request cleanup. Saving requires an online owner check.

Synthetic storage and screen tests cover binding, expiry, minimal data, removal and offline read-only display. Real secure-storage lifecycle, process death, phone acceptance, deployment and OTA remain pending. Original lead import was untouched.
