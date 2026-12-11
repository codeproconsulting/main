import {tagMembershipId,tagMembershipIdFromKey} from './lead-tag-membership';
import {updateTagMemberships,bumpTagIndexEpoch} from './lead-tag-index.server';
import {AppwriteError,createDocument,getDocument,updateDocument,listDocuments,query} from '~/lib/appwrite.server';
import {canManage,canUseCRM,type Staff} from './domain';
import {allow,audit,definitiveWriteRejection,leadFor,serialized,staffAccessLock,UnconfirmedMutation,writableEnquiry,requireDuplicatePair} from './crm.server';
type TagRecord={leadId:string;tags:string;version:number};
const idPattern=/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/;
function enabled(){if(process.env.CRM_LEAD_TAGS_ENABLED!=='true')throw new Response('Enquiry tags are unavailable.',{status:404});}
async function actor(staff:Staff){const current=await getDocument<Staff>('staff',staff.$id);allow(current.active&&!current.revocationPending&&current.$id===staff.$id&&canUseCRM(current));return current;}
function tagName(value:string){if(typeof value!=='string')throw new Response('Invalid tag.',{status:400});const tag=value.trim().replace(/\s+/g,' ');if(!tag||tag.length>40||/[\u0000-\u001f\u007f]/.test(value))throw new Response('Enter a tag of up to 40 characters.',{status:400});return tag;}
async function stored(id:string){try{const record=await getDocument<TagRecord>('lead_tag_sets',id);if(record.leadId!==id||!Number.isSafeInteger(record.version)||record.version<1)throw Error();const tags:unknown=JSON.parse(record.tags);if(!Array.isArray(tags)||tags.length>50||tags.some(t=>typeof t!=='string'||tagName(t)!==t)||new Set(tags.map(t=>t.toLowerCase())).size!==tags.length)throw Error();return {version:record.version,tags:tags as string[]};}catch(error){if(error instanceof AppwriteError&&error.status===404)return {version:0,tags:[] as string[]};if(error instanceof AppwriteError)throw error;throw new Response('Enquiry tags need review.',{status:409});}}
export async function leadTagsFor(staff:Staff,id:string){enabled();if(!idPattern.test(id))throw new Response('Invalid enquiry.',{status:400});const current=await actor(staff),lead=await leadFor(current,id),record=await stored(id),fresh=await actor(staff),latest=await leadFor(fresh,id);if(lead.version!==latest.version)throw new Response('Enquiry changed. Reload.',{status:409});return {leadVersion:lead.version,readOnly:Boolean(lead.duplicateOf),...record};}
export async function changeLeadTag(staff:Staff,id:string,input:{leadVersion:number;version:number|null;operation:'add'|'remove';tag:string;reason:string}){enabled();if(!idPattern.test(id)||!input||!Number.isSafeInteger(input.leadVersion)||input.leadVersion<1||input.version!==null&&(!Number.isSafeInteger(input.version)||input.version<0)||!['add','remove'].includes(input.operation)||typeof input.reason!=='string'||!input.reason.trim()||input.reason.length>1000)throw new Response('Invalid tag change.',{status:400});const tag=tagName(input.tag);return serialized(`lead:${id}`,()=>serialized(staffAccessLock,async()=>{const current=await actor(staff);if(input.version===null)allow(canManage(current));const lead=await writableEnquiry(current,id);if(lead.version!==input.leadVersion)throw new Response('Enquiry changed. Reload.',{status:409});const previous=await stored(id);if(input.version!==null&&previous.version!==input.version||previous.version===Number.MAX_SAFE_INTEGER)throw new Response('Tags changed. Reload.',{status:409});const index=previous.tags.findIndex(item=>item.toLowerCase()===tag.toLowerCase());if(input.operation==='add'&&index>=0||input.operation==='remove'&&index<0)return {version:previous.version,unchanged:true};if(input.operation==='add'&&previous.tags.length>=50)throw new Response('This enquiry already has 50 tags.',{status:400});const tags=input.operation==='add'?[...previous.tags,tag]:previous.tags.filter((_,i)=>i!==index),record={leadId:id,tags:JSON.stringify(tags),version:previous.version+1};if(record.tags.length>3000)throw new Response('Tags exceed the storage limit.',{status:400});try{await audit(current,id,'lead','Enquiry tag change requested',{operation:input.operation,tag,version:previous.version,reason:input.reason.trim()});if(previous.version)await updateDocument('lead_tag_sets',id,record);else await createDocument('lead_tag_sets',record,id);}catch(error){if(definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Tag change could not be confirmed. Ask an administrator before retrying.');}if(process.env.CRM_LEAD_TAG_INDEX_WRITE_ENABLED==='true')await updateTagMemberships(id,previous.tags,tags);return {version:record.version,unchanged:false};}));}
export async function bulkChangeLeadTags(staff:Staff,entries:{id:string;leadVersion:number}[],operation:'add'|'remove',tag:string,reason:string,refresh?:()=>Promise<Staff>){enabled();allow(staff.active&&canManage(staff));if(!Array.isArray(entries)||!entries.length||entries.length>10||entries.some(item=>!item||typeof item!=='object'||Object.keys(item).sort().join(',')!=='id,leadVersion'||typeof item.id!=='string'||!idPattern.test(item.id)||!Number.isSafeInteger(item.leadVersion)||item.leadVersion<1)||new Set(entries.map(item=>item.id)).size!==entries.length||!['add','remove'].includes(operation)||typeof reason!=='string'||!reason.trim()||reason.length>1000)throw new Response('Invalid bulk tag selection.',{status:400});tagName(tag);const results:{id:string;status:'changed'|'unchanged'|'conflict'|'rejected'|'denied'|'unconfirmed'|'not-attempted'}[]=[];let stopped=false;for(const item of entries){if(stopped){results.push({id:item.id,status:'not-attempted'});continue;}try{const current=refresh?await refresh():staff;allow(current.$id===staff.$id&&canManage(current));const result=await changeLeadTag(current,item.id,{leadVersion:item.leadVersion,version:null,operation,tag,reason});results.push({id:item.id,status:result.unchanged?'unchanged':'changed'});}catch(error){if(error instanceof Response&&error.status===409)results.push({id:item.id,status:'conflict'});else if(error instanceof Response&&error.status===400)results.push({id:item.id,status:'rejected'});else if(error instanceof Response&&[401,403,404].includes(error.status)){results.push({id:item.id,status:'denied'});stopped=true;}else{results.push({id:item.id,status:'unconfirmed'});stopped=true;}}}return {results};}

// Rebuild one enquiry under the same locks as ordinary tag changes; callers must authorize management.
export async function reconcileLeadTagIndex(staff:Staff,id:string){
 enabled();if(process.env.CRM_LEAD_TAG_INDEX_WRITE_ENABLED!=='true')throw new Response('Tag index is unavailable.',{status:404});
 if(!idPattern.test(id))throw new Response('Invalid enquiry.',{status:400});
 return serialized(`lead:${id}`,()=>serialized(staffAccessLock,async()=>{
  const current=await actor(staff);allow(canManage(current));await leadFor(current,id);const record=await stored(id);
  const found=await listDocuments<{leadId:string;tag:string;active:boolean}>('lead_tag_memberships',[query('equal','leadId',[id]),query('equal','active',[true]),query('limit',undefined,[100])]);
  if(found.total>100||found.documents.length!==found.total||found.documents.some(row=>{try{return row.leadId!==id||row.active!==true||row.$id!==tagMembershipIdFromKey(id,row.tag);}catch{return true;}}))throw new Response('Tag index needs administrator review.',{status:409});
  const before=found.documents.map(row=>row.tag);
  try{await audit(current,id,'lead','Enquiry tag index reconciliation requested',{version:record.version});await updateTagMemberships(id,before,record.tags);}catch{throw new UnconfirmedMutation('Tag index reconciliation needs administrator review.');}
  return {version:record.version};
 }));
}

// Caller persists the returned cursor only after a successful page; a retry safely repeats that page.
export async function backfillLeadTagIndexPage(staff:Staff,cursor=''){
 enabled();if(process.env.CRM_LEAD_TAG_INDEX_WRITE_ENABLED!=='true')throw new Response('Tag index is unavailable.',{status:404});
 if(typeof cursor!=='string'||cursor&&!idPattern.test(cursor))throw new Response('Invalid backfill cursor.',{status:400});
 const current=await actor(staff);allow(canManage(current));
 const page=await listDocuments<TagRecord>('lead_tag_sets',[query('orderAsc','$id'),query('limit',undefined,[26]),...(cursor?[query('cursorAfter',undefined,[cursor])]:[])]);
 if(page.documents.length>26||page.documents.some(row=>!idPattern.test(row.$id)||row.leadId!==row.$id))throw new Response('Tag source needs administrator review.',{status:409});
 const rows=page.documents.slice(0,25);
 for(const row of rows)await reconcileLeadTagIndex(staff,row.$id);
 const fresh=await actor(staff);allow(canManage(fresh));
 return {processed:rows.length,nextCursor:page.documents.length>25?rows.at(-1)!.$id:null};
}

// Scan completion is not an index-readiness claim; verification and activation are separate.
export async function advanceTagIndexBackfill(staff:Staff){
 enabled();if(process.env.CRM_LEAD_TAG_INDEX_WRITE_ENABLED!=='true')throw new Response('Tag index is unavailable.',{status:404});
 return serialized('tag-index:backfill',async()=>{
  const current=await actor(staff);allow(canManage(current));
  type Progress={status:'running'|'scan_complete';cursor:string;processed:number};
  let state:Progress|undefined;
  try{state=await getDocument<Progress>('lead_tag_index_progress','backfill');}
  catch(error){if(!(error instanceof AppwriteError&&error.status===404))throw error;}
  if(state&&(!['running','scan_complete'].includes(state.status)||typeof state.cursor!=='string'||state.cursor&&!idPattern.test(state.cursor)||!Number.isSafeInteger(state.processed)||state.processed<0))throw new Response('Tag backfill progress needs review.',{status:409});
  if(state?.status==='scan_complete')return state;
  const page=await backfillLeadTagIndexPage(staff,state?.cursor||'');
  const next:Progress={status:page.nextCursor?'running':'scan_complete',cursor:page.nextCursor||'',processed:(state?.processed||0)+page.processed};
  try{if(state)await updateDocument('lead_tag_index_progress','backfill',next);else await createDocument('lead_tag_index_progress',next,'backfill');}
  catch{throw new UnconfirmedMutation('Tag backfill progress needs administrator reconciliation.');}
  return next;
 });
}

export async function tagIndexBackfillStatus(staff:Staff){
 enabled();if(process.env.CRM_LEAD_TAG_INDEX_WRITE_ENABLED!=='true')throw new Response('Tag index is unavailable.',{status:404});
 const current=await actor(staff);allow(canManage(current));
 try{
  const progress=await getDocument<{status:string;cursor:string;processed:number}>('lead_tag_index_progress','backfill');
  if(!['running','scan_complete'].includes(progress.status)||typeof progress.cursor!=='string'||progress.cursor&&!idPattern.test(progress.cursor)||!Number.isSafeInteger(progress.processed)||progress.processed<0)throw new Response('Tag backfill progress needs review.',{status:409});
  return {status:progress.status,processed:progress.processed};
 }catch(error){if(error instanceof AppwriteError&&error.status===404)return {status:'not_started',processed:0};throw error;}
}

// Inspect under the same locks as tag writes; mismatch never changes stored data.
export async function verifyLeadTagIndex(staff:Staff,id:string){
 enabled();if(process.env.CRM_LEAD_TAG_INDEX_WRITE_ENABLED!=='true')throw new Response('Tag index is unavailable.',{status:404});
 if(!idPattern.test(id))throw new Response('Invalid enquiry.',{status:400});
 return serialized(`lead:${id}`,()=>serialized(staffAccessLock,async()=>{
  const current=await actor(staff);allow(canManage(current));await leadFor(current,id);const record=await stored(id);
  const found=await listDocuments<{leadId:string;tag:string;active:boolean}>('lead_tag_memberships',[query('equal','leadId',[id]),query('equal','active',[true]),query('limit',undefined,[100])]);
  if(found.total>100||found.documents.length!==found.total)throw new Response('Tag index needs administrator review.',{status:409});
  const expected=new Set(record.tags.map(tag=>tagMembershipId(id,tag)));
  const actual=new Set<string>();
  for(const row of found.documents){let key:string;try{key=tagMembershipIdFromKey(id,row.tag);}catch{throw new Response('Tag index needs administrator review.',{status:409});}if(row.leadId!==id||row.active!==true||row.$id!==key||actual.has(key))throw new Response('Tag index needs administrator review.',{status:409});actual.add(key);}
  return {version:record.version,missing:[...expected].filter(key=>!actual.has(key)).length,stale:[...actual].filter(key=>!expected.has(key)).length};
 }));
}

export async function verifyLeadTagIndexPage(staff:Staff,cursor=''){
 enabled();if(process.env.CRM_LEAD_TAG_INDEX_WRITE_ENABLED!=='true')throw new Response('Tag index is unavailable.',{status:404});
 if(typeof cursor!=='string'||cursor&&!idPattern.test(cursor))throw new Response('Invalid verification cursor.',{status:400});
 const current=await actor(staff);allow(canManage(current));
 const page=await listDocuments<TagRecord>('lead_tag_sets',[query('orderAsc','$id'),query('limit',undefined,[26]),...(cursor?[query('cursorAfter',undefined,[cursor])]:[])]);
 if(page.documents.length>26||page.documents.some(row=>!idPattern.test(row.$id)||row.leadId!==row.$id))throw new Response('Tag source needs administrator review.',{status:409});
 const rows=page.documents.slice(0,25);let missing=0,stale=0;
 for(const row of rows){const result=await verifyLeadTagIndex(staff,row.$id);missing+=result.missing;stale+=result.stale;}
 const fresh=await actor(staff);allow(canManage(fresh));
 return {processed:rows.length,missing,stale,nextCursor:page.documents.length>25?rows.at(-1)!.$id:null};
}

// A source scan cannot discover active memberships whose source record no longer exists.
export async function verifyTagMembershipPage(staff:Staff,cursor='',includeFindings=false){
 enabled();if(process.env.CRM_LEAD_TAG_INDEX_WRITE_ENABLED!=='true')throw new Response('Tag index is unavailable.',{status:404});
 if(typeof cursor!=='string'||cursor&&!idPattern.test(cursor))throw new Response('Invalid verification cursor.',{status:400});
 const current=await actor(staff);allow(canManage(current));
 type Membership={leadId:string;tag:string;active:boolean};
 const page=await listDocuments<Membership>('lead_tag_memberships',[query('equal','active',[true]),query('orderAsc','$id'),query('limit',undefined,[26]),...(cursor?[query('cursorAfter',undefined,[cursor])]:[])]);
 if(page.documents.length>26)throw new Response('Tag index needs administrator review.',{status:409});
 let orphaned=0;const findings:string[]=[];const rows=page.documents.slice(0,25);
 for(const row of rows){
  if(!idPattern.test(row.leadId)||!idPattern.test(row.$id))throw new Response('Tag index needs administrator review.',{status:409});
  await serialized(`lead:${row.leadId}`,()=>serialized(staffAccessLock,async()=>{
   const fresh=await actor(staff);allow(canManage(fresh));let latest:Membership;
   try{latest=await getDocument<Membership>('lead_tag_memberships',row.$id);}catch(error){if(error instanceof AppwriteError&&error.status===404)return;throw error;}
   if(latest.active===false)return;
   try{if(latest.active!==true||latest.leadId!==row.leadId||tagMembershipIdFromKey(latest.leadId,latest.tag)!==row.$id)throw Error();}catch{throw new Response('Tag index needs administrator review.',{status:409});}
   try{await leadFor(fresh,latest.leadId);}catch(error){if(error instanceof Response&&error.status===404){orphaned++;findings.push(row.$id);return;}throw error;}
   const source=await stored(latest.leadId);if(!source.tags.some(tag=>tagMembershipId(latest.leadId,tag)===row.$id)){orphaned++;findings.push(row.$id);}
  }));
 }
 const fresh=await actor(staff);allow(canManage(fresh));
 return {processed:rows.length,orphaned,nextCursor:page.documents.length>25?rows.at(-1)!.$id:null,...(includeFindings?{findings}: {})};
}

// Verification evidence is resumable but never enables reads by itself.
export async function advanceTagIndexVerification(staff:Staff){
 enabled();if(process.env.CRM_LEAD_TAG_INDEX_WRITE_ENABLED!=='true')throw new Response('Tag index is unavailable.',{status:404});
 return serialized('tag-index:verify',async()=>{
  const current=await actor(staff);allow(canManage(current));
  if((await tagIndexBackfillStatus(staff)).status!=='scan_complete')throw new Response('Finish the backfill before verification.',{status:409});
  type State={phase:'source'|'membership'|'complete';cursor:string;processed:number;missing:number;stale:number;orphaned:number};
  let state:State|undefined;try{state=await getDocument<State>('lead_tag_index_verification','verification');}catch(error){if(!(error instanceof AppwriteError&&error.status===404))throw error;}
  if(state&&(!['source','membership','complete'].includes(state.phase)||typeof state.cursor!=='string'||state.cursor&&!idPattern.test(state.cursor)||[state.processed,state.missing,state.stale,state.orphaned].some(n=>!Number.isSafeInteger(n)||n<0)))throw new Response('Verification progress needs review.',{status:409});
  if(state?.phase==='complete')return state;
  const base:State=state||{phase:'source',cursor:'',processed:0,missing:0,stale:0,orphaned:0};
  let next:State;
  if(base.phase==='source'){const page=await verifyLeadTagIndexPage(staff,base.cursor);next={...base,phase:page.nextCursor?'source':'membership',cursor:page.nextCursor||'',processed:base.processed+page.processed,missing:base.missing+page.missing,stale:base.stale+page.stale};}
  else {const page=await verifyTagMembershipPage(staff,base.cursor);next={...base,phase:page.nextCursor?'membership':'complete',cursor:page.nextCursor||'',processed:base.processed+page.processed,orphaned:base.orphaned+page.orphaned};}
  try{if(state)await updateDocument('lead_tag_index_verification','verification',next);else await createDocument('lead_tag_index_verification',next,'verification');}catch{throw new UnconfirmedMutation('Tag verification progress needs administrator reconciliation.');}
  return next;
 });
}

export async function tagIndexVerificationStatus(staff:Staff){
 enabled();if(process.env.CRM_LEAD_TAG_INDEX_WRITE_ENABLED!=='true')throw new Response('Tag index is unavailable.',{status:404});
 const current=await actor(staff);allow(canManage(current));
 try{const value=await getDocument<{phase:string;cursor:string;processed:number;missing:number;stale:number;orphaned:number}>('lead_tag_index_verification','verification');
  if(!['source','membership','complete'].includes(value.phase)||typeof value.cursor!=='string'||value.cursor&&!idPattern.test(value.cursor)||[value.processed,value.missing,value.stale,value.orphaned].some(n=>!Number.isSafeInteger(n)||n<0))throw new Response('Verification progress needs review.',{status:409});
  return {phase:value.phase,processed:value.processed,missing:value.missing,stale:value.stale,orphaned:value.orphaned};
 }catch(error){if(error instanceof AppwriteError&&error.status===404)return {phase:'not_started',processed:0,missing:0,stale:0,orphaned:0};throw error;}
}

export async function restartTagIndexVerification(staff:Staff){
 enabled();if(process.env.CRM_LEAD_TAG_INDEX_WRITE_ENABLED!=='true')throw new Response('Tag index is unavailable.',{status:404});
 return serialized('tag-index:verify',()=>serialized(staffAccessLock,async()=>{
  const current=await actor(staff);allow(canManage(current));const state=await tagIndexVerificationStatus(staff);
  if(state.phase!=='complete')throw new Response('Finish verification before restarting.',{status:409});
  try{await audit(current,'tag-index','settings','Tag verification restart requested',{processed:state.processed,missing:state.missing,stale:state.stale,orphaned:state.orphaned});await updateDocument('lead_tag_index_verification','verification',{phase:'source',cursor:'',processed:0,missing:0,stale:0,orphaned:0,ready:false});}
  catch{throw new UnconfirmedMutation('Tag verification restart needs administrator reconciliation.');}
  return {phase:'source'};
 }));
}

// Report references only to authorized management; a finding is a point-in-time observation.
export async function findTagSourceIssues(staff:Staff,cursor=''){
 enabled();if(process.env.CRM_LEAD_TAG_INDEX_WRITE_ENABLED!=='true')throw new Response('Tag index is unavailable.',{status:404});
 if(typeof cursor!=='string'||cursor&&!idPattern.test(cursor))throw new Response('Invalid verification cursor.',{status:400});
 const current=await actor(staff);allow(canManage(current));
 const page=await listDocuments<TagRecord>('lead_tag_sets',[query('orderAsc','$id'),query('limit',undefined,[26]),...(cursor?[query('cursorAfter',undefined,[cursor])]:[])]);
 if(page.documents.length>26||page.documents.some(row=>!idPattern.test(row.$id)||row.leadId!==row.$id))throw new Response('Tag source needs administrator review.',{status:409});
 const rows=page.documents.slice(0,25),findings:{id:string;missing:number;stale:number}[]=[];
 for(const row of rows){const result=await verifyLeadTagIndex(staff,row.$id);if(result.missing||result.stale)findings.push({id:row.$id,missing:result.missing,stale:result.stale});}
 const fresh=await actor(staff);allow(canManage(fresh));return {findings,nextCursor:page.documents.length>25?rows.at(-1)!.$id:null};
}

export async function retireOrphanTagMembership(staff:Staff,id:string){
 enabled();if(process.env.CRM_LEAD_TAG_INDEX_WRITE_ENABLED!=='true')throw new Response('Tag index is unavailable.',{status:404});
 if(!idPattern.test(id))throw new Response('Invalid membership reference.',{status:400});
 type Membership={leadId:string;tag:string;active:boolean};const requester=await actor(staff);allow(canManage(requester));const initial=await getDocument<Membership>('lead_tag_memberships',id);
 if(!idPattern.test(initial.leadId))throw new Response('Tag index needs administrator review.',{status:409});
 return serialized(`lead:${initial.leadId}`,()=>serialized(staffAccessLock,async()=>{
  const current=await actor(staff);allow(canManage(current));const latest=await getDocument<Membership>('lead_tag_memberships',id);
  try{if(latest.leadId!==initial.leadId||latest.active!==true||tagMembershipIdFromKey(latest.leadId,latest.tag)!==id)throw Error();}catch{throw new Response('Tag membership changed. Review it again.',{status:409});}
  let exists=true;try{await leadFor(current,latest.leadId);}catch(error){if(error instanceof Response&&error.status===404)exists=false;else throw error;}
  if(exists&&(await stored(latest.leadId)).tags.some(tag=>tagMembershipId(latest.leadId,tag)===id))throw new Response('This membership is still needed.',{status:409});
  try{await audit(current,latest.leadId,'lead','Orphan tag membership retirement requested',{membershipId:id});await updateDocument('lead_tag_memberships',id,{active:false});await bumpTagIndexEpoch();}catch{throw new UnconfirmedMutation('Tag membership retirement needs administrator reconciliation.');}
  return {retired:true};
 }));
}

// Read paths must also hold staffAccessLock and require this flag; rollout must update every writer.
export async function activateTagIndex(staff:Staff,confirmed:boolean){
 enabled();if(process.env.CRM_LEAD_TAG_INDEX_WRITE_ENABLED!=='true')throw new Response('Tag index is unavailable.',{status:404});
 if(confirmed!==true)throw new Response('Confirm deployment prerequisites.',{status:400});
 return serialized('tag-index:verify',()=>serialized(staffAccessLock,async()=>{
  const current=await actor(staff);allow(canManage(current));
  const backfill=await tagIndexBackfillStatus(staff),verification=await tagIndexVerificationStatus(staff);
  if(backfill.status!=='scan_complete'||verification.phase!=='complete'||verification.missing||verification.stale||verification.orphaned)throw new Response('Complete a clean backfill and verification first.',{status:409});
  try{await bumpTagIndexEpoch();await audit(current,'tag-index','settings','Tag index activation requested',{processed:verification.processed});await updateDocument('lead_tag_index_verification','verification',{ready:true});}
  catch{throw new UnconfirmedMutation('Tag index activation needs administrator reconciliation.');}
  return {ready:true};
 }));
}

// Preserve both original tag sets; only explicitly copy missing tags to the retained enquiry.
function duplicateTagsEnabled(){enabled();if(process.env.CRM_DUPLICATE_TAG_REVIEW_ENABLED!=='true')throw new Response('Duplicate tag review is unavailable.',{status:404});}
async function duplicateTagContext(staff:Staff,sourceId:string,retainedId:string){
 const current=await actor(staff);allow(canManage(current));const [source,retained]=await Promise.all([leadFor(current,sourceId),leadFor(current,retainedId)]);requireDuplicatePair(source,retained);
 const [sourceTags,retainedTags]=await Promise.all([stored(sourceId),stored(retainedId)]);
 return {current,source,retained,sourceTags,retainedTags};
}
function validateDuplicateTagIds(sourceId:string,retainedId:string){if(!idPattern.test(sourceId)||!idPattern.test(retainedId)||sourceId===retainedId)throw new Response('Choose two different enquiries.',{status:400});}
export async function previewDuplicateTags(staff:Staff,sourceId:string,retainedId:string){
 duplicateTagsEnabled();validateDuplicateTagIds(sourceId,retainedId);const [first,second]=[sourceId,retainedId].sort();
 return serialized(`lead:${first}`,()=>serialized(`lead:${second}`,()=>serialized(staffAccessLock,async()=>{
  const {source,retained,sourceTags,retainedTags}=await duplicateTagContext(staff,sourceId,retainedId);
  const existing=new Set(retainedTags.tags.map(tag=>tag.toLowerCase()));const missing=sourceTags.tags.filter(tag=>!existing.has(tag.toLowerCase()));
  const blocker=retainedTags.tags.length>=50?'The retained enquiry already has 50 tags. Review tags separately.':null;
  return {sourceLeadVersion:source.version,retainedLeadVersion:retained.version,source:sourceTags,retained:retainedTags,missing,blocker};
 })));
}
export async function copyDuplicateTags(staff:Staff,sourceId:string,input:{retainedId:string;sourceLeadVersion:number;retainedLeadVersion:number;sourceTagVersion:number;retainedTagVersion:number;selected:string[];reason:string}){
 duplicateTagsEnabled();if(!input||typeof input.retainedId!=='string')throw new Response('Invalid duplicate tag review.',{status:400});validateDuplicateTagIds(sourceId,input.retainedId);
 if(![input.sourceLeadVersion,input.retainedLeadVersion].every(value=>Number.isSafeInteger(value)&&value>0)||![input.sourceTagVersion,input.retainedTagVersion].every(value=>Number.isSafeInteger(value)&&value>=0)||!Array.isArray(input.selected)||!input.selected.length||input.selected.length>50||input.selected.some(value=>typeof value!=='string'||!value||value.length>40)||new Set(input.selected.map(value=>value.toLowerCase())).size!==input.selected.length||typeof input.reason!=='string'||!input.reason.trim()||input.reason.length>1000)throw new Response('Select tags and enter a reason.',{status:400});
 const [first,second]=[sourceId,input.retainedId].sort();return serialized(`lead:${first}`,()=>serialized(`lead:${second}`,()=>serialized(staffAccessLock,async()=>{
  const {current,source,retained,sourceTags,retainedTags}=await duplicateTagContext(staff,sourceId,input.retainedId);
  if(source.version!==input.sourceLeadVersion||retained.version!==input.retainedLeadVersion||sourceTags.version!==input.sourceTagVersion||retainedTags.version!==input.retainedTagVersion||retainedTags.version>=Number.MAX_SAFE_INTEGER)throw new Response('Enquiries or tags changed. Reload the review.',{status:409});
  const existing=new Set(retainedTags.tags.map(tag=>tag.toLowerCase())),missing=sourceTags.tags.filter(tag=>!existing.has(tag.toLowerCase()));
  const selected=new Set(input.selected);if(input.selected.some(tag=>!missing.includes(tag)))throw new Response('Selected tags changed. Reload the review.',{status:409});
  const copied=missing.filter(tag=>selected.has(tag));
  const tags=[...retainedTags.tags,...copied],record={leadId:input.retainedId,tags:JSON.stringify(tags),version:retainedTags.version+1};if(tags.length>50||record.tags.length>3000)throw new Response('Combined tags exceed the retained enquiry limit.',{status:400});
  const details={retainedId:input.retainedId,sourceTagVersion:sourceTags.version,retainedTagVersion:retainedTags.version,copied,reason:input.reason.trim()};let event;
  try{event=await audit(current,sourceId,'lead','Duplicate tag copy requested',{...details,state:'pending'});if(retainedTags.version)await updateDocument('lead_tag_sets',input.retainedId,record);else await createDocument('lead_tag_sets',record,input.retainedId);}
  catch(error){if(definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Duplicate tag copy could not be confirmed. Ask an administrator before retrying.');}
  if(process.env.CRM_LEAD_TAG_INDEX_WRITE_ENABLED==='true')await updateTagMemberships(input.retainedId,retainedTags.tags,tags);
  try{await updateDocument('activities',event.$id,{event:'Duplicate tags copied to retained enquiry',details:JSON.stringify({...details,state:'completed'})});}catch{throw new UnconfirmedMutation('Duplicate tag copy audit could not be confirmed. Ask an administrator before retrying.');}
  return {version:record.version,copied:copied.length};
 })));
}
