import {getDocument,listDocuments,query} from '~/lib/appwrite.server';
import {allow} from './crm.server';
import {canManage,type Activity,type Lead,type Staff} from './domain';

const idPattern=/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/;
const limit=100;
type Linked={$id:string;leadId:string;owner:string;version:number;status?:string;delegatedFrom?:string;delegatedTeam?:string;delegatedBy?:string;delegatedAt?:string;startsAt?:string;endsAt?:string};
const hasDelegation=(row:Linked)=>Boolean(row.delegatedFrom||row.delegatedTeam||row.delegatedBy||row.delegatedAt);

// This is evidence for an operator, not proof that the old writer has drained.
export async function inspectHandoff(staff:Staff,leadId:string,auditId:string){
 if(process.env.CRM_HANDOFF_INSPECTION_ENABLED!=='true')throw new Response('Handoff inspection is unavailable.',{status:404});
 if(!idPattern.test(leadId)||!idPattern.test(auditId))throw new Response('Invalid enquiry or audit ID.',{status:400});
 const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.active&&!actor.revocationPending&&canManage(actor));
 const [lead,event]=await Promise.all([getDocument<Lead>('leads',leadId),getDocument<Activity>('activities',auditId)]);
 if(event.entityType!=='lead'||event.entityId!==leadId||event.event!=='Lead update requested')throw new Response('No pending handoff found for this enquiry.',{status:404});
 let details:any;try{details=JSON.parse(event.details);}catch{throw new Response('Handoff audit is invalid.',{status:409});}
 const before=details?.before?.owner,after=details?.after?.owner;
 if(details?.state!=='pending'||typeof before!=='string'||typeof after!=='string'||before===after||!Number.isSafeInteger(details?.after?.version)||details.after.version<1||typeof lead.owner!=='string'||!Number.isSafeInteger(lead.version))throw new Response('The audit does not describe a valid pending handoff.',{status:409});
 const groups=await Promise.all(['tasks','cases','appointments'].map(collection=>listDocuments<Linked>(collection,[query('equal','leadId',[leadId]),query('orderAsc','$id'),query('limit',undefined,[limit+1])])));
 const counts=groups.map((page,index)=>{if(page.documents.length>limit+1)throw new Response('Handoff inspection could not be bounded.',{status:503});const rows=page.documents.slice(0,limit);if(rows.some(row=>row.leadId!==leadId||!idPattern.test(row.$id)||typeof row.owner!=='string'||!Number.isSafeInteger(row.version)||row.version<1))throw new Response('Linked records need manual review.',{status:409});const relevant=index===0?rows.filter(row=>row.status==='Open'||row.status==='Pending recurrence'):rows;const delegated=index===0?relevant.filter(hasDelegation):[];const ordinary=index===0?relevant.filter(row=>!hasDelegation(row)):relevant;const items=relevant.map(row=>({id:row.$id,owner:row.owner,version:row.version,status:typeof row.status==='string'?row.status:'',...(index===2?{startsAt:typeof row.startsAt==='string'&&row.startsAt.length<=40?row.startsAt:'',endsAt:typeof row.endsAt==='string'&&row.endsAt.length<=40?row.endsAt:''}:{}),classification:index===0&&hasDelegation(row)?'delegated':row.owner===before?'prior':row.owner===after?'requested':'other'}));return {scanned:rows.length,partial:page.documents.length>limit,matchingPrior:ordinary.filter(row=>row.owner===before).length,matchingRequested:ordinary.filter(row=>row.owner===after).length,other:ordinary.filter(row=>row.owner!==before&&row.owner!==after).length,delegated:delegated.length,items};});
 const [current,latestLead,latestEvent]=await Promise.all([getDocument<Staff>('staff',staff.$id),getDocument<Lead>('leads',leadId),getDocument<Activity>('activities',auditId)]);allow(current.active&&!current.revocationPending&&canManage(current));
 if(latestLead.version!==lead.version||latestLead.owner!==lead.owner||latestEvent.event!==event.event||latestEvent.details!==event.details)throw new Response('Handoff changed during inspection. Reload.',{status:409});
 return {leadId,auditId,leadVersion:lead.version,leadOwner:lead.owner,priorOwner:before,requestedOwner:after,requestedVersion:details.after.version,tasks:counts[0],applications:counts[1],appointments:counts[2],partial:counts.some(item=>item.partial)};
}

// Pages scan the enquiry's activity history rather than assuming every requested update was a handoff.
export async function pendingHandoffs(staff:Staff,leadId:string,after:string){
 if(process.env.CRM_HANDOFF_INSPECTION_ENABLED!=='true')throw new Response('Handoff inspection is unavailable.',{status:404});
 if(!idPattern.test(leadId)||(after&&!idPattern.test(after)))throw new Response('Invalid enquiry or cursor.',{status:400});
 const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.active&&!actor.revocationPending&&canManage(actor));
 const lead=await getDocument<Lead>('leads',leadId);
 const page=await listDocuments<Activity>('activities',[query('equal','entityId',[leadId]),query('orderAsc','$id'),query('limit',undefined,[101]),...(after?[query('cursorAfter',undefined,[after])]:[])]);
 if(page.documents.length>101)throw new Response('Activity history could not be bounded.',{status:503});
 const rows=page.documents.slice(0,100),seen=new Set<string>(),pending:{id:string;createdAt:string;priorOwner:string;requestedOwner:string}[]=[],unreadable:string[]=[];
 for(const row of rows){if(!idPattern.test(row.$id)||row.entityId!==leadId||seen.has(row.$id)||row.$id===after)throw new Response('Activity history could not be paged safely.',{status:503});seen.add(row.$id);if(row.entityType!=='lead'||row.event!=='Lead update requested')continue;let details;try{details=JSON.parse(row.details);}catch{unreadable.push(row.$id);continue;}const before=details?.before?.owner,afterOwner=details?.after?.owner;if(details?.state!=='pending'||typeof before!=='string'||typeof afterOwner!=='string'||!Number.isSafeInteger(details?.after?.version)||details.after.version<1){unreadable.push(row.$id);continue;}if(before!==afterOwner)pending.push({id:row.$id,createdAt:row.$createdAt,priorOwner:before,requestedOwner:afterOwner});}
 const [current,fresh]=await Promise.all([getDocument<Staff>('staff',staff.$id),getDocument<Lead>('leads',leadId)]);allow(current.active&&!current.revocationPending&&canManage(current));if(fresh.version!==lead.version||fresh.owner!==lead.owner)throw new Response('Enquiry changed during discovery. Reload.',{status:409});
 return {pending,unreadable,next:page.documents.length>100?rows.at(-1)!.$id:'',scanned:rows.length};
}
