import {AppwriteError,getDocument,listDocuments,query,updateDocument} from '~/lib/appwrite.server';
import {allow,audit,definitiveWriteRejection,field,serialized,staffAccessLock,UnconfirmedMutation} from './crm.server';
import {canManage,type Staff} from './domain';
import {parseFirstResponsePolicy} from './reminder-policy';

export async function saveFirstResponsePolicy(staff:Staff,form:FormData){
 if(process.env.CRM_FIRST_RESPONSE_ESCALATION_ENABLED!=='true')throw new Response('First-response settings are disabled.',{status:404});
 allow(staff.active&&canManage(staff)&&!staff.revocationPending);
 const id=field(form,'recipient',36),raw=field(form,'policy',512),expected=field(form,'expectedPolicy',512);
 if(!form.has('expectedPolicy')||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(id))throw new Response('Reload first-response settings.',{status:400});
 const policy=raw?parseFirstResponsePolicy(raw):null;if(raw&&!policy)throw new Response('Invalid first-response policy.',{status:400});
 const next=policy?JSON.stringify({timezone:policy.timezone,days:[...policy.days].sort((a,b)=>a-b),startMinute:policy.startMinute,endMinute:policy.endMinute,targetMinutes:policy.targetMinutes}):'';
 return serialized(staffAccessLock,async()=>{
  const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.active&&canManage(actor)&&!actor.revocationPending);
  const recipient=await getDocument<Staff>('staff',id).catch(error=>{if(error instanceof AppwriteError&&error.status===404)throw new Response('Choose an available manager.',{status:400});throw error;});
  allow(recipient.active&&canManage(recipient)&&!recipient.revocationPending);
  if((recipient.firstResponsePolicy||'')===next)return;
  if((recipient.firstResponsePolicy||'')!==expected)throw new Response('First-response settings changed. Reload before saving.',{status:409});
  await audit(actor,id,'staff','First-response policy change requested',{before:recipient.firstResponsePolicy||'',after:next});
  try{await updateDocument('staff',id,{firstResponsePolicy:next});}
  catch(error){const current=await getDocument<Staff>('staff',id).catch(()=>null);if((current?.firstResponsePolicy||'')===next&&current)return;if(definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('First-response policy could not be confirmed. Reconcile this staff setting before releasing its lock.');}
 });
}

export async function firstResponseSettings(staff:Staff){
 if(process.env.CRM_FIRST_RESPONSE_ESCALATION_ENABLED!=='true')return null;
 const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.active&&canManage(actor)&&!actor.revocationPending);
 const people:{id:string;name:string;raw:string;policy:ReturnType<typeof parseFirstResponsePolicy>}[]=[];let cursor:string|undefined;
 do{
  const roster=await listDocuments<Staff>('staff',[query('equal','active',[true]),query('equal','role',['owner','admin','manager']),query('orderAsc','$id'),query('limit',undefined,[100]),...(cursor?[query('cursorAfter',undefined,[cursor])]:[])]);
  for(const person of roster.documents)if(person.active&&canManage(person)&&!person.revocationPending)people.push({id:person.$id,name:person.name,raw:person.firstResponsePolicy||'',policy:parseFirstResponsePolicy(person.firstResponsePolicy||'')});
  const next=roster.documents.length===100?roster.documents.at(-1)?.$id:undefined;if(next&&cursor&&next<=cursor)throw new Response('First-response directory could not be paged safely.',{status:503});cursor=next;
 }while(cursor);
 const current=await getDocument<Staff>('staff',staff.$id);allow(current.active&&canManage(current)&&!current.revocationPending);return people;
}
export function firstResponseForm(input:FormData){
 const out=new FormData();out.set('recipient',String(input.get('recipient')||''));out.set('expectedPolicy',String(input.get('expectedPolicy')||''));
 if(input.get('enabled')!=='yes'){out.set('policy','');return out;}
 const time=(value:FormDataEntryValue|null)=>{if(typeof value!=='string'||!/^(?:([01]\d|2[0-3]):[0-5]\d|24:00)$/.test(value))return NaN;const [h,m]=value.split(':').map(Number);return h*60+m;};
 const days=input.getAll('day').map(value=>typeof value==='string'&&/^[0-6]$/.test(value)?Number(value):NaN);
 const minutes=input.get('targetMinutes');out.set('policy',JSON.stringify({timezone:input.get('timezone'),days,startMinute:time(input.get('startTime')),endMinute:time(input.get('endTime')),targetMinutes:typeof minutes==='string'&&/^[1-9]\d{0,4}$/.test(minutes)?Number(minutes):null}));return out;
}
