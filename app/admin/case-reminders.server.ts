import {AppwriteError,getDocument,listDocuments,query,updateDocument} from '~/lib/appwrite.server';
import {allow,audit,definitiveWriteRejection,serialized,staffAccessLock,UnconfirmedMutation} from './crm.server';
import {caseFor,type CaseRecord} from './operations.server';
import {activeCaseReviewer,eligibleCaseReviewer,closedCaseStages,closedLeadStages,parseCaseReminderOffsets} from './reminder-policy';
import {caseStagesFor,canUseCRM,type Activity,type Lead,type Staff} from './domain';
function enabled(id:string){if(typeof id!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(id))throw new Response('Choose a valid application.',{status:400});if(process.env.CRM_CASE_REMINDER_OFFSETS_ENABLED!=='true')throw new Response('Application reminder settings are not enabled.',{status:503});}
async function currentCase(staff:Staff,id:string){
 const actor=await getDocument<Staff>('staff',staff.$id);allow(activeCaseReviewer(actor));
 const record=await caseFor(actor,id),lead=await getDocument<Lead>('leads',record.leadId);
 if(!lead.owner||record.owner!==lead.owner||closedLeadStages.includes(lead.stage)||closedCaseStages.includes(record.stage)||!caseStagesFor(record.kind).includes(record.stage)||!record.deadline||!Number.isFinite(Date.parse(record.deadline)))throw new Response('Review the application assignment, stage and deadline first.',{status:409});
 const owner=await getDocument<Staff>('staff',record.owner);if(!owner.active||owner.revocationPending||!canUseCRM(owner))throw new Response('Reconcile the active application owner before configuring reminders.',{status:409});
 return {actor,record,lead};
}
async function teamIsActive(lead:Lead){
 if(process.env.CRM_TEAM_CASE_REVIEW_ENABLED!=='true'||!lead.teamId||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(lead.teamId))return false;
 try{return (await getDocument<{status:string}>('crm_teams',lead.teamId)).status==='active';}catch(error){if(error instanceof AppwriteError&&error.status===404)return false;throw error;}
}
export async function caseReminderSettings(staff:Staff,id:string){
 enabled(id);allow(activeCaseReviewer(staff));
 const {record,lead}=await currentCase(staff,id),teamActive=await teamIsActive(lead);
 const eligible=(person:Staff)=>eligibleCaseReviewer(person,lead,teamActive,process.env.CRM_TEAM_CASE_REVIEW_ENABLED==='true');
 const roster=await listDocuments<Staff>('staff',[query('equal','active',[true]),query('limit',undefined,[100])]);
 const people=roster.documents.filter(eligible);
 if(record.reminderReviewer&&!people.some(person=>person.$id===record.reminderReviewer)){
  const selected=await getDocument<Staff>('staff',record.reminderReviewer).catch(()=>null);if(selected&&eligible(selected))people.push(selected);
 }
 const latest=await currentCase(staff,id);if(latest.record.version!==record.version||latest.record.owner!==record.owner||latest.lead.teamId!==lead.teamId)throw new Response('Application changed. Reload reminder settings.',{status:409});
 return {id,version:record.version,reminderOffsets:record.reminderOffsets||'1440',reviewer:record.reminderReviewer||'',people:people.map(person=>({id:person.$id,name:person.name}))};
}
export async function saveCaseReminders(staff:Staff,id:string,version:number,offsets:unknown,reviewer:string,reason:string){
 enabled(id);allow(activeCaseReviewer(staff));const parsed=parseCaseReminderOffsets(offsets);
 if(typeof offsets!=='string'||!parsed||!Number.isSafeInteger(version)||version<1||!reason.trim()||reason.length>2000||(reviewer&&!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(reviewer)))throw new Response('Choose reminder times, an available reviewer, current version and reason.',{status:400});
 const initial=await caseFor(staff,id);
 return serialized(`lead:${initial.leadId}`,()=>serialized(staffAccessLock,async()=>{
  const {actor,record,lead}=await currentCase(staff,id);
  if(record.leadId!==initial.leadId||record.version!==version)throw new Response('Application changed. Reload before saving.',{status:409});
  if(reviewer){const candidate=await getDocument<Staff>('staff',reviewer);allow(eligibleCaseReviewer(candidate,lead,await teamIsActive(lead),process.env.CRM_TEAM_CASE_REVIEW_ENABLED==='true'));}
  const changes={reminderOffsets:parsed.join(','),reminderReviewer:reviewer,version:version+1};
  const event=await audit(actor,record.leadId,'lead','Application reminder settings requested',{state:'pending',caseId:id,before:{reminderOffsets:record.reminderOffsets||'1440',reminderReviewer:record.reminderReviewer||'',version},after:changes,reason:reason.trim()});
  const matches=(current:CaseRecord)=>current.leadId===record.leadId&&current.owner===record.owner&&current.deadline===record.deadline&&Object.entries(changes).every(([key,value])=>current[key as keyof CaseRecord]===value);
  let saved:CaseRecord;
  try{saved=await updateDocument<CaseRecord>('cases',id,changes);}catch(error){const confirmed=await getDocument<CaseRecord>('cases',id).catch(()=>null);if(confirmed&&matches(confirmed))saved=confirmed;else{if(definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Application reminder settings could not be confirmed. Reconcile before releasing their locks.');}}
  const complete={event:'Application reminder settings changed',details:JSON.stringify({state:'completed',caseId:id,after:changes,reason:reason.trim()})};
  try{await updateDocument('activities',event.$id,complete);}catch{const confirmed=await getDocument<Activity>('activities',event.$id).catch(()=>null);if(confirmed?.event!==complete.event||confirmed.details!==complete.details)throw new UnconfirmedMutation('Application reminder settings saved but their audit needs reconciliation.');}
  return saved;
 }));
}
