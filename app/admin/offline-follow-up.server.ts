import {createHash} from 'node:crypto';
import {AppwriteError,createDocument,getDocument,updateDocument} from '~/lib/appwrite.server';
import {canUseCRM,isRestrictedManager,type Activity,type Staff,type Task} from './domain';
import {allow,definitiveWriteRejection,leadFor,serialized,staffAccessLock,UnconfirmedMutation} from './crm.server';
import {closedLeadStages,currentTaskAssignment} from './reminder-policy';
const validId=(id:string)=>/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(id),uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export async function applyOfflineFollowUp(staff:Staff,id:string,input:{submissionId:string;version:number;intent:'complete'|'cancel';outcome:string}){
 if(process.env.CRM_OFFLINE_FOLLOW_UP_ENABLED!=='true')throw new Response('Offline follow-up updates are unavailable.',{status:404});
 if(!validId(id)||!input||typeof input.submissionId!=='string'||!uuid.test(input.submissionId)||!Number.isSafeInteger(input.version)||input.version<1||input.version>=Number.MAX_SAFE_INTEGER||!['complete','cancel'].includes(input.intent)||typeof input.outcome!=='string'||!input.outcome.trim()||input.outcome.length>2000)throw new Response('Invalid offline follow-up update.',{status:400});
 const initial=await getDocument<Task>('tasks',id).catch(error=>{if(error instanceof AppwriteError&&error.status===404)throw new Response('Follow-up not found.',{status:404});throw error;});return serialized(`lead:${initial.leadId}`,()=>serialized(staffAccessLock,async()=>{
  const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.$id===staff.$id&&actor.active&&canUseCRM(actor)&&!isRestrictedManager(actor)&&!actor.revocationPending);
  const task=await getDocument<Task>('tasks',id);if(task.leadId!==initial.leadId)throw new Response('Follow-up changed. Review it online.',{status:409});const lead=await leadFor(actor,task.leadId);allow(task.owner===actor.$id&&lead.owner===actor.$id&&!task.delegatedFrom);
  if(lead.duplicateOf||closedLeadStages.includes(lead.stage)||task.recurrence||!currentTaskAssignment(task,lead,false))throw new Response('This follow-up needs online review.',{status:409});
  const eventId=createHash('sha256').update(`offline-follow-up:${actor.$id}:${id}:${input.submissionId.toLowerCase()}`).digest('hex').slice(0,36),payload={taskId:id,leadId:task.leadId,owner:actor.$id,version:input.version,intent:input.intent,outcome:input.outcome.trim()},entry={actor:actor.$id,entityId:task.leadId,entityType:'lead',event:'Offline follow-up change requested',details:JSON.stringify(payload)};
  let event:Activity;try{event=await getDocument<Activity>('activities',eventId);}catch(error){if(!(error instanceof AppwriteError&&error.status===404))throw error;if(task.version!==input.version||task.status!=='Open')throw new Response('Follow-up changed. Review it online.',{status:409});if(process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED==='true'){const {requireNextAction}=await import('./next-action.server');await requireNextAction(lead,{taskId:id});}try{event=await createDocument('activities',entry,eventId);}catch(writeError){try{event=await getDocument<Activity>('activities',eventId);}catch(readError){if(definitiveWriteRejection(writeError)&&readError instanceof AppwriteError&&readError.status===404)throw writeError;throw new UnconfirmedMutation('Offline follow-up request needs reconciliation.');}}}
  if(event.actor!==entry.actor||event.entityId!==entry.entityId||event.entityType!==entry.entityType||!['Offline follow-up change requested','Offline follow-up changed'].includes(event.event)||event.details!==entry.details)throw new Response('This submission belongs to another update.',{status:409});
  const desired=input.intent==='complete'?'Completed':'Cancelled',matches=(row:Task)=>row.offlineChangeId===eventId&&row.version===input.version+1&&row.status===desired&&row.outcome===payload.outcome;
  if(!matches(task)){
   if(task.version!==input.version||task.status!=='Open'||event.event==='Offline follow-up changed')throw new Response('Follow-up changed. Review it online.',{status:409});
   if(process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED==='true'){const {requireNextAction}=await import('./next-action.server');await requireNextAction(lead,{taskId:id});}
   if(!Number.isFinite(Date.parse(event.$createdAt||'')))throw new UnconfirmedMutation('Offline follow-up request time needs reconciliation.');
   const changes={status:desired,outcome:payload.outcome,version:input.version+1,offlineChangeId:eventId,...(input.intent==='complete'&&process.env.CRM_TASK_DETAILS_ENABLED==='true'?{completedAt:event.$createdAt}:{})};
   try{await updateDocument('tasks',id,changes);}catch(error){const observed=await getDocument<Task>('tasks',id).catch(()=>null);if(!observed||!matches(observed))throw new UnconfirmedMutation('Offline follow-up update needs reconciliation.');}
  }
  if(event.event!=='Offline follow-up changed')try{await updateDocument('activities',eventId,{event:'Offline follow-up changed'});}catch(error){const observed=await getDocument<Activity>('activities',eventId).catch(()=>null);if(observed?.event!=='Offline follow-up changed'||observed.details!==entry.details)throw new UnconfirmedMutation('Offline follow-up audit needs reconciliation.');}
  return {confirmed:true,version:input.version+1};
 }));
}
