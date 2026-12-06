import {getDocument,updateDocument} from '~/lib/appwrite.server';
import {allow,audit,definitiveWriteRejection,serialized,staffAccessLock,UnconfirmedMutation} from './crm.server';
import {canUseCRM,type Staff} from './domain';
import {appointmentCalendarLock,type Appointment} from './calendar.server';
import {appointmentFor} from './operations.server';
import {appointmentAttendees} from './appointment-attendees';

export async function saveAppointmentAttendees(staff:Staff,id:string,version:number,value:unknown){
 if(process.env.CRM_APPOINTMENT_ATTENDEES_ENABLED!=='true')throw new Response('Appointment attendees are unavailable.',{status:404});
 if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(id)||!Number.isSafeInteger(version)||version<1)throw new Response('Invalid appointment.',{status:400});
 const attendees=JSON.stringify(appointmentAttendees(value));
 if(attendees.length>4000)throw new Response('Attendee details are too long.',{status:400});
 const initial=await appointmentFor(staff,id);
 return serialized(`lead:${initial.leadId}`,()=>serialized(staffAccessLock,()=>serialized(appointmentCalendarLock,async()=>{
  const actor=await getDocument<Staff>('staff',staff.$id);
  allow(actor.$id===staff.$id&&actor.active&&!actor.revocationPending&&canUseCRM(actor));
  const current=await appointmentFor(actor,id);
  if(current.leadId!==initial.leadId||current.version!==version||current.status!=='Booked')throw new Response('Appointment changed. Reload before saving.',{status:409});
  const details={appointmentId:id,fromVersion:version,toVersion:version+1};
  const event=await audit(actor,current.leadId,'lead','Appointment attendees change requested',{...details,state:'pending'});
  let saved:Appointment;
  try{saved=await updateDocument<Appointment>('appointments',id,{attendees,version:version+1});}
  catch(error){
   if(definitiveWriteRejection(error))throw error;
   const confirmed=await getDocument<Appointment>('appointments',id).catch(()=>null);
   if(!confirmed||confirmed.version!==version+1||confirmed.attendees!==attendees)throw new UnconfirmedMutation('Attendee change needs reconciliation before retrying.');
   saved=confirmed;
  }
  await updateDocument('activities',event.$id,{event:'Appointment attendees changed',details:JSON.stringify({...details,state:'completed'})}).catch(()=>{throw new UnconfirmedMutation('Attendee change saved but its audit needs reconciliation.');});
  return saved;
 })));
}
