import {getDocument,listDocuments,query} from '~/lib/appwrite.server';
import {allow,serialized,staffAccessLock} from './crm.server';
import {canManage,canUseCRM,isRestrictedManager,type Staff} from './domain';
import {appointmentFor} from './operations.server';
import type {Appointment} from './calendar.server';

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
