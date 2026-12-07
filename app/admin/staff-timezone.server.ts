import {getDocument,updateDocument} from '~/lib/appwrite.server';
import {allow,definitiveWriteRejection,serialized,staffAccessLock,UnconfirmedMutation} from './crm.server';
import {roles,type Staff} from './domain';
type Profile=Staff&{displayTimezone?:string};
export const defaultStaffTimezone='Asia/Karachi';
export function canonicalStaffTimezone(value:unknown){
 if(typeof value!=='string'||value.length>64||!(/^(?:UTC|[A-Za-z_+-]+(?:\/[A-Za-z0-9_+.-]+)+)$/.test(value)))return null;
 try{return new Intl.DateTimeFormat('en',{timeZone:value}).resolvedOptions().timeZone;}catch{return null;}
}
function enabled(){if(process.env.CRM_STAFF_TIMEZONE_ENABLED!=='true')throw new Response('Display timezone settings are unavailable.',{status:404});}
async function current(staff:Staff){const actor=await getDocument<Profile>('staff',staff.$id);allow(actor.$id===staff.$id&&actor.active&&!actor.revocationPending&&roles.includes(actor.role));return actor;}
export async function staffTimezone(staff:Staff){enabled();const actor=await current(staff),raw=actor.displayTimezone||'';return {timezone:canonicalStaffTimezone(raw)||defaultStaffTimezone,expected:raw,invalidStored:Boolean(raw&&!canonicalStaffTimezone(raw))};}
export async function saveStaffTimezone(staff:Staff,input:{timezone:unknown;expected:unknown}){
 enabled();const zone=canonicalStaffTimezone(input?.timezone);if(!zone||typeof input?.expected!=='string'||input.expected.length>64)throw new Response('Enter a valid IANA timezone, such as Asia/Karachi or Europe/London.',{status:400});
 return serialized(staffAccessLock,async()=>{const actor=await current(staff);if((actor.displayTimezone||'')!==input.expected)throw new Response('Your timezone changed. Reload before saving.',{status:409});if(actor.displayTimezone===zone)return {timezone:zone};try{await updateDocument('staff',actor.$id,{displayTimezone:zone});}catch(error){if(definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('The timezone update could not be confirmed. Ask an administrator before retrying.');}return {timezone:zone};});
}
