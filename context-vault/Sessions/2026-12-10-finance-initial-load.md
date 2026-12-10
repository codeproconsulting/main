# Mobile Finance initial load

Native Finance stages an initial current-month load after checking for a private device draft. A saved draft remains available without forcing an online request; storage-check failure does not silently enable the gated draft workflow. Synthetic interaction tests cover current-month loading and saved-draft offline access. An isolated Android API 36 Expo Go preview rendered the actual Finance component with synthetic in-memory data, automatically displayed the month and opened the expense-entry tab. The preview used stubbed APIs and navigation, not real accounts, target data or the complete app shell.

Actual target permissions, physical-phone behavior, process death and release acceptance remain pending; no VPS or OTA change was made. [[../Feature Ledger]]

Native typecheck, lint and 318 tests passed. The isolated preview was stopped after checking the overview and entry tab; it used synthetic data and does not establish authenticated API, complete-shell or physical-phone acceptance.
