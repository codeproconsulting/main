import {getDocument,updateDocument} from '~/lib/appwrite.server';
import {allow,audit,definitiveWriteRejection,serialized,staffAccessLock,UnconfirmedMutation} from './crm.server';
import {canUseCRM,isRestrictedManager,type Staff} from './domain';
import {parseAvailability} from './counselor-availability';
type Profile=Staff&{availabilitySchedule?:string};
function enabled(){if(process.env.CRM_COUNSELOR_AVAILABILITY_ENABLED!=='true')throw new Response('Availability settings are unavailable.',{status:404});}
async function current(staff:Staff){const actor=await getDocument<Profile>('staff',staff.$id);allow(actor.$id===staff.$id&&actor.active&&!actor.revocationPending&&canUseCRM(actor)&&!isRestrictedManager(actor));return actor;}
export async function counselorAvailability(staff:Staff){enabled();const actor=await current(staff),expected=actor.availabilitySchedule||'';let schedule=null;try{schedule=expected?parseAvailability(JSON.parse(expected)):null;}catch{}return {expected,schedule,invalidStored:Boolean(expected&&!schedule)};}
export async function saveCounselorAvailability(staff:Staff,input:{expected:unknown;schedule:unknown}){
 enabled();const schedule=parseAvailability(input?.schedule);if(!schedule||typeof input?.expected!=='string'||input.expected.length>2048)throw new Response('Choose a valid timezone and weekly availability.',{status:400});const value=JSON.stringify(schedule);
 return serialized(staffAccessLock,async()=>{const actor=await current(staff);if((actor.availabilitySchedule||'')!==input.expected)throw new Response('Availability changed. Reload before saving.',{status:409});if(actor.availabilitySchedule===value)return {schedule,expected:value};let event:{$id:string}|undefined;
  try{event=await audit(actor,actor.$id,'staff','Availability change requested',{state:'pending'});await updateDocument('staff',actor.$id,{availabilitySchedule:value});await updateDocument('activities',event.$id,{event:'Availability changed',details:JSON.stringify({state:'completed'})});return {schedule,expected:value};}catch(error){if(!event&&definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Availability could not be confirmed. Ask an administrator before retrying.');}
 });
}
