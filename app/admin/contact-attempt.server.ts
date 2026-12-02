import {createHash} from 'node:crypto';
import {AppwriteError,createDocument,getDocument} from '~/lib/appwrite.server';
import {allow,leadFor,serialized,staffAccessLock,writableEnquiry} from './crm.server';
import {canUseCRM,isRestrictedManager,type Activity,type Staff} from './domain';

import {contactChannels,contactOutcomes} from './contact-attempt';
export async function recordContactAttempt(staff:Staff,leadId:string,input:{submissionId:string;channel:string;outcome:string;note:string}){
 if(process.env.CRM_CONTACT_LOG_ENABLED!=='true')throw new Response('Contact logging is unavailable.',{status:404});
 if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(leadId)||!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.submissionId)||!contactChannels.some(value=>value===input.channel)||!contactOutcomes.some(value=>value===input.outcome)||typeof input.note!=='string'||input.note.trim().length>2000)throw new Response('Choose a valid contact channel and outcome.',{status:400});
 return serialized(`lead:${leadId}`,()=>serialized(staffAccessLock,async()=>{
  const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.active&&canUseCRM(actor)&&!isRestrictedManager(actor)&&!actor.revocationPending);
  await writableEnquiry(actor,leadId);
  const id=createHash('sha256').update(`contact-attempt:${actor.$id}:${leadId}:${input.submissionId.toLowerCase()}`).digest('hex').slice(0,36),entry={actor:actor.$id,entityId:leadId,entityType:'lead',event:'Contact attempt logged',details:JSON.stringify({channel:input.channel,outcome:input.outcome,note:input.note.trim()})};
  try{return await createDocument('activities',entry,id);}catch(error){
   let saved:Activity;try{saved=await getDocument<Activity>('activities',id);}catch(readError){if(readError instanceof AppwriteError&&readError.status===404)throw error;throw readError;}
   if(saved.actor!==entry.actor||saved.entityId!==leadId||saved.entityType!==entry.entityType||saved.event!==entry.event||saved.details!==entry.details)throw new Response('This submission ID belongs to a different contact attempt.',{status:409});
   await leadFor(actor,leadId);return saved;
  }
 }));
}
