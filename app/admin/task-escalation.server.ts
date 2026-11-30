import {AppwriteError,getDocument,listDocuments,query,updateDocument} from '~/lib/appwrite.server';
import {allow,audit,definitiveWriteRejection,field,serialized,staffAccessLock,UnconfirmedMutation} from './crm.server';
import {canManage,type Staff} from './domain';

export async function saveTaskEscalation(staff:Staff,form:FormData){
 allow(staff.active&&canManage(staff)&&!staff.revocationPending);
 const id=field(form,'recipient',36),hours=field(form,'overdueHours',3),expected=field(form,'expectedHours',3);
 if(!form.has('expectedHours'))throw new Response('Reload escalation settings before saving.',{status:400});
 if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(id)||!/^(?:0|[1-9][0-9]{0,2})$/.test(hours)||Number(hours)>720)throw new Response('Choose a manager and 0 (off) or 1–720 overdue hours.',{status:400});
 return serialized(staffAccessLock,async()=>{
  const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.active&&canManage(actor)&&!actor.revocationPending);
  const recipient=await getDocument<Staff>('staff',id).catch(error=>{if(error instanceof AppwriteError&&error.status===404)throw new Response('Choose an available manager.',{status:400});throw error;});allow(recipient.active&&canManage(recipient)&&!recipient.revocationPending);
  if((recipient.overdueHours||'0')===hours)return;
  if((recipient.overdueHours||'0')!==expected)throw new Response('This escalation setting changed. Reload before saving.',{status:409});
  await audit(actor,id,'staff','Task escalation setting requested',{before:recipient.overdueHours||'0',after:hours});
  try{await updateDocument('staff',id,{overdueHours:hours});}
  catch(error){
   const current=await getDocument<Staff>('staff',id).catch(()=>null);
   if(current?.overdueHours===hours)return;
   if(definitiveWriteRejection(error))throw error;
   throw new UnconfirmedMutation('Escalation setting could not be confirmed. Reconcile this staff setting before releasing its lock.');
  }
 });
}

export async function taskEscalationSettings(staff:Staff){
 allow(staff.active&&canManage(staff)&&!staff.revocationPending);
 const roster=await listDocuments<Staff>('staff',[query('equal','active',[true]),query('limit',undefined,[100])]);
 const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.active&&canManage(actor)&&!actor.revocationPending);
 return roster.documents.filter(person=>person.active&&canManage(person)&&!person.revocationPending).map(person=>({id:person.$id,name:person.name,hours:person.overdueHours||'0'}));
}
