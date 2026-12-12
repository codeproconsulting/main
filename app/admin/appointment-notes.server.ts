import {getDocument,updateDocument} from '~/lib/appwrite.server';
import {allow,audit,definitiveWriteRejection,serialized,staffAccessLock,UnconfirmedMutation} from './crm.server';
import {canUseCRM,type Staff} from './domain';
import {appointmentCalendarLock,type Appointment} from './calendar.server';
import {appointmentFor} from './operations.server';

export async function saveAppointmentNotes(staff:Staff,id:string,version:number,notes:unknown){
 if(process.env.CRM_APPOINTMENT_NOTES_ENABLED!=='true')throw new Response('Appointment notes are unavailable.',{status:404});
 if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(id)||!Number.isSafeInteger(version)||version<1||version>=Number.MAX_SAFE_INTEGER||typeof notes!=='string'||notes.length>10000||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(notes))throw new Response('Enter valid appointment notes.',{status:400});
 const initial=await appointmentFor(staff,id);
 return serialized(`lead:${initial.leadId}`,()=>serialized(staffAccessLock,()=>serialized(appointmentCalendarLock,async()=>{
  const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.$id===staff.$id&&actor.active&&!actor.revocationPending&&canUseCRM(actor));
  const current=await appointmentFor(actor,id);if(current.leadId!==initial.leadId||current.version!==version)throw new Response('Appointment changed. Reload before saving.',{status:409});
  const details={appointmentId:id,fromVersion:version,toVersion:version+1};let event;
  try{event=await audit(actor,current.leadId,'lead','Appointment notes change requested',{...details,state:'pending'});}
  catch(error){if(definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Appointment note audit needs reconciliation.');}
  let saved:Appointment;
  try{saved=await updateDocument<Appointment>('appointments',id,{notes,version:version+1});}
  catch(error){if(definitiveWriteRejection(error))throw new UnconfirmedMutation('Appointment note audit requires reconciliation.');const confirmed=await getDocument<Appointment>('appointments',id).catch(()=>null);if(!confirmed||confirmed.version!==version+1||confirmed.notes!==notes)throw new UnconfirmedMutation('Appointment notes need reconciliation before retrying.');saved=confirmed;}
  await updateDocument('activities',event.$id,{event:'Appointment notes changed',details:JSON.stringify({...details,state:'completed'})}).catch(()=>{throw new UnconfirmedMutation('Appointment notes saved but the audit needs reconciliation.');});
  return saved;
 })));
}
