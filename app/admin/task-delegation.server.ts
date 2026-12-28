import {createHash} from 'node:crypto';
import {AppwriteError,createDocument,getDocument,listDocuments,query,updateDocument} from '~/lib/appwrite.server';
import {allow,definitiveWriteRejection,serialized,staffAccessLock,UnconfirmedMutation} from './crm.server';
import {canAccessLead,canManage,canUseCRM,type Activity,type Lead,type Staff,type Task} from './domain';
import {activeTaskAssignee,closedLeadStages,currentTaskAssignment,delegatedTaskGrant} from './reminder-policy';

export async function delegateTask(staff:Staff,id:string,expectedVersion:number,recipient:string,reason:string){
 allow(staff.active&&canManage(staff)&&!staff.revocationPending);
 if(process.env.CRM_TASK_DELEGATION_ENABLED!=="true")throw new Response('Task delegation is not enabled.',{status:503});
 if(![id,recipient].every(value=>/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(value))||!Number.isSafeInteger(expectedVersion)||expectedVersion<1||!reason.trim()||reason.length>2000)throw new Response('Choose a task, assignee, current version and reason.',{status:400});
 const initial=await getDocument<Task>('tasks',id);
 return serialized(`lead:${initial.leadId}`,()=>serialized(staffAccessLock,async()=>{
  const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.active&&canManage(actor)&&!actor.revocationPending);
  let task=await getDocument<Task>('tasks',id);
  const lead=await getDocument<Lead>('leads',task.leadId);
  if(task.leadId!==initial.leadId||lead.duplicateOf||!lead.owner||closedLeadStages.includes(lead.stage)||task.status!=='Open')throw new Response('The task or lead needs review before delegation.',{status:409});
  const [assignee,leadOwner]=await Promise.all([getDocument<Staff>('staff',recipient),getDocument<Staff>('staff',lead.owner)]);
  allow((activeTaskAssignee(assignee)||(recipient===lead.owner&&assignee.active&&canUseCRM(assignee)&&!assignee.revocationPending))&&leadOwner.active&&canUseCRM(leadOwner)&&!leadOwner.revocationPending);
  const requestId=createHash('sha256').update(`task-delegation:${id}:${expectedVersion}`).digest('hex').slice(0,36);
  const delegated=recipient!==lead.owner;
  const context={taskId:id,expectedVersion,recipient,reason:reason.trim(),leadOwner:lead.owner,leadTeam:lead.teamId||''};
  const readJournal=()=>getDocument<Activity>('activities',requestId).catch(error=>{if(error instanceof AppwriteError&&error.status===404)return null;throw error;});
  let journal=await readJournal();
  if(!journal){
   if(task.version!==expectedVersion)throw new Response('The task changed. Reload before delegating.',{status:409});
   if(task.owner===recipient&&currentTaskAssignment(task,lead,true))throw new Response('This task already has that assignee.',{status:400});
   const requestedAt=new Date().toISOString();
   const after={owner:recipient,version:expectedVersion+1,delegatedFrom:delegated?lead.owner:'',delegatedTeam:delegated?(lead.teamId||''):'',delegatedBy:delegated?actor.$id:'',delegatedAt:delegated?requestedAt:''};
   try{journal=await createDocument('activities',{actor:actor.$id,entityId:lead.$id,entityType:'lead',event:'Task delegation requested',details:JSON.stringify({...context,requestedAt,after,state:'pending'})},requestId);}
   catch(error){journal=await readJournal().catch(()=>null);if(!journal){if(definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Task delegation request could not be confirmed. Reconcile before releasing its locks.');}}
  }
  let saved:typeof context&{requestedAt:string;after:{owner:string;version:number;delegatedFrom:string;delegatedTeam:string;delegatedBy:string;delegatedAt:string}};
  try{saved=JSON.parse(journal.details);if(!saved||typeof saved!=="object"||Array.isArray(saved))throw new Error("Invalid journal");}catch{throw new UnconfirmedMutation('Task delegation journal needs reconciliation.');}
  if(journal.actor!==actor.$id||journal.entityId!==lead.$id||journal.entityType!=='lead'||!['Task delegation requested','Follow-up delegated'].includes(journal.event)||Object.entries(context).some(([key,value])=>saved[key as keyof typeof context]!==value))throw new Response('This request already records a different delegation. Review the task.',{status:409});
  const expected={owner:recipient,version:expectedVersion+1,delegatedFrom:delegated?lead.owner:'',delegatedTeam:delegated?(lead.teamId||''):'',delegatedBy:delegated?actor.$id:'',delegatedAt:delegated?saved.requestedAt:''};
  if(typeof saved.requestedAt!=="string"||!Number.isFinite(Date.parse(saved.requestedAt))||!saved.after||Object.entries(expected).some(([key,value])=>saved.after[key as keyof typeof expected]!==value))throw new UnconfirmedMutation('Task delegation payload needs reconciliation.');
  const matches=(row:Task)=>Object.entries(expected).every(([key,value])=>row[key as keyof Task]===value);
  if(task.version===expectedVersion){
   if(process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED==='true'){const {requireNextAction}=await import('./next-action.server');await requireNextAction(lead,{taskId:id,task:{...task,...expected}});}
   try{task=await updateDocument<Task>('tasks',id,expected);}
   catch(error){const current=await getDocument<Task>('tasks',id).catch(()=>null);if(current&&matches(current))task=current;else{if(definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Task delegation write is unconfirmed. Reconcile before releasing its locks.');}}
  }else if(!matches(task))throw new Response('Task assignment changed after this request. Review its latest state.',{status:409});
  const completion={event:'Follow-up delegated',details:JSON.stringify({...saved,state:'completed'})};
  try{await updateDocument('activities',requestId,completion);}
  catch{const current=await readJournal().catch(()=>null);if(current?.event!==completion.event||current.details!==completion.details)throw new UnconfirmedMutation('Delegation saved but its audit needs reconciliation.');}
  return task;
 }));
}

export async function taskContactContext(staff:Staff,id:string){
 allow(activeTaskAssignee(staff));
 const initial=await getDocument<Task>('tasks',id);
 return serialized(`lead:${initial.leadId}`,()=>serialized(staffAccessLock,async()=>{
  const actor=await getDocument<Staff>('staff',staff.$id);allow(activeTaskAssignee(actor));
  const task=await getDocument<Task>('tasks',id);
  if(task.leadId!==initial.leadId)throw new Response('The task changed. Reload before opening contact details.',{status:409});
  if(task.status==='Pending recurrence')throw new Response('Follow-up not found.',{status:404});
  const lead=await getDocument<Lead>('leads',task.leadId);
  const enquiryAvailable=canAccessLead(actor,lead);
  allow(enquiryAvailable||delegatedTaskGrant(actor,task,lead,process.env.CRM_TASK_DELEGATION_ENABLED==='true'));
  return {taskId:task.$id,version:task.version,enquiryAvailable,contact:{name:lead.name,email:lead.email,phone:lead.phone,country:lead.country}};
 }));
}

export async function taskDelegationOptions(staff:Staff,id:string){
 allow(staff.active&&canManage(staff)&&!staff.revocationPending);
 if(process.env.CRM_TASK_DELEGATION_ENABLED!=="true")throw new Response('Task delegation is not enabled.',{status:503});
 const task=await getDocument<Task>('tasks',id),lead=await getDocument<Lead>('leads',task.leadId);
 if(task.status!=='Open'||!lead.owner||lead.duplicateOf||closedLeadStages.includes(lead.stage))throw new Response('Review this task and lead before delegation.',{status:409});
 const roster=await listDocuments<Staff>('staff',[query('equal','active',[true]),query('limit',undefined,[100])]);
 const owner=await getDocument<Staff>('staff',lead.owner);
 const people=roster.documents.filter(person=>activeTaskAssignee(person)||(person.$id===lead.owner&&person.active&&canUseCRM(person)&&!person.revocationPending));
 if(!people.some(person=>person.$id===owner.$id)&&owner.active&&canUseCRM(owner)&&!owner.revocationPending)people.push(owner);
 const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.active&&canManage(actor)&&!actor.revocationPending);
 return {id:task.$id,version:task.version,owner:task.owner,leadOwner:lead.owner,currentValid:currentTaskAssignment(task,lead,true),people:people.map(person=>({id:person.$id,name:person.name}))};
}
