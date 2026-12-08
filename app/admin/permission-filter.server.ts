import {getDocument,listDocuments,query} from '~/lib/appwrite.server';
import {canAccessLead,canManage,canUseCRM,isRestrictedManager,noFirstContactStage,priorities,stages,type Lead,type Staff} from './domain';
import {allow,leadsFor,serialized,staffAccessLock} from './crm.server';
import {communicationReviewFilters} from './communication-review-domain';
import {communicationReviewState} from './communication-review.server';
import {requireActiveTeam} from './team-scope.server';

type Filters={permission:string;search:string;stage:string;page:number;priority:string;owner:string;service:string;destination:string;source:string;receivedFrom:string;receivedThrough:string;team:string};
type Preference={$id:string;leadId:string;permission:string;doNotContact:boolean;version:number};
const validId=(id:string)=>/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(id);

// Caller must not use these results for bulk writes without rechecking the preference under its mutation locks.
export async function permissionFilteredLeads(staff:Staff,filters:Filters){
 if(process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED!=='true'||process.env.CRM_LEAD_PERMISSION_FILTER_ENABLED!=='true')throw new Response('Permission filtering is unavailable.',{status:404});
 if(!communicationReviewFilters.includes(filters.permission as typeof communicationReviewFilters[number])||filters.permission==='all'||!Number.isSafeInteger(filters.page)||filters.page<1||filters.page>400)throw new Response('Invalid permission filter.',{status:400});
 if(typeof filters.search!=='string'||filters.search.length>254||(filters.search.trim()&&filters.search.trim().length<3)||typeof filters.stage!=='string'||(filters.stage&&filters.stage!==noFirstContactStage&&!stages.some(value=>value===filters.stage))||typeof filters.priority!=='string'||(filters.priority&&!priorities.some(value=>value===filters.priority))||typeof filters.owner!=='string'||(filters.owner&&filters.owner!=='-'&&!validId(filters.owner)))throw new Response('Invalid enquiry filters.',{status:400});
 return serialized(staffAccessLock,async()=>{
  const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.$id===staff.$id&&actor.active&&!actor.revocationPending&&canUseCRM(actor));if(isRestrictedManager(actor))await requireActiveTeam(actor);
  if(filters.owner&&!canManage(actor))throw new Response('Management access required.',{status:403});
  const selected:Awaited<ReturnType<typeof leadsFor>>['documents']=[],seen=new Set<string>();let cursor='',scanned=0,total=0;
  for(;;){
   const rows=await leadsFor(actor,filters.search,filters.stage,1,filters.priority,filters.owner,filters.service,filters.destination,filters.source,filters.receivedFrom,filters.receivedThrough,filters.team,undefined,{after:cursor});
   if(rows.documents.length>100)throw new Response('Permission results need review.',{status:503});
   if(!rows.documents.length)break;
   const ids:string[]=[];for(const row of rows.documents){if(!validId(row.$id)||seen.has(row.$id)||!Number.isSafeInteger(row.version)||row.version<1)throw new Response('Permission results need review.',{status:503});seen.add(row.$id);ids.push(row.$id);}
   scanned+=ids.length;if(scanned>10000)throw new Response('More than 10,000 enquiries match these filters. Narrow the search.',{status:413});
   const prefs=await listDocuments<Preference>('lead_communication',[query('select',undefined,['$id','leadId','permission','doNotContact','version']),query('equal','$id',ids),query('limit',undefined,[100])]);
   if(prefs.documents.length>ids.length)throw new Response('Permission results need review.',{status:503});
   const map=new Map<string,Preference>();for(const pref of prefs.documents){if(!ids.includes(pref.$id)||pref.leadId!==pref.$id||map.has(pref.$id))throw new Response('Permission results need review.',{status:503});map.set(pref.$id,pref);}
   for(const row of rows.documents)if(communicationReviewState(map.get(row.$id))===filters.permission){total++;if(total>(filters.page-1)*25&&total<=filters.page*25)selected.push(row);}
   cursor=rows.documents.at(-1)!.$id;if(rows.documents.length<100)break;
  }
  for(const row of selected){const latest=await getDocument<Lead>('leads',row.$id);if(latest.$id!==row.$id||latest.version!==row.version||!canAccessLead(actor,latest))throw new Response('Enquiries changed while loading. Retry.',{status:409});}
  const fresh=await getDocument<Staff>('staff',actor.$id);allow(fresh.$id===actor.$id&&fresh.active&&!fresh.revocationPending&&fresh.role===actor.role&&fresh.managerScope===actor.managerScope&&fresh.teamId===actor.teamId&&canUseCRM(fresh));if(isRestrictedManager(fresh))await requireActiveTeam(fresh);
  return {documents:selected,total};
 });
}
