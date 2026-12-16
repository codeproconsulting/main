# Run the CRM and Staff app together

The paired preview uses the actual React Router build and the current React Native screens. The browser and Android emulator share one temporary set of fictional records. Changes move between the two clients when you refresh. No staff account, VPS, Appwrite credentials or Expo cloud build is needed.

## Open it on the development Mac

Open **Start Both.command** in the sibling `ProConsulting-Preview` folder. Alternatively run `npm run preview:paired` in the `main` checkout. Allow the emulator to finish booting. The role chooser opens at [the local CRM](http://127.0.0.1:4173/). Choose a role in each window. Keep Terminal open. Press Control-C there to stop both servers and clear the shared sample. The next run starts fresh.

An existing emulator stays open. If a ProConsulting emulator is already running without a visible window, close that preview first. Only `ProConsulting_API_36` is eligible for ADB forwarding. The launcher never targets a physical phone. To run just the browser, use `npm run preview:paired -- --web-only`. If the Android SDK or Expo Go is missing, the web address still works while the terminal stays open.

## Try these handoffs

1. Choose **Owner** twice. Open **Finance** in the browser and **More → Finance** in Staff. The starting month shows PKR 13,000 spent against PKR 15,000. Add PKR 2,500 rent for today's date on Android, then save the draft. Refresh the web page. The total still excludes the draft. Review the saved draft and press **Record expense online**. In this preview the online service runs on this Mac. Refresh the web page to see one rent entry and PKR 15,500 total. Change the web budget to PKR 18,000. Reload the month in Staff and check PKR 2,500 remains.
2. Sign out on Android. Choose **Editor → Open blog studio → Studying in Germany → Edit article blocks**. Change the heading, preview and save. Select **Publishing → Submit for review** and confirm. Choose **Publisher** in a fresh browser tab at the preview root. Open **Blog studio** and inspect the updated article in review. Leave the public provider unchanged.
3. A **Counsellor** sees one assigned enquiry. The **Team manager** sees the team calendar and applications. Compare these with the owner, who can review three enquiries and consultation credits for Germany and Italy. Only the owner can see Finance.
4. **More → Pending work** separates device drafts and unconfirmed submissions. Check a queue before sending and refresh the destination after a change. Stop the preview only when finished with these temporary examples.

## Prepare a second Mac

Keep the checkouts in sibling directories named `main` and `Proconsulting-App`. Use Node 24. Install the locked dependencies with `npm ci` in each clean checkout. Run `npm run build` in `main`. The paired Android path uses Android Studio's SDK, the named API 36 emulator and SDK 58 Expo Go. No generated Android directory is needed. Run `npm run preview:check` in `main` to test the current mobile API client against a new temporary server with its own records. It exits automatically.

If the CRM build is missing or older than the source, rebuild before opening. If 4173 or 8091 is in use, stop your earlier preview. No occupied ports or existing ADB mappings are taken over. If the browser goes to the ordinary staff login page, return to the local root. Never type real credentials into a preview.

## Boundaries

- The two servers bind to loopback. The CRM runs with an isolated configuration, a random test store port, an outgoing request restriction and in-memory identities. No production startup script, worker, import or migration runs. The role selector exists solely in the test harness. The temporary mobile tree has a distinct app identity, a private cache and an isolated secure storage prefix. It is removed on normal shutdown.
- These examples exercise real application routes with a limited in-memory substitute for storage. They cannot validate real Appwrite indexes, scanner infrastructure, Ghost migration, provider delivery, real-device lifecycle or signing. Use fictional information only. An unsupported service may return an error.
- The standalone sample APK and offline HTML files are independent demonstrations. They do not share the temporary workspace. **Start Staff on Wi-Fi.command** opens the connected development client instead. It requires a real staff login and can modify the live CRM. Never use that launcher for synthetic writes.
- Keep preview scripts, servers and archives off the VPS, out of PM2 and outside any public web root. For actual release steps see [the operator guide](../deploy/HAMY-CRM-HANDOFF.md), [CRM deployment](../deploy/CRM-DEPLOYMENT.md) and [PKR adoption](../deploy/FINANCE-PKR.md).
