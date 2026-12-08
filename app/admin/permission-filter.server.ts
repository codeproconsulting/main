import {AppwriteError,getDocument,listDocuments,query} from '~/lib/appwrite.server';
import {canAccessLead,canManage,canUseCRM,isRestrictedManager,noFirstContactStage,priorities,stages,type Lead,type Staff} from './domain';
import {allow,leadsFor,serialized,staffAccessLock} from './crm.server';
import {communicationReviewFilters} from './communication-review-domain';
import {communicationReviewState} from './communication-review.server';
import {requireActiveTeam} from './team-scope.server';
import {hasIntakeTag,intakeTagKey,requireIntakeSelection} from './intake-tag-match.server';
import {readTagIndexEpoch,requireReadyTagIndex} from './lead-tag-index.server';

type Filters={permission:string;search:string;stage:string;page:number;priority:string;owner:string;service:string;destination:string;source:string;receivedFrom:string;receivedThrough:string;team:string;tag?:string;intake?:string};
type Preference={$id:string;leadId:string;permission:string;doNotContact:boolean;version:number};
const validId=(id:string)=>/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(id);

// Caller must not use these results for bulk writes without rechecking the preference under its mutation locks.
export async function permissionFilteredLeads(staff:Staff,filters:Filters){
 if(process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED!=='true'||process.env.CRM_LEAD_PERMISSION_FILTER_ENABLED!=='true')throw new Response('Permission filtering is unavailable.',{status:404});
 if(!communicationReviewFilters.includes(filters.permission as typeof communicationReviewFilters[number])||filters.permission==='all'||!Number.isSafeInteger(filters.page)||filters.page<1||filters.page>400)throw new Response('Invalid permission filter.',{status:400});
 if(typeof filters.search!=='string'||filters.search.length>254||(filters.search.trim()&&filters.search.trim().length<3)||typeof filters.stage!=='string'||(filters.stage&&filters.stage!==noFirstContactStage&&!stages.some(value=>value===filters.stage))||typeof filters.priority!=='string'||(filters.priority&&!priorities.some(value=>value===filters.priority))||typeof filters.owner!=='string'||(filters.owner&&filters.owner!=='-'&&!validId(filters.owner)))throw new Response('Invalid enquiry filters.',{status:400});
 const intake=filters.intake?.trim()||'',tag=filters.tag?.trim()?intakeTagKey(filters.tag):'';
 if(intake&&(intake.length>200||/[\u0000-\u001f\u007f]/.test(intake)))throw new Response('Invalid intake filter.',{status:400});
 if(intake&&(process.env.CRM_EDUCATION_PROFILE_ENABLED!=='true'||process.env.CRM_INTAKE_FILTER_ENABLED!=='true'))throw new Response('Intake filtering is unavailable.',{status:404});
 const selected:Awaited<ReturnType<typeof leadsFor>>['documents']=[],seen=new Set<string>();let cursor='',scanned=0,total=0,scope='',tagEpoch:number|undefined;
 const locked=async<T>(work:(actor:Staff)=>Promise<T>)=>serialized(staffAccessLock,async()=>{
  const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.$id===staff.$id&&actor.active&&!actor.revocationPending&&canUseCRM(actor));if(isRestrictedManager(actor))await requireActiveTeam(actor);
  if(filters.owner&&!canManage(actor))throw new Response('Management access required.',{status:403});
  const currentScope=JSON.stringify([actor.role,actor.managerScope||'',actor.teamId||'']);if(scope&&scope!==currentScope)throw new Response('Your access changed. Reload.',{status:409});scope=currentScope;
  if(tag){await requireReadyTagIndex();const current=await readTagIndexEpoch();if(tagEpoch!==undefined&&tagEpoch!==current)throw new Response('Tags changed while loading. Retry.',{status:409});tagEpoch=current;}
  return work(actor);
 });
 for(;;){
  const done=await locked(async actor=>{
   const rows=await leadsFor(actor,filters.search,filters.stage,1,filters.priority,filters.owner,filters.service,filters.destination,filters.source,filters.receivedFrom,filters.receivedThrough,filters.team,undefined,{after:cursor});
   if(rows.documents.length>100)throw new Response('Permission results need review.',{status:503});
   if(!rows.documents.length)return true;
   const ids:string[]=[];for(const row of rows.documents){if(!validId(row.$id)||seen.has(row.$id)||!Number.isSafeInteger(row.version)||row.version<1)throw new Response('Permission results need review.',{status:503});seen.add(row.$id);ids.push(row.$id);}
   scanned+=ids.length;if(scanned>10000)throw new Response('More than 10,000 enquiries match these filters. Narrow the search.',{status:413});
   const prefs=await listDocuments<Preference>('lead_communication',[query('select',undefined,['$id','leadId','permission','doNotContact','version']),query('equal','$id',ids),query('limit',undefined,[100])]);
   if(prefs.documents.length>ids.length)throw new Response('Permission results need review.',{status:503});
   const map=new Map<string,Preference>();for(const pref of prefs.documents){if(!ids.includes(pref.$id)||pref.leadId!==pref.$id||map.has(pref.$id))throw new Response('Permission results need review.',{status:503});map.set(pref.$id,pref);}
   let matching=rows.documents.filter(row=>communicationReviewState(map.get(row.$id))===filters.permission);
   if(intake&&matching.length){const profiles=await listDocuments<{leadId:string;intake:string;version:number}>('education_profiles',[query('select',undefined,['$id','leadId','intake','version']),query('equal','$id',matching.map(row=>row.$id)),query('limit',undefined,[100])]);const matched=new Set<string>(),profileIds=new Set<string>();for(const profile of profiles.documents){if(profile.$id!==profile.leadId||!matching.some(row=>row.$id===profile.$id)||profileIds.has(profile.$id)||typeof profile.intake!=='string'||!Number.isSafeInteger(profile.version)||profile.version<1)throw new Response('Intake results need review.',{status:503});profileIds.add(profile.$id);if(profile.intake===intake)matched.add(profile.$id);}matching=matching.filter(row=>matched.has(row.$id));}
   if(tag){const tagged:typeof matching=[];for(let i=0;i<matching.length;i+=20){const batch=matching.slice(i,i+20),members=await Promise.all(batch.map(row=>hasIntakeTag(row.$id,tag)));tagged.push(...batch.filter((_,index)=>members[index]));}matching=tagged;}
   for(const row of matching){total++;if(total>(filters.page-1)*25&&total<=filters.page*25)selected.push(row);}
   cursor=rows.documents.at(-1)!.$id;return rows.documents.length<100;
  });
  if(done)break;
 }
 return locked(async actor=>{
  for(const row of selected){const latest=await getDocument<Lead>('leads',row.$id);if(latest.$id!==row.$id||latest.version!==row.version||!canAccessLead(actor,latest))throw new Response('Enquiries changed while loading. Retry.',{status:409});await requirePermissionSelection(row.$id,filters.permission);if(intake)await requireIntakeSelection(row.$id,intake,tag);else if(tag&&!await hasIntakeTag(row.$id,tag))throw new Response('Tags changed while loading. Retry.',{status:409});}
  return {documents:selected,total};
 });
}

// Called only under the enquiry and staff-access mutation locks.
export async function requirePermissionSelection(id:string,permission:string){
 if(process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED!=='true'||process.env.CRM_LEAD_PERMISSION_FILTER_ENABLED!=='true')throw new Response('Permission filtering is unavailable.',{status:404});
 if(!validId(id)||!communicationReviewFilters.includes(permission as typeof communicationReviewFilters[number])||permission==='all')throw new Response('Invalid permission filter.',{status:400});
 let row:Preference|undefined;try{row=await getDocument<Preference>('lead_communication',id);}catch(error){if(!(error instanceof AppwriteError&&error.status===404))throw error;}
 if(row&&(row.$id!==id||row.leadId!==id))throw new Response('Communication preferences need review.',{status:409});
 if(communicationReviewState(row)!==permission)throw new Response('Communication preferences changed. Reload the selection.',{status:409});
}
