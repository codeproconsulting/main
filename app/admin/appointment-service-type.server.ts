import {getDocument,updateDocument} from '~/lib/appwrite.server';
import {leadServices} from '~/lib/lead-contact';
import {allow,audit,definitiveWriteRejection,serialized,staffAccessLock,UnconfirmedMutation} from './crm.server';
import {canUseCRM,type Staff} from './domain';
import {appointmentCalendarLock,type Appointment} from './calendar.server';
import {appointmentFor} from './operations.server';

export function appointmentServiceType(record:Appointment){
 const value=record.serviceType??'';
 if(typeof value!=='string'||(value!==''&&!leadServices.includes(value)))throw new Response('Appointment service needs administrator review.',{status:409});
 return value;
}
export async function saveAppointmentServiceType(staff:Staff,id:string,version:number,value:unknown,reason:unknown){
 if(process.env.CRM_APPOINTMENT_SERVICE_TYPE_ENABLED!=='true')throw new Response('Appointment service is unavailable.',{status:404});
 if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(id)||!Number.isSafeInteger(version)||version<1||version>=Number.MAX_SAFE_INTEGER||typeof value!=='string'||(value!==''&&!leadServices.includes(value))||typeof reason!=='string'||!reason.trim()||reason.length>1000)throw new Response('Enter a valid service and reason.',{status:400});
 const initial=await appointmentFor(staff,id);
 return serialized(`lead:${initial.leadId}`,()=>serialized(staffAccessLock,()=>serialized(appointmentCalendarLock,async()=>{
  const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.$id===staff.$id&&actor.active&&!actor.revocationPending&&canUseCRM(actor));
  const current=await appointmentFor(actor,id);if(current.leadId!==initial.leadId||current.version!==version)throw new Response('Appointment changed. Reload before saving.',{status:409});
  const before=appointmentServiceType(current),details={appointmentId:id,fromVersion:version,toVersion:version+1,before,after:value,reason:reason.trim()};
  let event;try{event=await audit(actor,current.leadId,'lead','Appointment service change requested',{...details,state:'pending'});}catch(error){if(definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Appointment service audit needs reconciliation.');}
  let saved:Appointment;try{saved=await updateDocument<Appointment>('appointments',id,{serviceType:value,version:version+1});}catch(error){if(definitiveWriteRejection(error))throw new UnconfirmedMutation('Appointment service audit requires reconciliation.');const confirmed=await getDocument<Appointment>('appointments',id).catch(()=>null);if(!confirmed||confirmed.version!==version+1||confirmed.serviceType!==value)throw new UnconfirmedMutation('Appointment service needs reconciliation before retrying.');saved=confirmed;}
  await updateDocument('activities',event.$id,{event:'Appointment service changed',details:JSON.stringify({...details,state:'completed'})}).catch(()=>{throw new UnconfirmedMutation('Appointment service saved but its audit needs reconciliation.');});return saved;
 })));
}
