import {randomUUID} from 'node:crypto';
import {AppwriteError,getDocument,listDocuments,query} from '~/lib/appwrite.server';
import {allow,followUpFor,leadFor,serialized,staffAccessLock} from './crm.server';
import {canUseCRM,isRestrictedManager,type Staff,type Task} from './domain';
import {caseFor,type CaseRecord} from './operations.server';
import {requireActiveTeam} from './team-scope.server';
import {pendingRecurrenceStatus} from './task-recurrence';
import {currentTaskAssignment} from './reminder-policy';

async function accessible(staff:Staff,id:string){if(!isRestrictedManager(staff))return caseFor(staff,id);allow(staff.active&&!staff.revocationPending&&canUseCRM(staff));await requireActiveTeam(staff);const record=await getDocument<CaseRecord>('cases',id).catch(error=>{if(error instanceof AppwriteError&&error.status===404)throw new Response('Application not found.',{status:404});throw error;});await leadFor(staff,record.leadId);return record;}
export async function teamCaseFollowUp(staff:Staff,id:string,taskId:string){
 if(process.env.CRM_CASE_FOLLOWUPS_ENABLED!=='true')throw new Response('Application follow-ups are unavailable.',{status:404});
 allow(staff.active&&!staff.revocationPending&&isRestrictedManager(staff)&&canUseCRM(staff));if(![id,taskId].every(value=>/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(value)))throw new Response('Invalid application follow-up.',{status:400});
 const initial=await accessible(staff,id);return serialized(`lead:${initial.leadId}`,()=>serialized(staffAccessLock,async()=>{
  const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.active&&!actor.revocationPending&&isRestrictedManager(actor)&&actor.teamId===staff.teamId&&canUseCRM(actor));const record=await accessible(actor,id);if(record.leadId!==initial.leadId)throw new Response('Application changed. Reload.',{status:409});const lead=await leadFor(actor,record.leadId);if(!lead.owner||record.owner!==lead.owner)throw new Response('Application assignment needs reconciliation.',{status:409});
  const task=await getDocument<Task>('tasks',taskId).catch(error=>{if(error instanceof AppwriteError&&error.status===404)throw new Response('Follow-up not found.',{status:404});throw error;});if(task.leadId!==record.leadId||task.caseId!==id||task.status===pendingRecurrenceStatus)throw new Response('Follow-up not found.',{status:404});
  const {$id:taskIdValue,title,dueAt,status,version,recurrence}=task;return {id:taskIdValue,title,dueAt,status,version,caseVersion:record.version,recurrence:recurrence||'',writable:status==='Open'&&currentTaskAssignment(task,lead,process.env.CRM_TASK_DELEGATION_ENABLED==='true')};
 }));
}
export async function caseFollowUps(staff:Staff,id:string,page:number){
 if(process.env.CRM_CASE_FOLLOWUPS_ENABLED!=='true')throw new Response('Application follow-ups are unavailable.',{status:404});
 if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id)||!Number.isInteger(page)||page<1||page>20)throw new Response('Invalid application follow-up page.',{status:400});
 const initial=await accessible(staff,id);
 return serialized(`lead:${initial.leadId}`,()=>serialized(staffAccessLock,async()=>{
  const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.active&&!actor.revocationPending&&canUseCRM(actor)&&isRestrictedManager(actor)===isRestrictedManager(staff)&&(!isRestrictedManager(staff)||actor.teamId===staff.teamId));
  const record=await accessible(actor,id);if(record.leadId!==initial.leadId)throw new Response('Application changed. Reload.',{status:409});const lead=await leadFor(actor,record.leadId);if(!lead.owner||record.owner!==lead.owner)throw new Response('Application assignment needs reconciliation.',{status:409});
  const found=await listDocuments<Task>('tasks',[query('equal','caseId',[id]),query('equal','leadId',[record.leadId]),query('orderAsc','dueAt'),query('orderAsc','$id'),query('limit',undefined,[26]),query('offset',undefined,[(page-1)*25])]);const tasks=[];
  for(const candidate of found.documents.slice(0,25)){let task:Task;try{task=isRestrictedManager(actor)?await getDocument<Task>('tasks',candidate.$id):await followUpFor(actor,candidate.$id);}catch(error){if((error instanceof Response&&[403,404].includes(error.status))||(error instanceof AppwriteError&&error.status===404))continue;throw error;}if(task.leadId!==record.leadId||task.caseId!==id||task.status===pendingRecurrenceStatus)continue;const {$id:taskId,title,dueAt,status,version}=task;tasks.push({id:taskId,title,dueAt,status,version});}
  return {id,leadId:record.leadId,application:{institution:record.institution,course:record.course,intake:record.intake,stage:record.stage},caseVersion:record.version,submissionId:randomUUID(),page,incomplete:tasks.length!==Math.min(25,found.documents.length),hasMore:found.documents.length>25&&page<20,limited:found.documents.length>25&&page===20,tasks};
 }));
}
