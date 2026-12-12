// Read-only aggregate inspection. The result is a live scan, not a transaction or an enablement decision.
import {pathToFileURL} from 'node:url';
import {api,loadEnvironment,q} from './appwrite-client.mjs';
const idPattern=/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/;
export function canonicalTaskDue(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value))return false;
 const time=Date.parse(value);return Number.isFinite(time)&&new Date(time).toISOString()===value;
}
export async function inspectTaskDueFormats(list,limit=10000){
 if(!Number.isSafeInteger(limit)||limit<1||limit>100000)throw new Error('Invalid scan limit.');
 let cursor='',scanned=0,canonical=0,other=0;const seen=new Set();
 while(scanned<limit){
  const take=Math.min(100,limit-scanned),page=await list({cursor,limit:take});
  if(!Array.isArray(page)||page.length>take)throw new Error('Invalid scan response.');
  for(const row of page){if(!row||typeof row.$id!=='string'||!idPattern.test(row.$id)||seen.has(row.$id))throw new Error('Task scan changed or is invalid.');seen.add(row.$id);canonicalTaskDue(row.dueAt)?canonical++:other++;scanned++;}
  if(!page.length)return {scanned,canonical,other,truncated:false};
  cursor=page.at(-1).$id;
 }
 const next=await list({cursor,limit:1});if(!Array.isArray(next)||next.length>1)throw new Error('Invalid scan response.');
 return {scanned,canonical,other,truncated:next.length>0};
}
export function classificationQueries(owner,window){
 return [q('equal','status',['Open']),...(owner?[q('equal','owner',[owner])]:[]),...(window?[q('greaterThan','dueAt',[window.start]),q('lessThanEqual','dueAt',[window.end])]:[]),q('or',undefined,[{method:'equal',attribute:'taskType',values:['General','']},{method:'isNull',attribute:'taskType'}]),q('or',undefined,[{method:'equal',attribute:'taskPriority',values:['Normal','']},{method:'isNull',attribute:'taskPriority'}]),q('orderAsc','dueAt'),q('orderAsc','$id'),q('limit',undefined,[1])];
}
export function unassignedOwnerQuery(){return q('or',undefined,[{method:'equal',attribute:'owner',values:['']},{method:'isNull',attribute:'owner'}]);}
export function ownerDirectoryQueries(){return [q('select',undefined,['$id','name','active']),q('orderAsc','$id'),q('limit',undefined,[1])];}
async function main(){
 loadEnvironment();const limitText=process.argv.find(value=>value.startsWith('--limit='))?.slice(8)||'10000';if(!/^[1-9]\d{0,5}$/.test(limitText))throw new Error('Invalid scan limit.');const limit=Number(limitText);
 const base=`/databases/${encodeURIComponent(process.env.APPWRITE_DATABASE_ID)}/collections/tasks/documents`;
 const list=async({cursor,limit})=>{const params=new URLSearchParams();for(const item of [q('equal','status',['Open']),q('orderAsc','$id'),q('select',undefined,['$id','dueAt']),q('limit',undefined,[limit]),...(cursor?[q('cursorAfter',undefined,[cursor])]:[])])params.append('queries[]',item);const response=await api(`${base}?${params}`);return response.documents;};
 const result=await inspectTaskDueFormats(list,limit);
 // Exercise the exact range and sort shape without exposing returned records.
 const now=new Date().toISOString(),end=new Date(Date.now()+86400000).toISOString();for(const owner of [null,'preflight-no-staff']){const params=new URLSearchParams();for(const item of [q('equal','status',['Open']),...(owner?[q('equal','owner',[owner])]:[]),q('greaterThan','dueAt',[now]),q('lessThanEqual','dueAt',[end]),q('orderAsc','dueAt'),q('orderAsc','$id'),q('limit',undefined,[1])])params.append('queries[]',item);await api(`${base}?${params}`);}
 let classificationQueryAccepted=false;
 if(process.argv.includes('--classification')){for(const owner of [null,'preflight-no-staff'])for(const window of [null,{start:now,end}]){const params=new URLSearchParams();for(const item of classificationQueries(owner,window))params.append('queries[]',item);await api(`${base}?${params}`);}classificationQueryAccepted=true;}
 let ownerQueryAccepted=false;
 if(process.argv.includes('--owner-filter')){for(const window of [null,{start:now,end}]){const params=new URLSearchParams();for(const item of [q('equal','status',['Open']),unassignedOwnerQuery(),...(window?[q('greaterThan','dueAt',[window.start]),q('lessThanEqual','dueAt',[window.end])]:[]),q('orderAsc','dueAt'),q('orderAsc','$id'),q('limit',undefined,[1])])params.append('queries[]',item);await api(`${base}?${params}`);}if(classificationQueryAccepted){const params=new URLSearchParams();for(const item of [...classificationQueries(null,{start:now,end}),unassignedOwnerQuery()])params.append('queries[]',item);await api(`${base}?${params}`);}ownerQueryAccepted=true;}
 let staffDirectoryQueryAccepted=false;
 if(process.argv.includes('--owner-directory')){const params=new URLSearchParams();for(const item of ownerDirectoryQueries())params.append('queries[]',item);await api(`/databases/${encodeURIComponent(process.env.APPWRITE_DATABASE_ID)}/collections/staff/documents?${params}`);staffDirectoryQueryAccepted=true;}
 console.log(JSON.stringify({...result,queryAccepted:true,classificationQueryAccepted,ownerQueryAccepted,staffDirectoryQueryAccepted,liveScan:true}));
 if(result.other||result.truncated)process.exitCode=2;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(()=>{console.error('Follow-up date preflight failed. Check private configuration and query access; no records were changed.');process.exitCode=1;});
