import {hasIntakeTag,intakeTagKey} from './intake-tag-match.server';
import {readTagIndexEpoch,requireReadyTagIndex} from './lead-tag-index.server';
import {getDocument,listDocuments,query} from '~/lib/appwrite.server';
import {canAccessLead,canUseCRM,isRestrictedManager,type Lead,type Staff} from './domain';
import {allow,leadsFor,serialized,staffAccessLock} from './crm.server';
import {requireActiveTeam} from './team-scope.server';

type Filters={intake:string;tag?:string;search:string;stage:string;page:number;priority:string;owner:string;service:string;destination:string;source:string;receivedFrom:string;receivedThrough:string;team:string};
const maxProfiles=1000;
export async function intakeLeadsFor(staff:Staff,filters:Filters){
 if(process.env.CRM_EDUCATION_PROFILE_ENABLED!=='true'||process.env.CRM_INTAKE_FILTER_ENABLED!=='true')throw new Response('Intake filtering is unavailable.',{status:404});
 if(typeof filters.intake!=='string'||!filters.intake.trim()||filters.intake.length>200||/[\u0000-\u001f\u007f]/.test(filters.intake)||!Number.isSafeInteger(filters.page)||filters.page<1||filters.page>10000)throw new Response('Enter a valid intake.',{status:400});
 const intake=filters.intake.trim(),tag=filters.tag?.trim()?intakeTagKey(filters.tag):'';
 return serialized(staffAccessLock,async()=>{
  const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.$id===staff.$id&&actor.active&&!actor.revocationPending&&canUseCRM(actor));if(isRestrictedManager(actor))await requireActiveTeam(actor);
  if(tag)await requireReadyTagIndex();const epoch=tag?await readTagIndexEpoch():undefined;
  const matches:Awaited<ReturnType<typeof leadsFor>>['documents']=[];let cursor='',seen=0;
  for(;;){
   const result=await listDocuments<{leadId:string;intake:string}>('education_profiles',[query('equal','intake',[intake]),query('orderAsc','$id'),query('limit',undefined,[100]),...(cursor?[query('cursorAfter',undefined,[cursor])]:[])]);
   if(result.documents.length>100)throw new Response('Intake results need review.',{status:503});
   if(!result.documents.length){if(!seen)await leadsFor(actor,filters.search,filters.stage,1,filters.priority,filters.owner,filters.service,filters.destination,filters.source,filters.receivedFrom,filters.receivedThrough,filters.team,['intake-validation-probe']);break;}
   const ids:string[]=[];let previous=cursor;
   for(const profile of result.documents){if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(profile.leadId)||profile.$id!==profile.leadId||profile.intake!==intake||profile.$id<=previous)throw new Response('Intake results need review.',{status:503});previous=profile.$id;ids.push(profile.leadId);}
   seen+=ids.length;if(seen>maxProfiles)throw new Response('More than 1,000 profiles match this intake; this filter cannot display them safely.',{status:413});
   const scoped=await leadsFor(actor,filters.search,filters.stage,1,filters.priority,filters.owner,filters.service,filters.destination,filters.source,filters.receivedFrom,filters.receivedThrough,filters.team,ids);
   if(scoped.total!==scoped.documents.length)throw new Response('Intake results need review.',{status:503});
   if(tag){for(let offset=0;offset<scoped.documents.length;offset+=20){const batch=scoped.documents.slice(offset,offset+20),membership=await Promise.all(batch.map(row=>hasIntakeTag(row.$id,tag)));matches.push(...batch.filter((_,index)=>membership[index]));}}else matches.push(...scoped.documents);
   cursor=result.documents.at(-1)!.$id;if(result.documents.length<100)break;
  }
  matches.sort((a,b)=>b.$createdAt.localeCompare(a.$createdAt)||a.$id.localeCompare(b.$id));
  const selected=matches.slice((filters.page-1)*25,filters.page*25);
  await Promise.all(selected.map(async row=>{const lead=await getDocument<Lead>('leads',row.$id);if(lead.$id!==row.$id||!canAccessLead(actor,lead)||lead.version!==row.version)throw new Response('Enquiries changed while loading. Retry.',{status:409});}));
  if(tag&&epoch!==await readTagIndexEpoch())throw new Response('Tags changed while loading. Retry.',{status:409});
  return {documents:selected,total:matches.length};
 });
}
