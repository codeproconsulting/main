import {AppwriteError,getDocument} from '~/lib/appwrite.server';
import {tagMembershipIdFromKey} from './lead-tag-membership';
import {requireReadyTagIndex} from './lead-tag-index.server';

export function intakeTagKey(value:string){
 if(typeof value!=='string'||!value.trim()||value.length>40||/[\u0000-\u001f\u007f]/.test(value))throw new Response('Invalid tag filter.',{status:400});
 return value.trim().replace(/\s+/g,' ').toLowerCase();
}
// Call only while holding staffAccessLock.
export async function hasIntakeTag(leadId:string,key:string){
 const id=tagMembershipIdFromKey(leadId,key);let row:{ $id:string;leadId:string;tag:string;active:boolean };
 try{row=await getDocument('lead_tag_memberships',id);}catch(error){if(error instanceof AppwriteError&&error.status===404)return false;throw error;}
 if(row.$id!==id||row.leadId!==leadId||row.tag!==key||typeof row.active!=='boolean')throw new Response('Tag index needs review.',{status:503});
 return row.active;
}
// Call only while holding both the enquiry and staff-access locks.
export async function requireIntakeSelection(leadId:string,intake:string,tag:string){
 if(process.env.CRM_EDUCATION_PROFILE_ENABLED!=='true'||process.env.CRM_INTAKE_FILTER_ENABLED!=='true')throw new Response('Intake filtering is unavailable.',{status:404});
 let profile:{leadId:string;intake:string;version:number};
 try{profile=await getDocument('education_profiles',leadId);}catch(error){if(error instanceof AppwriteError&&error.status===404)throw new Response('Intake changed. Reload the selection.',{status:409});throw error;}
 if(profile.leadId!==leadId||profile.intake!==intake||!Number.isSafeInteger(profile.version)||profile.version<1)throw new Response('Intake changed. Reload the selection.',{status:409});
 if(tag){await requireReadyTagIndex();if(!await hasIntakeTag(leadId,intakeTagKey(tag)))throw new Response('Tag changed. Reload the selection.',{status:409});}
}
