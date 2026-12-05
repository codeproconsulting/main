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
}
