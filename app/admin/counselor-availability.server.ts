import {getDocument,updateDocument} from '~/lib/appwrite.server';
import {allow,audit,definitiveWriteRejection,serialized,staffAccessLock,UnconfirmedMutation,writableEnquiry} from './crm.server';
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

export async function leadCounselorAvailability(staff:Staff,leadId:string){
 enabled();if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(leadId))throw new Response('Invalid enquiry.',{status:400});
 return serialized(`lead:${leadId}`,()=>serialized(staffAccessLock,async()=>{const actor=await current(staff),lead=await writableEnquiry(actor,leadId);if(!lead.owner)return {leadVersion:lead.version,status:'unassigned' as const,schedule:null};const owner=await getDocument<Profile>('staff',lead.owner);if(!owner.active||owner.revocationPending||!canUseCRM(owner)||isRestrictedManager(owner))return {leadVersion:lead.version,status:'unavailable' as const,schedule:null};const raw=owner.availabilitySchedule||'';if(!raw)return {leadVersion:lead.version,status:'unset' as const,schedule:null};let schedule=null;try{schedule=parseAvailability(JSON.parse(raw));}catch{}return {leadVersion:lead.version,status:schedule?'set' as const:'invalid' as const,schedule};}));
}
