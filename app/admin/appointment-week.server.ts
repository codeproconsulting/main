import {AppwriteError,getDocument,listDocuments,query} from '~/lib/appwrite.server';
import {allow,leadFor,serialized,staffAccessLock} from './crm.server';
import {canManage,canUseCRM,isRestrictedManager,type Staff} from './domain';
import {appointmentFor} from './operations.server';
import type {Appointment} from './calendar.server';
import {teamQueue} from './team-queues.server';
import {requireActiveTeam} from './team-scope.server';

export function appointmentWeekBounds(day:string){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||day<'1900-01-01'||day>'9998-12-24')throw new Response('Choose a valid calendar date.',{status:400});
 const utc=new Date(`${day}T00:00:00.000Z`);
 if(!Number.isFinite(utc.getTime())||utc.toISOString().slice(0,10)!==day)throw new Response('Choose a valid calendar date.',{status:400});
 const monday=new Date(utc.getTime()-((utc.getUTCDay()+6)%7)*86400000),start=monday.toISOString().slice(0,10),end=new Date(monday.getTime()+7*86400000).toISOString().slice(0,10);
 return {start,end,from:new Date(`${start}T00:00:00+05:00`).toISOString(),until:new Date(`${end}T00:00:00+05:00`).toISOString()};
}
export function appointmentWeekToday(now=new Date()){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Karachi',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 const part=(type:string)=>parts.find(item=>item.type===type)?.value;
 return `${part('year')}-${part('month')}-${part('day')}`;
}
export async function teamAppointmentDetail(staff:Staff,id:string){
 if(process.env.CRM_APPOINTMENT_WEEK_ENABLED!=='true')throw new Response('Weekly calendar is unavailable.',{status:404});
 allow(staff.active&&!staff.revocationPending&&isRestrictedManager(staff)&&canUseCRM(staff));
 if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id))throw new Response('Invalid appointment.',{status:400});
 const checked=await serialized(staffAccessLock,async()=>{const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.active&&!actor.revocationPending&&isRestrictedManager(actor)&&actor.teamId===staff.teamId&&canUseCRM(actor));await requireActiveTeam(actor);return actor;});
 const read=()=>getDocument<Appointment>('appointments',id).catch(error=>{if(error instanceof AppwriteError&&error.status===404)throw new Response('Appointment not found.',{status:404});throw error;});
 const initial=await read();
 return serialized(`lead:${initial.leadId}`,()=>serialized(staffAccessLock,async()=>{
  const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.active&&!actor.revocationPending&&isRestrictedManager(actor)&&actor.teamId===checked.teamId&&canUseCRM(actor));await requireActiveTeam(actor);
  const current=await read();if(current.leadId!==initial.leadId)throw new Response('Appointment changed. Reload.',{status:409});await leadFor(actor,current.leadId);
  const {$id:appointmentId,title,startsAt,endsAt,status,owner}=current;return {id:appointmentId,title,startsAt,endsAt,status,owner};
 }));
}
export async function teamAppointmentWeek(staff:Staff,day:string,after:string){
 if(process.env.CRM_APPOINTMENT_WEEK_ENABLED!=='true')throw new Response('Weekly calendar is unavailable.',{status:404});
 allow(staff.active&&!staff.revocationPending&&isRestrictedManager(staff)&&canUseCRM(staff));
 if(after&&!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(after))throw new Response('Invalid calendar cursor.',{status:400});
 const initial=await serialized(staffAccessLock,async()=>{const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.active&&!actor.revocationPending&&isRestrictedManager(actor)&&actor.teamId===staff.teamId&&canUseCRM(actor));await requireActiveTeam(actor);return actor;});
 const bounds=appointmentWeekBounds(day),filters=[query('greaterThan','endsAt',[bounds.from]),query('lessThan','startsAt',[bounds.until])];
 const candidates=await teamQueue<Appointment>(initial,'appointments',after,filters),rows=[];
 for(const candidate of candidates.records){
  const row=await serialized(`lead:${candidate.leadId}`,()=>serialized(staffAccessLock,async()=>{
   const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.active&&!actor.revocationPending&&isRestrictedManager(actor)&&actor.teamId===initial.teamId&&canUseCRM(actor));await requireActiveTeam(actor);
   let current:Appointment;try{current=await getDocument<Appointment>('appointments',candidate.$id);if(current.leadId!==candidate.leadId)return null;await leadFor(actor,current.leadId);}catch(error){if((error instanceof Response&&[403,404].includes(error.status))||(error instanceof AppwriteError&&error.status===404))return null;throw error;}
   const starts=Date.parse(current.startsAt),ends=Date.parse(current.endsAt);if(!Number.isFinite(starts)||!Number.isFinite(ends)||ends<=starts||ends<=Date.parse(bounds.from)||starts>=Date.parse(bounds.until))return null;
   const {$id:id,title,startsAt,endsAt,status,owner}=current;return {id,title,startsAt,endsAt,status,owner};
  }));if(row)rows.push(row);
 }
 await serialized(staffAccessLock,async()=>{const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.active&&!actor.revocationPending&&isRestrictedManager(actor)&&actor.teamId===initial.teamId&&canUseCRM(actor));await requireActiveTeam(actor);});
 const visibleIds=new Set(rows.map(row=>row.id));
 const next=candidates.next&&visibleIds.has(candidates.next)?candidates.next:'';
 return {start:bounds.start,end:bounds.end,page:1,scope:'team' as const,canViewAll:false,hasMore:false,limited:Boolean(candidates.incomplete||(candidates.next&&!next)),next,appointments:rows};
}
export async function personalAppointmentWeek(staff:Staff,day:string,page:number,scope:'mine'|'all'='mine'){
 if(process.env.CRM_APPOINTMENT_WEEK_ENABLED!=='true')throw new Response('Weekly calendar is unavailable.',{status:404});
 allow(staff.active&&canUseCRM(staff)&&!isRestrictedManager(staff));
 if(!['mine','all'].includes(scope))throw new Response('Choose a valid calendar scope.',{status:400});
 staff=await serialized(staffAccessLock,async()=>{const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.$id===staff.$id&&actor.active&&!actor.revocationPending&&canUseCRM(actor)&&!isRestrictedManager(actor)&&(scope==='mine'||canManage(actor)));return actor;});
 if(!Number.isInteger(page)||page<1||page>20)throw new Response('Choose a valid calendar page.',{status:400});
 const bounds=appointmentWeekBounds(day),filters=[...(scope==='mine'?[query('equal','owner',[staff.$id])]:[]),query('greaterThan','endsAt',[bounds.from]),query('lessThan','startsAt',[bounds.until]),query('orderAsc','startsAt'),query('orderAsc','$id'),query('limit',undefined,[26]),query('offset',undefined,[(page-1)*25])];
 const found=await listDocuments<Appointment>('appointments',filters),rows=[];
 for(const candidate of found.documents.slice(0,25)){
  if(!candidate.leadId)continue;
  const row=await serialized(`lead:${candidate.leadId}`,()=>serialized(staffAccessLock,async()=>{
   const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.$id===staff.$id&&actor.active&&!actor.revocationPending&&canUseCRM(actor)&&!isRestrictedManager(actor)&&(scope==='mine'||canManage(actor)));
   let current:Appointment;try{current=await appointmentFor(actor,candidate.$id);}catch(error){if(error instanceof Response&&[403,404].includes(error.status))return null;throw error;}
   const starts=Date.parse(current.startsAt),ends=Date.parse(current.endsAt);
   if(current.leadId!==candidate.leadId||(scope==='mine'&&current.owner!==actor.$id)||!Number.isFinite(starts)||!Number.isFinite(ends)||ends<=starts||ends<=Date.parse(bounds.from)||starts>=Date.parse(bounds.until))return null;
   const {$id:id,title,startsAt,endsAt,status,owner}=current;return {id,title,startsAt,endsAt,status,...(scope==='all'?{owner}: {})};
  }));
  if(row)rows.push(row);
 }
 return {start:bounds.start,end:bounds.end,page,scope,canViewAll:canManage(staff),hasMore:found.documents.length>25&&page<20,limited:found.documents.length>25&&page===20,appointments:rows};
}
