# Mobile finance confirmed refresh

Status: source implemented and synthetically tested; not deployed or published.

Confirmed voids and budget changes reload the selected month when the same foreground session remains available. Confirmed expense entries, device-draft submissions, voids and budget updates discard any previously loaded annual report so it must be loaded again. Uncertain writes remain blocked under existing recovery rules. The prior personal consultation export's external checks remain pending.

Verification: native typecheck and lint passed; 336 native tests passed, including synthetic confirmed budget/void refresh and annual invalidation checks. Native commit `f861395` is local. No real Appwrite, deployed API, physical device, deployment or OTA acceptance was performed.

Continue with approved mobile and finance source work. Original Espo import recovery remains blocked on Hermes verification of drained writers and exclusive maintenance; no import action was performed in this session.
