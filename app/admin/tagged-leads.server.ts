import {getDocument,listDocuments,query} from '~/lib/appwrite.server';
import {canUseCRM,type Staff} from './domain';
import {allow,leadsFor,serialized,staffAccessLock} from './crm.server';
import {tagMembershipIdFromKey} from './lead-tag-membership';
import {requireReadyTagIndex} from './lead-tag-index.server';

type Filters={search:string;stage:string;page:number;priority:string;owner:string;service:string;destination:string;source:string;receivedFrom:string;receivedThrough:string;team:string;tag:string};
export async function taggedLeadsFor(staff:Staff,filters:Filters){
 const {tag,page}=filters;
 if(typeof tag!=='string'||!tag.trim()||tag.length>40||/[\u0000-\u001f\u007f]/.test(tag)||!Number.isSafeInteger(page)||page<1||page>10000)throw new Response('Invalid tag filter.',{status:400});
 const normalized=tag.trim().replace(/\s+/g,' ').toLowerCase();
 return serialized(staffAccessLock,async()=>{
  const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.$id===staff.$id&&actor.active&&!actor.revocationPending&&canUseCRM(actor));
  await requireReadyTagIndex();
  const matches:Awaited<ReturnType<typeof leadsFor>>['documents']=[];let cursor='';const seen=new Set<string>();
  for(;;){
   const result=await listDocuments<{leadId:string;tag:string;active:boolean}>('lead_tag_memberships',[query('equal','tag',[normalized]),query('equal','active',[true]),query('orderAsc','$id'),query('limit',undefined,[100]),...(cursor?[query('cursorAfter',undefined,[cursor])]:[])]);
   if(result.documents.length>100)throw new Response('Tag index needs review.',{status:503});
   if(!result.documents.length)break;
   const ids:string[]=[];
   for(const row of result.documents){try{if(row.active!==true||row.tag!==normalized||tagMembershipIdFromKey(row.leadId,row.tag)!==row.$id)throw Error();}catch{throw new Response('Tag index needs review.',{status:503});}ids.push(row.leadId);}
   if(new Set(ids).size!==ids.length||ids.some(id=>seen.has(id)))throw new Response('Tag index needs review.',{status:503});
   ids.forEach(id=>seen.add(id));
   const scoped=await leadsFor(actor,filters.search,filters.stage,1,filters.priority,filters.owner,filters.service,filters.destination,filters.source,filters.receivedFrom,filters.receivedThrough,filters.team,ids);
   if(scoped.total!==scoped.documents.length)throw new Response('Tag results need review.',{status:503});
   matches.push(...scoped.documents);
   const next=result.documents.at(-1)!.$id;if(next===cursor)throw new Response('Tag index needs review.',{status:503});cursor=next;
   if(result.documents.length<100)break;
  }
  // Validate the same filter and role rules even when the tag has no memberships.
  if(!seen.size)await leadsFor(actor,filters.search,filters.stage,1,filters.priority,filters.owner,filters.service,filters.destination,filters.source,filters.receivedFrom,filters.receivedThrough,filters.team,['tag-validation-probe']);
  matches.sort((a,b)=>b.$createdAt.localeCompare(a.$createdAt)||a.$id.localeCompare(b.$id));
  return {documents:matches.slice((page-1)*25,page*25),total:matches.length};
 });
}
