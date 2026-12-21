import {AppwriteError,createDocument,getDocument,updateDocument} from '~/lib/appwrite.server';
import {canManage,canUseCRM,type Staff} from './domain';
import {allow,audit,definitiveWriteRejection,leadFor,serialized,staffAccessLock,UnconfirmedMutation,writableEnquiry,requireDuplicatePair} from './crm.server';
import {leadSheetFields} from './enquiry-profile';
import {emptyEducationProfile,educationFields,validateEducationProfile,type EducationProfile} from './education-profile';
type RecordValue=EducationProfile&{leadId:string;version:number};
const validId=(id:string)=>/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(id);
function enabled(){if(process.env.CRM_EDUCATION_PROFILE_ENABLED!=='true')throw new Response('Education profiles are unavailable.',{status:404});}
async function actor(staff:Staff){const current=await getDocument<Staff>('staff',staff.$id);allow(current.active&&!current.revocationPending&&current.$id===staff.$id&&canUseCRM(current));return current;}
async function stored(id:string){try{const row=await getDocument<RecordValue>('education_profiles',id);if(row.leadId!==id||!Number.isSafeInteger(row.version)||row.version<1)throw Error();const value=Object.fromEntries(Object.keys(educationFields).map(key=>[key,row[key as keyof EducationProfile]]));return {version:row.version,value:validateEducationProfile(value)};}catch(error){if(error instanceof AppwriteError&&error.status===404)return {version:0,value:emptyEducationProfile()};if(error instanceof AppwriteError)throw error;throw new Response('Education profile needs review.',{status:409});}}
export async function educationProfileFor(staff:Staff,id:string){enabled();if(!validId(id))throw new Response('Invalid enquiry.',{status:400});const current=await actor(staff),lead=await leadFor(current,id),profile=await stored(id),fresh=await actor(staff),latest=await leadFor(fresh,id);if(lead.version!==latest.version)throw new Response('Enquiry changed. Reload.',{status:409});const sheet=profile.version===0?leadSheetFields(latest.details):undefined;
 const suggestions=sheet && !latest.duplicateOf ? {
  sheetPrefill:true,
  value:{...profile.value,qualification:sheet.qualification,targetCountries:latest.country||''}
 } : {};
 return {leadVersion:lead.version,readOnly:Boolean(lead.duplicateOf),...profile,...suggestions};
}
export async function saveEducationProfile(staff:Staff,id:string,input:{leadVersion:number;version:number;value:EducationProfile;reason:string}){enabled();if(!validId(id)||!input||!Number.isSafeInteger(input.leadVersion)||input.leadVersion<1||!Number.isSafeInteger(input.version)||input.version<0||input.version===Number.MAX_SAFE_INTEGER||typeof input.reason!=='string'||!input.reason.trim()||input.reason.length>1000)throw new Response('Enter a reason and valid versions.',{status:400});const value=validateEducationProfile(input.value);return serialized(`lead:${id}`,()=>serialized(staffAccessLock,async()=>{const current=await actor(staff),lead=await writableEnquiry(current,id);if(lead.version!==input.leadVersion)throw new Response('Enquiry changed. Reload.',{status:409});const previous=await stored(id);if(previous.version!==input.version)throw new Response('Education profile changed. Reload.',{status:409});const record={leadId:id,...value,version:previous.version+1};try{await audit(current,id,'lead','Education profile change requested',{version:previous.version,changed:Object.keys(educationFields).filter(key=>previous.value[key as keyof EducationProfile]!==value[key as keyof EducationProfile]),reason:input.reason.trim()});if(previous.version)await updateDocument('education_profiles',id,record);else await createDocument('education_profiles',record,id);}catch(error){if(definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Education profile could not be confirmed. Ask an administrator before retrying.');}return {version:record.version};}));}

function duplicateEducationEnabled(){enabled();if(process.env.CRM_DUPLICATE_EDUCATION_REVIEW_ENABLED!=='true')throw new Response('Duplicate education review is unavailable.',{status:404});}
function validatePairIds(sourceId:string,retainedId:string){if(!validId(sourceId)||!validId(retainedId)||sourceId===retainedId)throw new Response('Choose two different enquiries.',{status:400});}
async function duplicateEducationContext(staff:Staff,sourceId:string,retainedId:string){
 const current=await actor(staff);allow(canManage(current));const [source,retained]=await Promise.all([leadFor(current,sourceId),leadFor(current,retainedId)]);requireDuplicatePair(source,retained);
 const [sourceProfile,retainedProfile]=await Promise.all([stored(sourceId),stored(retainedId)]);return {current,source,retained,sourceProfile,retainedProfile};
}
export async function previewDuplicateEducation(staff:Staff,sourceId:string,retainedId:string){
 duplicateEducationEnabled();validatePairIds(sourceId,retainedId);const [first,second]=[sourceId,retainedId].sort();
 return serialized(`lead:${first}`,()=>serialized(`lead:${second}`,()=>serialized(staffAccessLock,async()=>{
  const {source,retained,sourceProfile,retainedProfile}=await duplicateEducationContext(staff,sourceId,retainedId);
  return {sourceLeadVersion:source.version,retainedLeadVersion:retained.version,source:sourceProfile,retained:retainedProfile};
 })));
}
export async function copyDuplicateEducation(staff:Staff,sourceId:string,input:{retainedId:string;sourceLeadVersion:number;retainedLeadVersion:number;sourceProfileVersion:number;retainedProfileVersion:number;selected:string[];reason:string}){
 duplicateEducationEnabled();if(!input||typeof input.retainedId!=='string')throw new Response('Invalid education review.',{status:400});validatePairIds(sourceId,input.retainedId);
 const keys=Object.keys(educationFields);if(![input.sourceLeadVersion,input.retainedLeadVersion].every(v=>Number.isSafeInteger(v)&&v>0)||![input.sourceProfileVersion,input.retainedProfileVersion].every(v=>Number.isSafeInteger(v)&&v>=0)||!Array.isArray(input.selected)||!input.selected.length||input.selected.some(key=>typeof key!=='string'||!keys.includes(key))||new Set(input.selected).size!==input.selected.length||typeof input.reason!=='string'||!input.reason.trim()||input.reason.length>1000)throw new Response('Select fields and enter a reason.',{status:400});
 const [first,second]=[sourceId,input.retainedId].sort();return serialized(`lead:${first}`,()=>serialized(`lead:${second}`,()=>serialized(staffAccessLock,async()=>{
  const {current,source,retained,sourceProfile,retainedProfile}=await duplicateEducationContext(staff,sourceId,input.retainedId);
  if(source.version!==input.sourceLeadVersion||retained.version!==input.retainedLeadVersion||sourceProfile.version!==input.sourceProfileVersion||retainedProfile.version!==input.retainedProfileVersion||retainedProfile.version>=Number.MAX_SAFE_INTEGER)throw new Response('Enquiries or education profiles changed. Reload.',{status:409});
  const selected=input.selected as (keyof EducationProfile)[];if(selected.some(key=>sourceProfile.value[key]===retainedProfile.value[key]))throw new Response('Selected fields no longer differ. Reload.',{status:409});
  const value=validateEducationProfile({...retainedProfile.value,...Object.fromEntries(selected.map(key=>[key,sourceProfile.value[key]]))});
  const record={leadId:input.retainedId,...value,version:retainedProfile.version+1},details={retainedId:input.retainedId,sourceProfileVersion:sourceProfile.version,retainedProfileVersion:retainedProfile.version,fields:selected,reason:input.reason.trim()};let event;
  try{event=await audit(current,sourceId,'lead','Duplicate education reconciliation requested',{...details,state:'pending'});if(retainedProfile.version)await updateDocument('education_profiles',input.retainedId,record);else await createDocument('education_profiles',record,input.retainedId);}
  catch(error){if(definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Education reconciliation could not be confirmed. Ask an administrator before retrying.');}
  try{await updateDocument('activities',event.$id,{event:'Duplicate education reconciled',details:JSON.stringify({...details,state:'completed'})});}catch{throw new UnconfirmedMutation('Education reconciliation audit could not be confirmed. Ask an administrator before retrying.');}
  return {version:record.version};
 })));
}
