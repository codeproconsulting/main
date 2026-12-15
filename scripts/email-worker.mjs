import {staffDigestConfig,staffDigestEmail} from './staff-digest-email.mjs';
import {staffReminderConfig,staffReminderEmail} from "./staff-reminder-email.mjs";
import { api, loadEnvironment } from './appwrite-client.mjs';
import { deliverEmailPage, emailLock, sendResend } from './email-outbox.mjs';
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
  const database = process.env.APPWRITE_DATABASE_ID;
  const documents = process.env.CRM_DOCUMENT_REQUEST_EMAIL_ENABLED === 'true'
    ? await import('./document-email.mjs') : null;
  const documentConfig = documents?.documentEmailConfig(process.env);
  if(documents && !documentConfig)throw new Error("Document email configuration is incomplete");
  if(!config && !documentConfig)throw new Error("Email opt-in required");
  const documentMail=documentConfig ? documents.documentEmailService({api,database,config:documentConfig}) : null;
  const locked=emailLock({api,database});
  const transport=delivery=>sendResend({...delivery,key});
  const send=message=>{
    if(message.documentCaseId){
      return documentMail ? documentMail.send(message,transport,{locked,signal:controller.signal}) : Promise.resolve({suppressed:true});
    }
    if(message.digestId) return digest ? digest.send(message,transport,{signal:controller.signal}) : Promise.resolve({suppressed:true});
    return reminderEmail ? reminderEmail.send(message,transport) : Promise.resolve({suppressed:true});
  };
  const reminderEmail = config ? staffReminderEmail({api,database,config}) : null;
  const digestConfig=config ? staffDigestConfig(process.env,config) : null;
  const digest=digestConfig?staffDigestEmail({api,database:process.env.APPWRITE_DATABASE_ID,config:digestConfig,reminder:reminderEmail,delegationEnabled:process.env.CRM_TASK_DELEGATION_ENABLED==="true"}):null;
  const result = await runReminderLoop({
    signal: controller.signal, once: process.argv.includes('--once'),
    onError: () => console.error('Email outbox cycle unavailable. Retrying in 60 seconds.'),
    cycle: async () => {
      let digestResult={eligible:0,failed:0};
      if(digest&&!controller.signal.aborted)try{digestResult=await digest.enqueueDue({signal:controller.signal});}catch{digestResult.failed++;}
      const result = await deliverEmailPage({
        api, database: process.env.APPWRITE_DATABASE_ID, signal: controller.signal,
        send, documentOnly: !config,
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
