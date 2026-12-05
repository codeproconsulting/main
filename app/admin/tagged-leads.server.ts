import {AppwriteError,getDocument,listDocuments,query} from '~/lib/appwrite.server';
import {canAccessLead,canUseCRM,type Lead,type Staff} from './domain';
import {allow,leadsFor,serialized,staffAccessLock} from './crm.server';
import {tagMembershipIdFromKey} from './lead-tag-membership';
import {readTagIndexEpoch,requireReadyTagIndex} from './lead-tag-index.server';

type Filters={search:string;stage:string;page:number;priority:string;owner:string;service:string;destination:string;source:string;receivedFrom:string;receivedThrough:string;team:string;tag:string};
export async function taggedLeadsFor(staff:Staff,filters:Filters){
 const {tag,page}=filters;
 if(typeof tag!=='string'||!tag.trim()||tag.length>40||/[\u0000-\u001f\u007f]/.test(tag)||!Number.isSafeInteger(page)||page<1||page>10000)throw new Response('Invalid tag filter.',{status:400});
 const normalized=tag.trim().replace(/\s+/g,' ').toLowerCase();
 const matches:Awaited<ReturnType<typeof leadsFor>>['documents']=[];let cursor='',epoch:number|undefined,scope='';const seen=new Set<string>();
 const locked=async<T>(run:(actor:Staff)=>Promise<T>)=>serialized(staffAccessLock,async()=>{
  const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.$id===staff.$id&&actor.active&&!actor.revocationPending&&canUseCRM(actor));
  const currentScope=JSON.stringify([actor.role,actor.teamId||'',actor.managerScope||'']);if(scope&&scope!==currentScope)throw new Response('Your access changed. Reload.',{status:409});scope=currentScope;
  await requireReadyTagIndex();const currentEpoch=await readTagIndexEpoch();if(epoch!==undefined&&epoch!==currentEpoch)throw new Response('Tags changed while loading. Retry.',{status:409});epoch=currentEpoch;
  return run(actor);
 });
 for(;;){
  const batch=await locked(async actor=>{
   const result=await listDocuments<{leadId:string;tag:string;active:boolean}>('lead_tag_memberships',[query('equal','tag',[normalized]),query('equal','active',[true]),query('orderAsc','$id'),query('limit',undefined,[100]),...(cursor?[query('cursorAfter',undefined,[cursor])]:[])]);
   if(result.documents.length>100)throw new Response('Tag index needs review.',{status:503});
   if(!result.documents.length){if(!seen.size)await leadsFor(actor,filters.search,filters.stage,1,filters.priority,filters.owner,filters.service,filters.destination,filters.source,filters.receivedFrom,filters.receivedThrough,filters.team,['tag-validation-probe']);return {rows:[],next:'',done:true};}
   const ids:string[]=[];for(const row of result.documents){try{if(row.active!==true||row.tag!==normalized||tagMembershipIdFromKey(row.leadId,row.tag)!==row.$id)throw Error();}catch{throw new Response('Tag index needs review.',{status:503});}ids.push(row.leadId);}
   if(new Set(ids).size!==ids.length||ids.some(id=>seen.has(id)))throw new Response('Tag index needs review.',{status:503});
   const scoped=await leadsFor(actor,filters.search,filters.stage,1,filters.priority,filters.owner,filters.service,filters.destination,filters.source,filters.receivedFrom,filters.receivedThrough,filters.team,ids);
   if(scoped.total!==scoped.documents.length)throw new Response('Tag results need review.',{status:503});
   ids.forEach(id=>seen.add(id));const next=result.documents.at(-1)!.$id;if(next===cursor)throw new Response('Tag index needs review.',{status:503});
   return {rows:scoped.documents,next,done:result.documents.length<100};
  });
  matches.push(...batch.rows);cursor=batch.next;if(batch.done)break;
 }
 matches.sort((a,b)=>b.$createdAt.localeCompare(a.$createdAt)||a.$id.localeCompare(b.$id));
 const selected=matches.slice((page-1)*25,page*25);
 return locked(async actor=>{
  for(const row of selected){let latest:Lead;try{latest=await getDocument<Lead>('leads',row.$id);}catch(error){if(error instanceof AppwriteError&&error.status===404)throw new Response('Enquiries changed while loading. Retry.',{status:409});throw error;}if(!canAccessLead(actor,latest)||latest.version!==row.version)throw new Response('Enquiries changed while loading. Retry.',{status:409});}
  return {documents:selected,total:matches.length};
 });
}
