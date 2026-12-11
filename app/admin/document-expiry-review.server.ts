import {AppwriteError,getDocument,listDocuments,query} from '~/lib/appwrite.server';
import {allow,leadFor,serialized,staffAccessLock} from './crm.server';
import {canManage,canUseCRM,isRestrictedManager,type Staff} from './domain';
import {documentCategories,documentStatuses,documentState,expiryDay,type ClientDocument} from './document-domain';
import {documentVersionLinks} from './document-version-store.server';
import {requireActiveTeam} from './team-scope.server';
import {createCipheriv,createDecipheriv,createHash,randomBytes} from 'node:crypto';

async function sameStaff(original:Staff,current:Staff){const team=isRestrictedManager(original);allow(current.$id===original.$id&&current.active&&!current.revocationPending&&current.role===original.role&&current.managerScope===original.managerScope&&current.teamId===original.teamId&&canUseCRM(current)&&isRestrictedManager(current)===team);if(team){allow(process.env.CRM_TEAM_DOCUMENT_EXPIRY_REVIEW_ENABLED==='true'&&current.managerScope==='team');await requireActiveTeam(current);}}
const validId=(value:string)=>typeof value==='string'&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(value);
function cursorKey(){const secret=process.env.SESSION_SECRET;if(!secret||secret.length<32)throw new Response('Document review cursor is unavailable.',{status:503});return createHash('sha256').update('document-expiry-cursor-v1\0').update(secret).digest();}
function encodeCursor(staff:Staff,id:string){const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',cursorKey(),iv);const payload=JSON.stringify({id,staff:staff.$id,role:staff.role,scope:staff.managerScope||'',team:staff.teamId||'',expires:Date.now()+3600000});const encrypted=Buffer.concat([cipher.update(payload),cipher.final()]);return Buffer.concat([iv,cipher.getAuthTag(),encrypted]).toString('base64url');}
function decodeCursor(staff:Staff,value:string){if(!/^[A-Za-z0-9_-]{40,512}$/.test(value))throw new Response('Invalid review cursor.',{status:400});const key=cursorKey();try{const bytes=Buffer.from(value,'base64url'),cipher=createDecipheriv('aes-256-gcm',key,bytes.subarray(0,12));cipher.setAuthTag(bytes.subarray(12,28));const parsed=JSON.parse(Buffer.concat([cipher.update(bytes.subarray(28)),cipher.final()]).toString());if(!validId(parsed.id)||parsed.staff!==staff.$id||parsed.role!==staff.role||parsed.scope!==(staff.managerScope||'')||parsed.team!==(staff.teamId||'')||!Number.isSafeInteger(parsed.expires)||parsed.expires<=Date.now())throw Error('invalid');return parsed.id as string;}catch{throw new Response('Invalid or expired review cursor. Return to the first page.',{status:400});}}
export async function documentExpiryReview(staff:Staff,after:string,now=new Date().toISOString()){
 if(process.env.CRM_DOCUMENT_EXPIRY_REVIEW_ENABLED!=='true'||process.env.CRM_DOCUMENT_VERSIONING_ENABLED!=='true')throw new Response('Document expiry review is unavailable.',{status:404});
 allow(staff.active&&!staff.revocationPending&&canUseCRM(staff));if(isRestrictedManager(staff)){allow(process.env.CRM_TEAM_DOCUMENT_EXPIRY_REVIEW_ENABLED==='true'&&staff.managerScope==='team');await requireActiveTeam(staff);}const afterId=after?decodeCursor(staff,after):'';
 const time=Date.parse(now);if(!Number.isFinite(time))throw new Response('Invalid review time.',{status:400});const through=new Date(time+30*86400000).toISOString(),size=25;
 const parentIds:string[]=[],seenParents=new Set<string>();
 if(!canManage(staff)){
  let cursor='';do{const result=await listDocuments<{$id:string}>('leads',[query('equal',isRestrictedManager(staff)?'teamId':'owner',[isRestrictedManager(staff)?staff.teamId:staff.$id]),query('select',undefined,['$id']),query('orderAsc','$id'),query('limit',undefined,[100]),...(cursor?[query('cursorAfter',undefined,[cursor])]:[])]);if(result.documents.length>100||parentIds.length+result.documents.length>5000)throw new Response('Too many enquiries for this review. Open documents from each enquiry.',{status:503});for(const row of result.documents){if(!validId(row.$id)||seenParents.has(row.$id))throw new Response('Enquiry scope could not be paged safely.',{status:503});parentIds.push(row.$id);seenParents.add(row.$id);}const next=result.documents.length===100?result.documents.at(-1)!.$id:'';if(next&&next===cursor)throw new Response('Enquiry scope could not be paged safely.',{status:503});cursor=next;}while(cursor);
 }
 const batches=canManage(staff)?[undefined]:Array.from({length:Math.ceil(parentIds.length/50)},(_,i)=>parentIds.slice(i*50,i*50+50));
 const candidates:Pick<ClientDocument,'$id'|'leadId'|'expiresAt'>[]=[];
 for(let start=0;start<batches.length;start+=4){const pages=await Promise.all(batches.slice(start,start+4).map(ids=>listDocuments<Pick<ClientDocument,'$id'|'leadId'|'expiresAt'>>('documents',[query('select',undefined,['$id','leadId','expiresAt']),query('greaterThan','expiresAt',['']),query('lessThanEqual','expiresAt',[through]),...(ids?[query('equal','leadId',ids)]:[]),...(afterId?[query('greaterThan','$id',[afterId])]:[]),query('orderAsc','$id'),query('limit',undefined,[size+1])])));if(pages.some(page=>page.documents.length>size+1))throw new Response('Document expiry review could not be paged safely.',{status:503});candidates.push(...pages.flatMap(page=>page.documents));}
 candidates.sort((a,b)=>a.$id<b.$id?-1:a.$id>b.$id?1:0);if(new Set(candidates.map(row=>row.$id)).size!==candidates.length)throw new Response('Document expiry review needs reconciliation.',{status:503});
 const first=candidates.slice(0,size),items=[];
 for(const candidate of first){
  if(!validId(candidate.$id)||!validId(candidate.leadId))throw new Response('Document expiry review needs reconciliation.',{status:503});
  try{const item=await serialized(`lead:${candidate.leadId}`,()=>serialized(staffAccessLock,async()=>{
   const current=await getDocument<Staff>('staff',staff.$id);await sameStaff(staff,current);const lead=await leadFor(current,candidate.leadId);
   const doc=await getDocument<ClientDocument>('documents',candidate.$id).catch(error=>{if(error instanceof AppwriteError&&error.status===404)return null;throw error;});if(!doc||doc.$id!==candidate.$id||doc.leadId!==candidate.leadId||doc.expiresAt!==candidate.expiresAt||!Number.isFinite(Date.parse(doc.expiresAt))||Date.parse(doc.expiresAt)>Date.parse(through))return null;
   const history=await documentVersionLinks(doc.leadId);
   for(const link of history.links.filter(link=>link.previous===doc.$id||link.next===doc.$id)){
    const relatedId=link.previous===doc.$id?link.next:link.previous;
    const related=await getDocument<ClientDocument>('documents',relatedId).catch(error=>{if(error instanceof AppwriteError&&error.status===404)throw new Response('Document version history needs reconciliation.',{status:503});throw error;});
    if(related.$id!==relatedId||related.leadId!==doc.leadId||related.category!==doc.category)throw new Response('Document version history needs reconciliation.',{status:503});
   }
   if(history.links.some(link=>link.previous===doc.$id))return null;
   return {id:doc.$id,leadId:doc.leadId,leadName:typeof lead.name==='string'&&lead.name.length<=200?lead.name:'Enquiry',category:documentCategories.some(value=>value===doc.category)?doc.category:'Other document',expiryDay:expiryDay(doc.expiresAt),state:documentState(doc,time),status:documentStatuses.some(value=>value===doc.status)?doc.status:'',reviewVersion:Number.isSafeInteger(doc.reviewVersion)&&doc.reviewVersion!>=0?doc.reviewVersion:doc.reviewVersion===undefined?0:null,canReview:Number.isFinite(Date.parse(doc.scannedAt||''))&&documentStatuses.some(value=>value===doc.status)&&(doc.reviewVersion===undefined||Number.isSafeInteger(doc.reviewVersion)&&doc.reviewVersion!>=0),...(isRestrictedManager(current)&&process.env.CRM_MOBILE_TEAM_DOCUMENT_EXPIRY_PREVIEW_ENABLED==='true'&&Number.isFinite(Date.parse(doc.scannedAt||''))&&['application/pdf','image/jpeg','image/png','image/webp'].includes(doc.mime)?{previewMime:doc.mime}:{})};
  }));if(item)items.push(item);}catch(error){if(error instanceof Response&&[403,404].includes(error.status))continue;throw error;}
 }
 const current=await serialized(staffAccessLock,()=>getDocument<Staff>('staff',staff.$id));await sameStaff(staff,current);
 const more=candidates.length>size,next=more?encodeCursor(staff,first.at(-1)!.$id):'';
 return {items,next,limited:false,asOf:now,through};
}
