import {AppwriteError,getDocument,updateDocument} from '~/lib/appwrite.server';
import {allow,audit,definitiveWriteRejection,field,serialized,staffAccessLock,UnconfirmedMutation} from './crm.server';
import {canManage,type Staff} from './domain';
import {workingTimeReached,type WorkingHoursPolicy} from './reminder-policy';

export function parseFirstResponsePolicy(raw:string):WorkingHoursPolicy|null{
 if(!raw||raw.length>512)return null;
 try{const value=JSON.parse(raw);if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).sort().join(',')!=='days,endMinute,startMinute,targetMinutes,timezone')return null;
  return workingTimeReached('2030-01-01T00:00:00Z','2030-01-01T00:00:00Z',value)===false?value:null;
 }catch{return null;}
}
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
