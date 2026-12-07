import {createHash} from 'node:crypto';
import {q} from './appwrite-client.mjs';
import {enqueueEmail} from './email-outbox.mjs';
import {activeTaskAssignee,closedLeadStages,currentTaskAssignment,delegatedTaskGrant} from '../app/admin/reminder-policy.ts';
const hash=value=>createHash('sha256').update(value).digest('hex').slice(0,32),validId=value=>typeof value==='string'&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(value);
const localClock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Karachi',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'});
function localPeriod(now){const parts=Object.fromEntries(localClock.formatToParts(new Date(now)).map(part=>[part.type,part.value]));return {day:`${parts.year}-${parts.month}-${parts.day}`,hour:Number(parts.hour)};}
export function staffDigestConfig(env,reminderConfig){
 if(env.ENABLE_STAFF_DIGEST_EMAIL!=='true'||env.CRM_OVERDUE_DIGEST_ENABLED!=='true')return null;
 if(!reminderConfig||!/^(?:[0-9]|1[0-9]|2[0-3])$/.test(env.STAFF_DIGEST_HOUR||''))throw new Error('Invalid staff digest configuration');
 return {...reminderConfig,hour:Number(env.STAFF_DIGEST_HOUR)};
}
export function staffDigestEmail({api,database,config,reminder,clock=Date.now,delegationEnabled=false}){
 const base='/databases/'+encodeURIComponent(database)+'/collections/',path=(name,id)=>base+name+'/documents'+(id?'/'+encodeURIComponent(id):'');
 const content={subject:'ProConsulting overdue follow-up digest',text:'You have overdue follow-ups. Review your current work in the staff workspace: '+config.inbox};
 async function optional(address){try{return await api(address);}catch(error){if(error.status===404)return null;throw error;}}
 async function permitted(recipient){const staff=await optional(path('staff',recipient));if(!staff||staff.digestEmail!=='enabled'||!activeTaskAssignee(staff))return null;return await reminder.recipient(recipient);}
 async function eligible(candidate,recipient,now){
  if(!validId(candidate.$id)||!validId(candidate.leadId))return null;
  return reminder.locked('lead:'+candidate.leadId,()=>reminder.locked('staff:access',async()=>{
   const [task,lead,staff,to]=await Promise.all([optional(path('tasks',candidate.$id)),optional(path('leads',candidate.leadId)),optional(path('staff',recipient)),reminder.recipient(recipient)]);
   if(!task||!lead||!staff||!to||staff.digestEmail!=='enabled'||!activeTaskAssignee(staff)||task.leadId!==lead.$id||task.owner!==recipient||task.status!=='Open'||lead.duplicateOf||closedLeadStages.includes(lead.stage)||!currentTaskAssignment(task,lead,delegationEnabled)||!Number.isSafeInteger(task.version)||task.version<1||!Number.isFinite(Date.parse(task.dueAt))||Date.parse(task.dueAt)>=now)return null;
   if(task.delegatedFrom){if(!delegatedTaskGrant(staff,task,lead,delegationEnabled))return null;const owner=await optional(path('staff',lead.owner));if(!owner||!activeTaskAssignee(owner))return null;}
   return {to};
  }));
 }
 async function find(recipient,now,accept,signal){
  let cursor='';for(let page=0;page<40;page++){
   if(signal?.aborted)return null;
   const params=new URLSearchParams();for(const item of [q('equal','owner',[recipient]),q('equal','status',['Open']),q('lessThan','dueAt',[new Date(now).toISOString()]),q('orderAsc','$id'),q('limit',undefined,[25]),...(cursor?[q('cursorAfter',undefined,[cursor])]:[])])params.append('queries[]',item);
   const rows=(await api(path('tasks')+'?'+params)).documents;
   for(const candidate of rows){if(signal?.aborted)return null;const outcome=await accept(candidate);if(outcome)return outcome;}
   if(rows.length<25)return null;const next=rows.at(-1)?.$id;if(!validId(next)||next===cursor)throw new Error('Digest task cursor invalid');cursor=next;
  }throw new Error('Digest task scan limit reached');
 }
 return {
  async enqueueDue({signal}={}){
   if(signal?.aborted)return {eligible:0,failed:0,stopped:true};
   const now=clock(),period=localPeriod(now);if(period.hour<config.hour)return {eligible:0,failed:0};let eligibleCount=0,failed=0;
   for(const recipient of config.recipients){if(signal?.aborted)return {eligible:eligibleCount,failed,stopped:true};try{
    if(!await reminder.locked('staff:access',()=>permitted(recipient)))continue;
    const id=hash(`staff-overdue-digest:${recipient}:${period.day}`);
    const found=await find(recipient,now,async candidate=>{const verified=await eligible(candidate,recipient,now);if(!verified)return null;
     const run={recipient,period:period.day};try{await api(path('staff_digest_runs'),'POST',{documentId:id,permissions:[],data:run});}catch(error){if(error.status!==409)throw error;const existing=await api(path('staff_digest_runs',id));if(existing.recipient!==recipient||existing.period!==period.day)throw new Error('Digest identity conflict');}
     await enqueueEmail({api,database,eventKey:`staff-overdue-digest/${id}`,digestId:id,from:config.from,to:verified.to,now:new Date(now).toISOString(),...content});return true;},signal);
    if(found)eligibleCount++;
   }catch{failed++;}}return {eligible:eligibleCount,failed,...(signal?.aborted?{stopped:true}:{})};
  },
  async send(message,transport,{signal}={}){
   if(signal?.aborted)return {retry:true};
   if(!/^[a-f0-9]{32}$/.test(message.digestId||'')||message.noticeId)return {suppressed:true};
   const run=await optional(path('staff_digest_runs',message.digestId)),now=clock();if(!run||!validId(run.recipient)||!config.recipients.has(run.recipient)||run.period!==localPeriod(now).day||message.digestId!==hash(`staff-overdue-digest:${run.recipient}:${run.period}`))return {suppressed:true};
   const to=await reminder.locked('staff:access',()=>permitted(run.recipient));if(!to||message.payload!==JSON.stringify({from:config.from,to:[to],...content}))return {suppressed:true};
   if(signal?.aborted)return {retry:true};
   const sent=await find(run.recipient,now,async candidate=>{
    if(!validId(candidate.$id)||!validId(candidate.leadId))return null;
    return reminder.locked('lead:'+candidate.leadId,()=>reminder.locked('staff:access',async()=>{
     const [task,lead,staff,to]=await Promise.all([optional(path('tasks',candidate.$id)),optional(path('leads',candidate.leadId)),optional(path('staff',run.recipient)),reminder.recipient(run.recipient)]);
     if(run.period!==localPeriod(clock()).day||!task||!lead||!staff||!to||staff.digestEmail!=='enabled'||!activeTaskAssignee(staff)||task.leadId!==lead.$id||task.owner!==run.recipient||task.status!=='Open'||lead.duplicateOf||closedLeadStages.includes(lead.stage)||!currentTaskAssignment(task,lead,delegationEnabled)||!Number.isSafeInteger(task.version)||task.version<1||!Number.isFinite(Date.parse(task.dueAt))||Date.parse(task.dueAt)>=clock()||message.payload!==JSON.stringify({from:config.from,to:[to],...content}))return null;
     if(task.delegatedFrom){if(!delegatedTaskGrant(staff,task,lead,delegationEnabled))return null;const owner=await optional(path('staff',lead.owner));if(!owner||!activeTaskAssignee(owner))return null;}
     if(signal?.aborted)return {retry:true};
     return await transport(message);
    }));
   },signal);return sent||(signal?.aborted?{retry:true}:{suppressed:true});
  },
 };
}
