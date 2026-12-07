import {createHash} from 'node:crypto';
import {firstContactStages,firstConnectedState} from './reminder-policy';
import {AppwriteError,createDocument,getDocument,listDocuments,query,updateDocument} from '~/lib/appwrite.server';
import {allow,definitiveWriteRejection,serialized,staffAccessLock,UnconfirmedMutation} from './crm.server';
import {canManage,canUseCRM,isRestrictedManager,stages,type Activity,type Lead,type Staff,type Task} from './domain';

const title='Contact new enquiry';
const stableId=(leadId:string)=>createHash('sha256').update(`first-contact:${leadId}`).digest('hex').slice(0,36);
async function readOptional<T>(collection:string,id:string){try{return await getDocument<T>(collection,id);}catch(error){if(error instanceof AppwriteError&&error.status===404)return null;throw error;}}
export function firstContactDelayMinutes(){const value=process.env.FIRST_CONTACT_DELAY_MINUTES||'60';if(!/^[1-9][0-9]{0,4}$/.test(value)||Number(value)>10080)throw new Response('Invalid first-contact delay.',{status:503});return Number(value);}

export async function createFirstContactTask(actorId:string,leadId:string){
 if(process.env.ENABLE_FIRST_CONTACT_TASKS!=='true')throw new Response('First-contact tasks are disabled.',{status:404});
 if(![actorId,leadId].every(id=>/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(id)))throw new Response('Invalid first-contact request.',{status:400});
 return serialized(`lead:${leadId}`,()=>serialized(staffAccessLock,async()=>{
  const actor=await getDocument<Staff>('staff',actorId);allow(actor.active&&!actor.revocationPending&&canManage(actor));
  const lead=await getDocument<Lead>('leads',leadId);if(lead.firstContactState!=='pending')return 'already-handled' as const;
  if(!Number.isSafeInteger(lead.version)||lead.version<1||lead.version>=Number.MAX_SAFE_INTEGER||!stages.some(stage=>stage===lead.stage))throw new Response('The enquiry needs first-contact review.',{status:409});
  const connected=firstConnectedState(lead);if(connected==='invalid')throw new Response('The first-contact record needs review.',{status:409});
  const id=stableId(leadId),existing=await readOptional<Activity>('activities',id);
  if((connected==='connected'||!firstContactStages.some(stage=>stage===lead.stage)||lead.duplicateOf)&&!existing){
   try{await createDocument('activities',{actor:actor.$id,entityId:leadId,entityType:'lead',event:'First-contact task skipped',details:JSON.stringify({state:'skipped',taskId:id})},id);}
   catch(error){if(definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('The skipped first-contact audit needs reconciliation.');}
   try{await updateDocument('leads',leadId,{firstContactState:'skipped',version:lead.version+1});}
   catch{throw new UnconfirmedMutation('The skipped first-contact state needs reconciliation.');}
   return 'skipped' as const;
  }
  if(!lead.owner)return 'deferred' as const;
  const owner=await getDocument<Staff>('staff',lead.owner);allow(owner.active&&!owner.revocationPending&&canUseCRM(owner)&&!isRestrictedManager(owner));
  const created=Date.parse(lead.$createdAt),due=created+firstContactDelayMinutes()*60_000;
  if(!Number.isFinite(created)||!Number.isFinite(due))throw new Response('The enquiry needs first-contact review.',{status:409});
  const dueAt=new Date(due).toISOString();let event=existing;
  if(!event){
   if(connected==='connected'||!firstContactStages.some(stage=>stage===lead.stage)||lead.duplicateOf)throw new Response('The enquiry changed before first-contact creation.',{status:409});
   try{event=await createDocument('activities',{actor:actor.$id,entityId:leadId,entityType:'lead',event:'First-contact task requested',details:JSON.stringify({state:'pending',taskId:id,owner:lead.owner,title,dueAt})},id);}
   catch(error){event=await readOptional<Activity>('activities',id).catch(()=>null);if(!event){if(definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('The first-contact audit could not be confirmed.');}}
  }
  let original:{state?:string;taskId?:string;owner?:string;title?:string;dueAt?:string};try{original=JSON.parse(event.details);}catch{throw new UnconfirmedMutation('The first-contact audit needs reconciliation.');}
  if(event.entityId!==leadId||event.entityType!=='lead'||!((original.state==='pending'&&event.event==='First-contact task requested')||(original.state==='completed'&&event.event==='First-contact task created'))||original.taskId!==id||original.title!==title||typeof original.owner!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(original.owner)||typeof original.dueAt!=='string'||!Number.isFinite(Date.parse(original.dueAt)))throw new UnconfirmedMutation('The first-contact audit needs reconciliation.');
  let task=await readOptional<Task>('tasks',id);
  if(!task){
   if(original.state==='completed'||original.owner!==lead.owner||connected==='connected'||!firstContactStages.some(stage=>stage===lead.stage)||lead.duplicateOf)throw new UnconfirmedMutation('The first-contact task needs reconciliation before retrying.');
   try{task=await createDocument('tasks',{leadId,title,dueAt:original.dueAt,owner:lead.owner,status:'Open',outcome:'',version:1},id);}
   catch(error){task=await readOptional<Task>('tasks',id).catch(()=>null);if(!task){if(definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('The first-contact task could not be confirmed.');}}
  }
  if(task.leadId!==leadId||task.owner!==lead.owner||task.title!==title||task.dueAt!==original.dueAt)throw new UnconfirmedMutation('The first-contact task assignment needs reconciliation.');
  if(original.state!=='completed')try{await updateDocument('activities',id,{event:'First-contact task created',details:JSON.stringify({...original,state:'completed'})});}catch{throw new UnconfirmedMutation('The first-contact task was created but its audit needs reconciliation.');}
  try{await updateDocument('leads',leadId,{firstContactState:'created',version:lead.version+1});}catch{throw new UnconfirmedMutation('The first-contact task was created but its enquiry marker needs reconciliation.');}
  return 'created' as const;
 }));
}

export async function firstContactPage(actorId:string,cursor?:string,signal?:AbortSignal){
 if(process.env.ENABLE_FIRST_CONTACT_TASKS!=='true')throw new Response('First-contact tasks are disabled.',{status:404});
 if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(actorId)||(cursor&&!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(cursor)))throw new Response('Invalid first-contact page.',{status:400});
 const result={created:0,deferred:0,skipped:0,failed:0,cursor};if(signal?.aborted)return result;
 const actor=await getDocument<Staff>('staff',actorId);allow(actor.active&&!actor.revocationPending&&canManage(actor));
 const limit=5,{documents}=await listDocuments<Pick<Lead,'$id'>>('leads',[query('equal','firstContactState',['pending']),query('orderAsc','$id'),query('select',undefined,['$id']),query('limit',undefined,[limit]),...(cursor?[query('cursorAfter',undefined,[cursor])]:[])]);
 for(const lead of documents){if(signal?.aborted)return result;try{const outcome=await createFirstContactTask(actorId,lead.$id);if(outcome==='created')result.created++;else if(outcome==='skipped')result.skipped++;else result.deferred++;}catch(error){if(error instanceof UnconfirmedMutation){result.failed++;return result;}if(error instanceof Response&&[400,404,409].includes(error.status))result.deferred++;else result.failed++;}}
 result.cursor=documents.length===limit?documents.at(-1)?.$id:undefined;return result;
}
