import {getDocument,updateDocument} from '~/lib/appwrite.server';
import {allow,definitiveWriteRejection,serialized,staffAccessLock,UnconfirmedMutation} from './crm.server';
import {canUseCRM,isRestrictedManager,type Staff} from './domain';
type Profile=Staff&{digestEmail?:string;reminderEmail?:string};
function enabled(){if(process.env.CRM_OVERDUE_DIGEST_ENABLED!=='true')throw new Response('Digest preferences are unavailable.',{status:404});}
async function current(staff:Staff){const actor=await getDocument<Profile>('staff',staff.$id);allow(actor.$id===staff.$id&&actor.active&&!actor.revocationPending&&canUseCRM(actor)&&!isRestrictedManager(actor));return actor;}
export async function digestPreference(staff:Staff){enabled();const actor=await current(staff);return {enabled:actor.digestEmail==='enabled',remindersEnabled:actor.reminderEmail==='enabled'};}
export async function saveDigestPreference(staff:Staff,value:unknown){enabled();if(value!=='enabled'&&value!=='disabled')throw new Response('Choose a digest setting.',{status:400});return serialized(staffAccessLock,async()=>{const actor=await current(staff);if(actor.digestEmail===value)return;try{await updateDocument('staff',actor.$id,{digestEmail:value});}catch(error){if(definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('The digest preference could not be confirmed. Contact an administrator.');}});}
