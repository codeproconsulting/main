import { loadEnvironment } from "./appwrite-client.mjs";
import { runReminderLoop } from "./reminder-runner.mjs";

loadEnvironment();
const actor = process.env.INTAKE_ROUTING_ACTOR_ID ?? "";
const routingEnabled = process.env.ENABLE_INTAKE_ROUTING === "true", firstContactEnabled = process.env.ENABLE_FIRST_CONTACT_TASKS === "true";
if ((!routingEnabled && !firstContactEnabled) || !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(actor)) {
  console.error("Enable an intake worker feature and configure an active manager audit actor.");
  process.exit(1);
}
const { routeIntakePage, firstContactPage } = await import("../build/routing/intake-routing.mjs");
const controller = new AbortController();
for (const signal of ["SIGTERM", "SIGINT"]) process.on(signal, () => controller.abort());
let routingCursor, firstContactCursor;
async function cycle() {
  let failed=0;
  if(routingEnabled)try{const {assigned,deferred,failed:count,cursor}=await routeIntakePage(actor,routingCursor,controller.signal);routingCursor=cursor;failed+=count;console.log(JSON.stringify({kind:"routing",assigned,deferred,failed:count}));}catch{routingCursor=undefined;failed++;console.error("Intake routing cycle unavailable.");}
  if(firstContactEnabled)try{const {created,deferred,skipped,failed:count,cursor}=await firstContactPage(actor,firstContactCursor,controller.signal);firstContactCursor=cursor;failed+=count;console.log(JSON.stringify({kind:"first-contact",created,deferred,skipped,failed:count}));}catch{firstContactCursor=undefined;failed++;console.error("First-contact cycle unavailable.");}
  return {failed};
}
try {
  const result = await runReminderLoop({
    cycle, signal: controller.signal, once: process.argv.includes("--once"),
    onError: () => console.error("Intake routing cycle unavailable. Retrying in 60 seconds."),
  });
  if (result?.failed) process.exitCode = 1;
} catch {
  console.error("Intake routing cycle failed. Check actor access, schema, and locks.");
  process.exitCode = 1;
}
