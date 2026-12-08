import {getDocument,listDocuments,query} from '~/lib/appwrite.server';
import {canAccessLead,canManage,canUseCRM,isRestrictedManager,type Lead,type Staff} from './domain';
import {allow,serialized,staffAccessLock} from './crm.server';
import {requireActiveTeam} from './team-scope.server';
import {communicationReviewFilters} from './communication-review-domain';
type State=Exclude<typeof communicationReviewFilters[number],'all'>;
type Preference={$id:string;leadId:string;permission:string;doNotContact:boolean;version:number};
export function communicationReviewState(row:Preference|undefined):State{if(!row)return 'unknown';if(!Number.isSafeInteger(row.version)||row.version<1||typeof row.doNotContact!=='boolean'||!['permitted','withdrawn','unknown'].includes(row.permission))return 'needs-review';return row.doNotContact?'restricted':row.permission as State;}
export async function communicationReview(staff:Staff,filter:string,after:string){
 if(process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED!=='true'||process.env.CRM_COMMUNICATION_REVIEW_ENABLED!=='true')throw new Response('Communication review is unavailable.',{status:404});
 if(!communicationReviewFilters.includes(filter as typeof communicationReviewFilters[number])||typeof after!=='string'||after&&!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(after))throw new Response('Invalid communication review filter.',{status:400});
 return serialized(staffAccessLock,async()=>{
  const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.$id===staff.$id&&actor.active&&!actor.revocationPending&&canUseCRM(actor));if(isRestrictedManager(actor))await requireActiveTeam(actor);
  const items:{id:string;name:string;stage:string;state:State;version:number}[]=[],seen=new Set<string>();let cursor=after,scanned=0,next='';
  for(let batch=0;batch<4;batch++){
   const team=isRestrictedManager(actor),fields=['$id','name','owner','stage','version',...(team?['teamId']:[])];
   const rows=await listDocuments<Lead>('leads',[query('select',undefined,fields),...(!canManage(actor)?[query('equal',team?'teamId':'owner',[team?actor.teamId!:actor.$id])]:[]),query('orderAsc','$id'),query('limit',undefined,[50]),...(cursor?[query('cursorAfter',undefined,[cursor])]:[])]);
   if(rows.documents.length>50)throw new Response('Communication review needs retry.',{status:503});if(!rows.documents.length)break;
   const ids:string[]=[];let prior=cursor;for(const lead of rows.documents){if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(lead.$id)||lead.$id<=prior||seen.has(lead.$id)||!canAccessLead(actor,lead)||typeof lead.name!=='string'||typeof lead.stage!=='string'||!Number.isSafeInteger(lead.version)||lead.version<1)throw new Response('Communication review needs retry.',{status:503});prior=lead.$id;ids.push(lead.$id);seen.add(lead.$id);}
   const prefs=await listDocuments<Preference>('lead_communication',[query('select',undefined,['$id','leadId','permission','doNotContact','version']),query('equal','$id',ids),query('limit',undefined,[50])]);if(prefs.documents.length>ids.length)throw new Response('Communication review needs retry.',{status:503});
   const map=new Map<string,Preference>();for(const pref of prefs.documents){if(!ids.includes(pref.$id)||pref.leadId!==pref.$id||map.has(pref.$id))throw new Response('Communication review needs retry.',{status:503});map.set(pref.$id,pref);}
   for(const lead of rows.documents){const status=communicationReviewState(map.get(lead.$id));scanned++;cursor=lead.$id;if(filter==='all'||filter===status)items.push({id:lead.$id,name:lead.name,stage:lead.stage,state:status,version:lead.version});if(items.length===25)break;}
   if(items.length===25){next=cursor;break;}if(ids.length<50){next='';break;}next=cursor;
  }
  await Promise.all(items.map(async item=>{const lead=await getDocument<Lead>('leads',item.id);if(lead.$id!==item.id||lead.version!==item.version||!canAccessLead(actor,lead))throw new Response('Enquiries changed. Retry.',{status:409});}));
  const fresh=await getDocument<Staff>('staff',staff.$id);allow(fresh.$id===actor.$id&&fresh.active&&!fresh.revocationPending&&fresh.role===actor.role&&fresh.managerScope===actor.managerScope&&fresh.teamId===actor.teamId&&canUseCRM(fresh));if(isRestrictedManager(fresh))await requireActiveTeam(fresh);
  return {items:items.map(({version,...item})=>item),scanned,next,filter};
 });
}
