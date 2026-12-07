# Native article metadata recovery

Focus: complete the approved native blog recovery workflow while the Espo migration waits for VPS release. Do not publish content or deploy. [[../Session Wall]]


Implemented reviewed metadata transfer to the native editor using the existing recovery API. Synthetic tests verify revision mismatch, reconnected local edits, save, and session change. Initial lint rejected a ref read during render; corrected and focused checks now pass. Full checks remain pending.


Native checkpoint a543e10 is local only. Focused 17 interactions and full 192 native tests, typecheck and lint passed; CRM session verifier passed typecheck, tests and build. Device, matching API rollout and OTA remain pending.
