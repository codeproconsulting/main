import {staffDigestConfig,staffDigestEmail} from './staff-digest-email.mjs';
import {staffReminderConfig,staffReminderEmail} from "./staff-reminder-email.mjs";
import { api, loadEnvironment } from './appwrite-client.mjs';
import { deliverEmailPage, sendResend } from './email-outbox.mjs';
import { runReminderLoop } from './reminder-runner.mjs';

loadEnvironment();
const key = process.env.RESEND_API_KEY;
if (process.env.ENABLE_RESEND_OUTBOX !== 'true' || !key || !process.env.APPWRITE_DATABASE_ID) {
  console.error('Email worker requires explicit opt-in, a database and a Resend key.');
  process.exit(1);
}
const controller = new AbortController();
for (const signal of ['SIGTERM','SIGINT']) process.on(signal, () => controller.abort());
try {
  const config = staffReminderConfig(process.env);
  if (!config) throw new Error("Staff reminder email opt-in required");
  const reminderEmail = staffReminderEmail({api,database:process.env.APPWRITE_DATABASE_ID,config});
  const digestConfig=staffDigestConfig(process.env,config);
  const digest=digestConfig?staffDigestEmail({api,database:process.env.APPWRITE_DATABASE_ID,config:digestConfig,reminder:reminderEmail,delegationEnabled:process.env.CRM_TASK_DELEGATION_ENABLED==="true"}):null;
  const result = await runReminderLoop({
    signal: controller.signal, once: process.argv.includes('--once'),
    onError: () => console.error('Email outbox cycle unavailable. Retrying in 60 seconds.'),
    cycle: async () => {
      let digestResult={eligible:0,failed:0};
      if(digest&&!controller.signal.aborted)try{digestResult=await digest.enqueueDue({signal:controller.signal});}catch{digestResult.failed++;}
      const result = await deliverEmailPage({
        api, database: process.env.APPWRITE_DATABASE_ID, signal: controller.signal,
        send: message => message.digestId ? (digest ? digest.send(message, delivery => sendResend({ ...delivery, key }),{signal:controller.signal}) : Promise.resolve({suppressed:true})) : reminderEmail.send(message, delivery => sendResend({ ...delivery, key })),
      });
      if(digest)result.digest=digestResult;
      console.log(JSON.stringify(result));
      return result;
    },
  });
  if (result && (result.failed || result.review || result.contended || result.digest?.failed)) process.exitCode = 1;
} catch {
  console.error('Email outbox cycle failed. Check storage, configuration and locks.');
  process.exitCode = 1;
}
