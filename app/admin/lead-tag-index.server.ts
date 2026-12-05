import {AppwriteError,createDocument,getDocument,updateDocument} from '~/lib/appwrite.server';
import {UnconfirmedMutation} from './crm.server';
import {tagMembershipChanges} from './lead-tag-membership';

type Membership={leadId:string;tag:string;active:boolean};

// Call under the enquiry mutation lock. An unconfirmed change must retain that lock.
export async function updateTagMemberships(leadId:string,before:string[],after:string[]) {
 const changes=tagMembershipChanges(leadId,before,after);
 for(const [rows,active] of [[changes.add,true],[changes.remove,false]] as const) for(const {id,tag} of rows) {
  try {
   let existing:Membership|undefined;
   try {existing=await getDocument<Membership>('lead_tag_memberships',id);}
   catch(error) {if(!(error instanceof AppwriteError&&error.status===404))throw error;}
   if(existing&&(existing.leadId!==leadId||existing.tag!==tag||typeof existing.active!=='boolean'))throw new Error('Invalid membership identity.');
   if(!existing) await createDocument('lead_tag_memberships',{leadId,tag,active},id);
   else if(existing.active!==active) await updateDocument('lead_tag_memberships',id,{active});
  } catch {throw new UnconfirmedMutation('Tag membership needs administrator reconciliation.');}
 }
 if(changes.add.length||changes.remove.length)await bumpTagIndexEpoch();
}

// Callers hold staffAccessLock; a failed write must retain it.
export async function bumpTagIndexEpoch(){
 try{let current:{version:number}|undefined;try{current=await getDocument<{version:number}>('lead_tag_index_epoch','epoch');}catch(error){if(!(error instanceof AppwriteError&&error.status===404))throw error;}
  if(current&&(!Number.isSafeInteger(current.version)||current.version<1||current.version>=Number.MAX_SAFE_INTEGER))throw Error('Invalid epoch.');
  if(current)await updateDocument('lead_tag_index_epoch','epoch',{version:current.version+1});else await createDocument('lead_tag_index_epoch',{version:1},'epoch');
 }catch{throw new UnconfirmedMutation('Tag index version needs administrator reconciliation.');}
}
export async function readTagIndexEpoch(){
 try{const value=await getDocument<{version:number}>('lead_tag_index_epoch','epoch');if(!Number.isSafeInteger(value.version)||value.version<1)throw Error();return value.version;}catch{throw new Response('Tag index needs review.',{status:503});}
}

// The caller must hold staffAccessLock for the entire indexed read.
export async function requireReadyTagIndex(){
 if(process.env.CRM_LEAD_TAG_FILTER_ENABLED!=='true'||process.env.CRM_LEAD_TAG_INDEX_WRITE_ENABLED!=='true')throw new Response('Tag filtering is unavailable.',{status:404});
 try{
  const backfill=await getDocument<{status:string}>('lead_tag_index_progress','backfill');
  const verification=await getDocument<{phase:string;missing:number;stale:number;orphaned:number;ready?:boolean}>('lead_tag_index_verification','verification');
  if(backfill.status!=='scan_complete'||verification.phase!=='complete'||verification.ready!==true||verification.missing!==0||verification.stale!==0||verification.orphaned!==0)throw new Response('Tag index is not ready.',{status:503});
 }catch(error){if(error instanceof Response)throw error;throw new Response('Tag index is not ready.',{status:503});}
}
