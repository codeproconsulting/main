import {AppwriteError,createDocument,getDocument,updateDocument} from "~/lib/appwrite.server";
import {emailKey,phoneKey} from "~/lib/lead-contact";
import {allow,audit,definitiveWriteRejection,field,serialized,staffAccessLock,UnconfirmedMutation,writableEnquiry} from "./crm.server";
import {canManage,type Staff} from "./domain";

export type ContactMaster={$id:string;name:string;email:string;phone:string;version:number;updatedBy:string};
export const contactMasterEnabled=()=>process.env.CRM_CONTACT_MASTER_ENABLED==="true";
async function currentManager(staff:Staff){const actor=await getDocument<Staff>("staff",staff.$id);allow(actor.active&&!actor.revocationPending&&canManage(actor));return actor;}
async function master(group:string){
 try{return await getDocument<ContactMaster>("contact_profiles",group);}
 catch(error){if(error instanceof AppwriteError&&error.status===404)return null;throw error;}
}
export async function contactMasterFor(staff:Staff,leadId:string){
 allow(staff.active&&canManage(staff));
 if(!contactMasterEnabled())return null;
 const actor=await currentManager(staff),lead=await writableEnquiry(actor,leadId);
 if(!lead.contactGroup)throw new Response("This enquiry is no longer linked to a contact.",{status:409});
 const profile=await master(lead.contactGroup);
 const fresh=await writableEnquiry(await currentManager(staff),leadId);
 if(fresh.contactGroup!==lead.contactGroup||fresh.version!==lead.version)throw new Response("The contact link changed. Reload this profile.",{status:409});
 return {group:lead.contactGroup,anchorVersion:lead.version,original:{name:lead.name,email:lead.email,phone:lead.phone},profile:profile?{name:profile.name,email:profile.email,phone:profile.phone,version:profile.version}:null};
}
export async function saveContactMaster(staff:Staff,leadId:string,form:FormData){
 allow(staff.active&&canManage(staff));
 if(!contactMasterEnabled())throw new Response("Shared contact editing is not enabled.",{status:409});
 const group=field(form,"group",36),expected=field(form,"version",16),anchorVersion=field(form,"anchorVersion",16);
 const comparedId=field(form,'comparisonTarget',36),comparedVersion=field(form,'comparisonTargetVersion',16);
 if(Boolean(comparedId)!==Boolean(comparedVersion)||comparedId&&(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(comparedId)||comparedId===leadId||!/^[1-9]\d*$/.test(comparedVersion)||!Number.isSafeInteger(Number(comparedVersion))))throw new Response('Reload the duplicate comparison before saving.',{status:400});
 if(comparedId&&process.env.CRM_DUPLICATE_CONTACT_GUARD_ENABLED!=='true')throw new Response('Duplicate contact corrections are unavailable.',{status:404});
 const name=field(form,"name",200),email=emailKey(field(form,"email",254)),phone=field(form,"phone",80),reason=field(form,"reason",1000);
 if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(group)||!/^\d+$/.test(expected)||!Number.isSafeInteger(Number(expected))||!Number.isSafeInteger(Number(anchorVersion))||Number(anchorVersion)<1||!/^\d+$/.test(anchorVersion))throw new Response("Reload the current contact version before saving.",{status:400});
 if(!name||!reason||/[\u0000-\u001f\u007f]/.test(name+email+phone)||email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||phone&&!phoneKey(phone)||!email&&!phone)throw new Response("Enter a name, valid email or phone, and a correction reason.",{status:400});
 const leadIds=comparedId?[leadId,comparedId].sort():[leadId];
 const withLeads=<T,>(index:number,operation:()=>Promise<T>):Promise<T>=>index===leadIds.length?operation():serialized(`lead:${leadIds[index]}`,()=>withLeads(index+1,operation));
 return withLeads(0,()=>serialized(staffAccessLock,()=>serialized(`contact:${group}`,async()=>{
  const actor=await currentManager(staff),lead=await writableEnquiry(actor,leadId);
  if(lead.contactGroup!==group||lead.version!==Number(anchorVersion))throw new Response("The enquiry or contact link changed. Reload before saving.",{status:409});
  if(comparedId){const compared=await writableEnquiry(actor,comparedId);if(compared.version!==Number(comparedVersion)||compared.contactGroup!==group||typeof lead.service!=='string'||typeof compared.service!=='string'||typeof lead.country!=='string'||typeof compared.country!=='string'||lead.service.trim().toLowerCase()!==compared.service.trim().toLowerCase()||lead.country.trim().toLowerCase()!==compared.country.trim().toLowerCase())throw new Response('The duplicate comparison changed. Reload before saving.',{status:409});}
  const previous=await master(group),version=previous?.version??0;
  if(!Number.isSafeInteger(version)||version<0||version!==Number(expected)||version===Number.MAX_SAFE_INTEGER)throw new Response("The shared contact changed. Reload before saving.",{status:409});
  const next={name,email,phone,version:version+1,updatedBy:actor.$id};
  try{await audit(actor,group,"contact","Shared contact correction requested",{anchor:leadId,...(comparedId?{comparisonTarget:comparedId,comparisonTargetVersion:Number(comparedVersion)}:{}),reason,before:previous?{name:previous.name,email:previous.email,phone:previous.phone,version}:null,after:next});}
  catch(error){if(definitiveWriteRejection(error))throw new Response("The contact service rejected this correction. Reload and verify setup before retrying.",{status:(error as AppwriteError).status});throw new UnconfirmedMutation("Contact audit was not confirmed. Ask an administrator to reconcile before retrying.");}
  try{if(previous)await updateDocument("contact_profiles",group,next);else await createDocument("contact_profiles",next,group);}
  catch(error){if(definitiveWriteRejection(error))throw new Response("The contact service rejected this correction. Reload and verify setup before retrying.",{status:(error as AppwriteError).status});throw new UnconfirmedMutation("The contact correction may have saved. Reload and ask an administrator to reconcile before retrying.");}
  return {name,email,phone,version:next.version};
 })));
}
