import { staffReminderConfig, staffReminderEmail } from "./staff-reminder-email.mjs";
import {api,loadEnvironment,allDocuments} from './appwrite-client.mjs';
import {remindDueTasks} from './remind-tasks.mjs';
import {runReminderLoop} from './reminder-runner.mjs';
loadEnvironment();
let reminderEmail;
try {
 const config=staffReminderConfig(process.env);
 if(config)reminderEmail=staffReminderEmail({api,database:process.env.APPWRITE_DATABASE_ID,config});
}catch{console.error('Staff reminder email configuration is invalid. In-app reminders remain active.');}
const controller=new AbortController();
for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>controller.abort());
let firstResponseCursor;
async function tick(){
 let result;
 try{result=await remindDueTasks({api,allDocuments,databaseId:process.env.APPWRITE_DATABASE_ID,includeFirstResponse:process.env.CRM_FIRST_RESPONSE_ESCALATION_ENABLED==='true',includeAssignedFirstContact:process.env.CRM_ASSIGNED_FIRST_CONTACT_ESCALATION_ENABLED==='true'&&process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED==='true',useAssignmentTime:process.env.CRM_ASSIGNED_FIRST_CONTACT_FROM_ASSIGNMENT_ENABLED==='true'&&process.env.CRM_ASSIGNMENT_TIMESTAMP_ENABLED==='true',firstResponseCursor,includeCaseOffsets:process.env.CRM_CASE_REMINDER_OFFSETS_ENABLED==='true',includeTeamCaseReviews:process.env.CRM_TEAM_CASE_REVIEW_ENABLED==='true',includeAppointmentOffsets:process.env.CRM_APPOINTMENT_REMINDER_OFFSETS_ENABLED==='true',includeTaskOffsets:process.env.CRM_TASK_REMINDER_OFFSETS_ENABLED==='true',includeDelegatedTasks:process.env.CRM_TASK_DELEGATION_ENABLED==="true",includeTaskEscalations:process.env.ENABLE_TASK_ESCALATIONS==="true",includeAppointments:process.env.ENABLE_APPOINTMENT_REMINDERS==="true",includeCases:process.env.ENABLE_CASE_REMINDERS==="true",enqueueStaffReminder:reminderEmail?.enqueue,signal:controller.signal,onError:({id,status})=>console.error('Task reminder needs attention:',id,status)});}catch(error){firstResponseCursor=undefined;throw error;}
 firstResponseCursor=result.firstResponseCursor;delete result.firstResponseCursor;
 console.log(JSON.stringify({at:new Date().toISOString(),...result}));
 return result;
}
try{const result=await runReminderLoop({cycle:tick,once:process.argv.includes('--once'),signal:controller.signal,onError:()=>console.error('Task reminder cycle unavailable; retrying in 60 seconds.')});if(result&&(result.failed||result.contended))process.exitCode=1;}
catch{console.error('Task reminder cycle failed; inspect worker health and locks.');process.exitCode=1;}
