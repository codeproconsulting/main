import {createHash} from 'node:crypto';
import {AppwriteError,createDocument,getDocument,listDocuments,query,updateDocument} from '~/lib/appwrite.server';
import {canManage,canUseCRM,isRestrictedManager,type Lead,type Staff,type Task} from './domain';
import type {Appointment} from './calendar.server';
import {allow,audit,dateField,definitiveWriteRejection,leadFor,serialized,staffAccessLock,UnconfirmedMutation} from './crm.server';
import {nextAction} from './next-action';
import {activeTaskAssignee,closedLeadStages,currentTaskAssignment} from './reminder-policy';
import {firstContactDelayMinutes} from './first-contact.server';

type Exception = {leadId:string;reason:string;expiresAt:string;active:boolean;version:number};
const idPattern=/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/;
function enabled(){if(process.env.CRM_NEXT_ACTION_ENABLED!=='true')throw new Response('Next-action guidance is unavailable.',{status:404});}
async function actorFor(staff:Staff){const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.active&&!actor.revocationPending&&canUseCRM(actor));return actor;}
async function exceptionFor(id:string){try{return await getDocument<Exception>('lead_next_action_exceptions',id);}catch(error){if(error instanceof AppwriteError&&error.status===404)return null;throw error;}}
class NextActionScanLimit extends Response {constructor(){super('Too many linked records to verify the next action.',{status:503});}}
async function records<T extends {$id:string}>(collection:'tasks'|'appointments',leadId:string){
 const records:T[]=[];let cursor='';
 for(let page=0;page<10;page++){
  const result=await listDocuments<T>(collection,[query('equal','leadId',[leadId]),query('equal','status',[collection==='tasks'?'Open':'Booked']),query('orderAsc','$id'),query('limit',undefined,[100]),...(cursor?[query('cursorAfter',undefined,[cursor])]:[])]);
  records.push(...result.documents);
  if(result.documents.length<100)return {documents:records,truncated:false};
  const next=result.documents.at(-1)?.$id;if(!next||next===cursor)throw new Response('Next-action records need administrator review.',{status:503});cursor=next;
 }
 return {documents:records,truncated:true};
}
async function ownerNeedsReview(lead:Lead){
 if(!lead.owner||closedLeadStages.includes(lead.stage))return false;
 try{const owner=await getDocument<Staff>('staff',lead.owner);return !owner.active||Boolean(owner.revocationPending)||!canUseCRM(owner)||isRestrictedManager(owner);}catch(error){if(error instanceof AppwriteError&&error.status===404)return true;throw error;}
}
async function verifiedTasks(tasks:Task[]){
 if(process.env.CRM_TASK_DELEGATION_ENABLED!=='true')return tasks;
 const ids=[...new Set(tasks.filter(task=>task.status==='Open'&&task.delegatedFrom).map(task=>task.owner))];
 const valid=new Set<string>();
 for(const id of ids){try{const staff=await getDocument<Staff>('staff',id);if(activeTaskAssignee(staff))valid.add(id);}catch(error){if(!(error instanceof AppwriteError&&error.status===404))throw error;}}
 return tasks.map(task=>task.status==='Open'&&task.delegatedFrom&&!valid.has(task.owner)?{...task,version:0}:task);
}
export class NextActionMissing extends Response {constructor(){super('Schedule another follow-up or appointment, or ask a manager for an exception before saving.',{status:400});}}
type AssignmentTask = Task;
// Caller holds both enquiry and staff locks, and must audit and reconcile partial writes.
export async function assignmentNextAction(previous:Lead,proposed:Lead):Promise<AssignmentTask|null>{
 if(process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED!=='true')return null;
 try{await requireNextAction(proposed,{previousOwner:previous.owner});return null;}catch(error){if(!(error instanceof NextActionMissing)||previous.owner||!proposed.owner)throw error;}
 if(previous.firstContactState==='pending'){
  const eventId=createHash('sha256').update(`first-contact:${previous.$id}`).digest('hex').slice(0,36);
  try{await getDocument('activities',eventId);throw new Response('Existing first-contact work needs administrator review before assignment.',{status:409});}catch(error){if(!(error instanceof AppwriteError&&error.status===404))throw error;}
 }
 const task:AssignmentTask={$id:createHash('sha256').update(`assignment-next-action:${previous.$id}:${previous.version}`).digest('hex').slice(0,36),leadId:previous.$id,owner:proposed.owner,title:'Initial enquiry follow-up',dueAt:new Date(Date.now()+firstContactDelayMinutes()*60000).toISOString(),status:'Open',outcome:'',version:1};
 await requireNextAction(proposed,{previousOwner:previous.owner,task});return task;
}
export async function createAssignmentNextAction(task:AssignmentTask){
 const {$id,...data}=task;
 try{return await createDocument('tasks',data,$id);}catch(error){
  let found:Task|null;try{found=await getDocument<Task>('tasks',$id);}catch(readError){if(definitiveWriteRejection(error)&&readError instanceof AppwriteError&&readError.status===404)throw error;throw new UnconfirmedMutation('Initial follow-up creation needs administrator reconciliation.');}
  if(!found||Object.entries(data).some(([key,value])=>found![key as keyof Task]!==value))throw new UnconfirmedMutation('Initial follow-up conflicts with an existing record.');return found;
 }
}
// Caller holds the enquiry lock; the enforcement gate must stay off until all writers are covered.
export async function requireNextAction(lead:Lead,options:{taskId?:string;taskIds?:string[];task?:Task;appointmentId?:string;appointment?:Appointment;previousOwner?:string;exceptionOverride?:Exception|null}={}){
 if(process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED!=='true')return;
 if(await ownerNeedsReview(lead))throw new Response('Reassign this enquiry to an active counselor before saving.',{status:400});
 const [foundTasks,foundAppointments,exception]=await Promise.all([records<Task>('tasks',lead.$id),records<Appointment>('appointments',lead.$id),exceptionFor(lead.$id)]);
 if(exception&&typeof exception.active!=='boolean')throw new Response('Next-action exception needs administrator review.',{status:409});
 const previousOwner=options.previousOwner;
 const checked=await verifiedTasks(foundTasks.documents);
 const tasks=checked.filter(row=>row.$id!==options.taskId&&!options.taskIds?.includes(row.$id)).map(row=>previousOwner!==undefined&&previousOwner!==lead.owner&&currentTaskAssignment(row,{...lead,owner:previousOwner},process.env.CRM_TASK_DELEGATION_ENABLED==='true')?{...row,owner:lead.owner,delegatedFrom:'',delegatedTeam:'',delegatedBy:'',delegatedAt:''}:row);
 const appointments=foundAppointments.documents.filter(row=>row.$id!==options.appointmentId).map(row=>previousOwner!==undefined&&previousOwner!==lead.owner&&row.owner===previousOwner?{...row,owner:lead.owner}:row);
 if(options.task)tasks.push(...await verifiedTasks([options.task]));
 if(options.appointment)appointments.push(options.appointment);
 const selected=options.exceptionOverride===undefined?(exception?.active?exception:null):options.exceptionOverride;
 const result=nextAction(lead,tasks,appointments,selected,Date.now(),process.env.CRM_TASK_DELEGATION_ENABLED==='true');
 if((foundTasks.truncated||foundAppointments.truncated)&&['missing','needs-review'].includes(result.status))throw new NextActionScanLimit();
 if(result.status==='missing')throw new NextActionMissing();
 if(result.status==='needs-review')throw new Response('Resolve invalid next-action records before saving.',{status:400});
}
export async function readNextAction(staff:Staff,id:string){
 enabled();if(!idPattern.test(id))throw new Response('Invalid enquiry reference.',{status:400});
 return serialized(`lead:${id}`,()=>serialized(staffAccessLock,async()=>{
  const actor=await actorFor(staff),lead=await leadFor(actor,id);
  if(await ownerNeedsReview(lead))return {result:{status:"needs-review" as const},exceptionVersion:(await exceptionFor(id))?.version||0,canManage:canManage(actor),scanIncomplete:false,enforced:process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED==='true'};
  const [tasks,appointments,exception]=await Promise.all([records<Task>('tasks',id),records<Appointment>('appointments',id),exceptionFor(id)]);
  if(exception&&typeof exception.active!=='boolean')throw new Response('Next-action exception needs administrator review.',{status:409});
  const result=nextAction(lead,await verifiedTasks(tasks.documents),appointments.documents,exception?.active?exception:null,Date.now(),process.env.CRM_TASK_DELEGATION_ENABLED==='true');
  if((tasks.truncated||appointments.truncated)&&['missing','needs-review'].includes(result.status))return {result:{status:'needs-review' as const},exceptionVersion:exception?.version||0,canManage:canManage(actor),scanIncomplete:true,enforced:process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED==='true'};
  return {result,exceptionVersion:exception?.version||0,canManage:canManage(actor),scanIncomplete:false,enforced:process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED==='true'};
 }));
}
// A bounded live page, not a snapshot or proof that all records are ready.
export async function nextActionReviewPage(staff:Staff,cursor=''){
 enabled();if(cursor&&!idPattern.test(cursor))throw new Response('Invalid review cursor.',{status:400});
 const actor=await actorFor(staff);allow(canManage(actor));
 const page=await listDocuments<Pick<Lead,'$id'>>('leads',[query('select',undefined,['$id']),query('orderAsc','$id'),query('limit',undefined,[10]),...(cursor?[query('cursorAfter',undefined,[cursor])]:[])]);
 const items:{id:string;name:string;status:'missing'|'unassigned'|'needs-review'}[]=[];
 for(const row of page.documents){
  if(!idPattern.test(row.$id))throw new Response('Enquiry review needs administrator attention.',{status:503});
  try{const state=await readNextAction(actor,row.$id);if(['missing','unassigned','needs-review'].includes(state.result.status)){const lead=await leadFor(await actorFor(actor),row.$id);items.push({id:lead.$id,name:lead.name,status:state.result.status as 'missing'|'unassigned'|'needs-review'});}}catch(error){if(error instanceof NextActionScanLimit){const lead=await leadFor(await actorFor(actor),row.$id);items.push({id:lead.$id,name:lead.name,status:'needs-review'});continue;}if(error instanceof Response&&error.status===404)continue;throw error;}
 }
 const fresh=await actorFor(actor);allow(canManage(fresh));
 return {items,scanned:page.documents.length,next:page.documents.length===10?page.documents.at(-1)!.$id:''};
}
export async function saveNextActionException(staff:Staff,id:string,input:{reason:string;expiresAt:string;version:number;active:boolean}){
 enabled();if(!idPattern.test(id)||!input||typeof input.active!=='boolean'||typeof input.reason!=='string'||input.reason.length>1000||typeof input.expiresAt!=='string'||!Number.isSafeInteger(input.version)||input.version<0||input.version>=Number.MAX_SAFE_INTEGER)throw new Response('Invalid exception.',{status:400});
 const reason=input.reason.trim(),expiresAt=dateField(input.expiresAt);
 if(input.active&&(!reason||!expiresAt||Date.parse(expiresAt)<=Date.now()))throw new Response('Provide a reason and a future expiry.',{status:400});
 if(!input.active&&(reason||expiresAt))throw new Response('A removed exception must have no reason or expiry.',{status:400});
 return serialized(`lead:${id}`,()=>serialized(staffAccessLock,async()=>{
  const actor=await actorFor(staff);allow(canManage(actor));const lead=await leadFor(actor,id);
  const previous=await exceptionFor(id);if(previous&&(!Number.isSafeInteger(previous.version)||previous.version<1||previous.leadId!==id||typeof previous.active!=='boolean'))throw new Response('Next-action exception needs administrator review.',{status:409});
  if((previous?.version||0)!==input.version)throw new Response('Exception changed. Reload.',{status:409});
  const next={leadId:id,reason,expiresAt,active:input.active,version:input.version+1};
  await requireNextAction(lead,{exceptionOverride:next.active?next:null});let event;
  try{event=await audit(actor,id,'lead','Next-action exception change requested',{before:previous,after:next});}catch(error){if(definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Exception audit could not be confirmed.');}
  try{if(previous)await updateDocument('lead_next_action_exceptions',id,next);else await createDocument('lead_next_action_exceptions',next,id);await updateDocument('activities',event.$id,{event:'Next-action exception changed'});}catch{throw new UnconfirmedMutation('Exception change needs administrator reconciliation.');}
  return next;
 }));
}

// Global managers repair only invalid open assignments; active delegation remains untouched.
export async function repairNextActionTask(staff:Staff,id:string,input:{taskId:string;leadVersion:number;taskVersion:number;reason:string}){
 enabled();if(!idPattern.test(id)||!input||typeof input.taskId!=='string'||!idPattern.test(input.taskId)||![input.leadVersion,input.taskVersion].every(value=>Number.isSafeInteger(value)&&value>0&&value<Number.MAX_SAFE_INTEGER)||typeof input.reason!=='string'||!input.reason.trim()||input.reason.length>2000)throw new Response('Enter a current follow-up and reason.',{status:400});
 return serialized(`lead:${id}`,()=>serialized(staffAccessLock,async()=>{
  const actor=await actorFor(staff);allow(canManage(actor));const lead=await leadFor(actor,id),task=await getDocument<Task>('tasks',input.taskId);
  if(lead.version!==input.leadVersion||task.version!==input.taskVersion||task.leadId!==id||task.status!=='Open'||!lead.owner||lead.duplicateOf||closedLeadStages.includes(lead.stage)||currentTaskAssignment(task,lead,process.env.CRM_TASK_DELEGATION_ENABLED==='true'))throw new Response('The enquiry or follow-up changed. Reload.',{status:409});
  if(await ownerNeedsReview(lead))throw new Response('Reassign this enquiry to an active counselor before repairing its follow-up.',{status:400});
  const clearDelegation=Boolean(task.delegatedFrom||task.delegatedTeam||task.delegatedBy||task.delegatedAt),changes={owner:lead.owner,version:task.version+1,...(clearDelegation?{delegatedFrom:'',delegatedTeam:'',delegatedBy:'',delegatedAt:''}:{})},details={taskId:task.$id,before:{owner:task.owner,version:task.version,...(clearDelegation?{delegatedFrom:task.delegatedFrom||'',delegatedTeam:task.delegatedTeam||'',delegatedBy:task.delegatedBy||'',delegatedAt:task.delegatedAt||''}:{})},after:changes,reason:input.reason.trim()};let event;
  try{event=await audit(actor,id,'lead','Follow-up assignment repair requested',details);}catch(error){if(definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Follow-up repair audit needs reconciliation.');}
  try{await updateDocument('tasks',task.$id,changes);await updateDocument('activities',event.$id,{event:'Follow-up assignment repaired'});}catch{throw new UnconfirmedMutation('Follow-up repair needs administrator reconciliation.');}
  return {saved:true};
 }));
}
