# Direct lead sheet

The seven-column intake preset is a separate source from the [[2026-12-21-espo-bridge|Espo bridge]]. Use [[../Session Wall]] for the current implementation and verification scope.

## Verified locally

[Operator guide](../../docs/LEAD-SHEET.md) · [[../Changes/2026-12-21#Direct sheet and Staff picker]] · [Android review](../../../Proconsulting-App/docs/previews/staff-lead-sheet.png)

The original input was parsed only in memory with remote access blocked. File inspection, validation, payload generation and extraction of the original values matched for every record. No private file was copied or staged. Tests and previews use invented values only.

The first native run dropped selection when the document picker backgrounded the workspace. A second issue affected the cache boundary between Android and Expo Go. The fix keeps the keyed screen mounted, hides data, rechecks access and copies the provider document into a verified app-owned file. A separate native upload adapter sends the preview's synthetic files only to the local test backend. Regression checks cover interrupted access, archive cleanup and duplicate recognition. The interactive preview cannot activate the worker.

## Release boundary

Live gates, backups, the prior interrupted migration and signed physical-device behaviour remain external. No production data was compared or imported. For new enquiries use a single entry path. The operator must keep historical migration evidence separate from this source.
