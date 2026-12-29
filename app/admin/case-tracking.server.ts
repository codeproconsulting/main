import {AppwriteError,createDocument,getDocument,updateDocument} from '~/lib/appwrite.server';
import {allow,audit,definitiveWriteRejection,leadFor,serialized,staffAccessLock,UnconfirmedMutation} from './crm.server';
import {canUseCRM,isRestrictedManager,type Staff} from './domain';
import {caseFor,type CaseRecord} from './operations.server';
import {requireActiveTeam} from './team-scope.server';
import {teamQueue} from './team-queues.server';

const limits={reference:200,conditions:4000,decision:2000,nextAction:2000} as const;
export type CaseTracking=Record<keyof typeof limits,string>;
type Stored=CaseTracking & {$id:string;caseId:string;version:number};
function enabled(id:string){if(process.env.CRM_CASE_TRACKING_ENABLED!=='true')throw new Response('Application tracking is unavailable.',{status:404});if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id))throw new Response('Invalid application.',{status:400});}
function values(input:unknown):CaseTracking{
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).sort().join(',')!=='conditions,decision,nextAction,reference')throw new Response('Invalid tracking details.',{status:400});
 const data=input as Record<string,unknown>,result={} as CaseTracking;
 for(const [key,max] of Object.entries(limits) as [keyof CaseTracking,number][]){const value=data[key];if(typeof value!=='string'||value.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value))throw new Response('Check application tracking details.',{status:400});result[key]=value.replace(/\r\n?/g,'\n').trim();}
 return result;
}
async function read(id:string){try{const record=await getDocument<Stored>('case_tracking_details',id);if(record.caseId!==id||!Number.isSafeInteger(record.version)||record.version<1)throw new Response('Application tracking needs reconciliation.',{status:409});try{return {...record,...values({reference:record.reference,conditions:record.conditions,decision:record.decision,nextAction:record.nextAction})};}catch{throw new Response('Application tracking needs reconciliation.',{status:409});}}catch(error){if(error instanceof AppwriteError&&error.status===404)return null;throw error;}}
async function accessibleCase(staff:Staff,id:string){
 if(!isRestrictedManager(staff))return caseFor(staff,id);
 allow(staff.active&&!staff.revocationPending&&canUseCRM(staff));await requireActiveTeam(staff);
 const record=await getDocument<CaseRecord>('cases',id).catch(error=>{if(error instanceof AppwriteError&&error.status===404)throw new Response('Application not found.',{status:404});throw error;});await leadFor(staff,record.leadId);return record;
}
async function current(staff:Staff,id:string,leadId:string){const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.active&&!actor.revocationPending&&canUseCRM(actor)&&isRestrictedManager(actor)===isRestrictedManager(staff)&&(!isRestrictedManager(staff)||actor.teamId===staff.teamId));const record=await accessibleCase(actor,id);if(record.leadId!==leadId)throw new Response('Application changed. Reload.',{status:409});const lead=await getDocument<{owner:string}>('leads',leadId);if(!lead.owner||record.owner!==lead.owner)throw new Response('Application assignment needs reconciliation.',{status:409});return {actor,record};}
export async function teamCasesForTracking(staff:Staff,after:string){
 enabled('team');allow(staff.active&&!staff.revocationPending&&isRestrictedManager(staff)&&canUseCRM(staff));
 if(after&&!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(after))throw new Response('Invalid application cursor.',{status:400});
 const actor=await serialized(staffAccessLock,async()=>{const fresh=await getDocument<Staff>('staff',staff.$id);allow(fresh.active&&!fresh.revocationPending&&isRestrictedManager(fresh)&&fresh.teamId===staff.teamId&&canUseCRM(fresh));await requireActiveTeam(fresh);return fresh;});
 const candidates=await teamQueue<CaseRecord>(actor,'cases',after),rows=[];
 for(const candidate of candidates.records){const row=await serialized(`lead:${candidate.leadId}`,()=>serialized(staffAccessLock,async()=>{let record:CaseRecord;try{({record}=await current(actor,candidate.$id,candidate.leadId));}catch(error){if(error instanceof Response&&[404,409].includes(error.status))return null;throw error;}const {$id:id,institution,kind,country,stage,version}=record;return {id,institution,kind,country,stage,version};}));if(row)rows.push(row);}
 await serialized(staffAccessLock,async()=>{const fresh=await getDocument<Staff>('staff',actor.$id);allow(fresh.active&&!fresh.revocationPending&&isRestrictedManager(fresh)&&fresh.teamId===actor.teamId&&canUseCRM(fresh));await requireActiveTeam(fresh);});
 const visible=new Set(rows.map(row=>row.id)),next=candidates.next&&visible.has(candidates.next)?candidates.next:'';
 return {applications:rows,next,limited:Boolean(candidates.incomplete||(candidates.next&&!next))};
}
export async function loadCaseTracking(staff:Staff,id:string){enabled(id);const initial=await accessibleCase(staff,id);return serialized(`lead:${initial.leadId}`,()=>serialized(staffAccessLock,async()=>{const {record}=await current(staff,id,initial.leadId),saved=await read(id);return {id:record.$id,application:{institution:record.institution,course:record.course,intake:record.intake,stage:record.stage},caseVersion:record.version,version:saved?.version??0,value:saved?{reference:saved.reference,conditions:saved.conditions,decision:saved.decision,nextAction:saved.nextAction}:{reference:'',conditions:'',decision:'',nextAction:''}};}));}
export async function saveCaseTracking(staff:Staff,id:string,caseVersion:number,version:number,input:unknown){
 enabled(id);if(!Number.isSafeInteger(caseVersion)||caseVersion<1||!Number.isSafeInteger(version)||version<0)throw new Response('Invalid tracking version.',{status:400});const value=values(input),initial=await accessibleCase(staff,id);
 return serialized(`lead:${initial.leadId}`,()=>serialized(staffAccessLock,async()=>{
  const {actor,record}=await current(staff,id,initial.leadId);if(record.version!==caseVersion)throw new Response('Application changed. Reload.',{status:409});const existing=await read(id);if((existing?.version??0)!==version)throw new Response('Tracking details changed. Reload.',{status:409});
  const changes={caseId:id,...value,version:version+1},details={caseId:id,caseVersion,fromVersion:version,toVersion:version+1};const event=await audit(actor,record.leadId,'lead','Application tracking change requested',{...details,state:'pending'});
  let saved:Stored;try{saved=existing?await updateDocument<Stored>('case_tracking_details',id,changes):await createDocument('case_tracking_details',changes,id);}catch(error){if(definitiveWriteRejection(error))throw error;const confirmed=await read(id).catch(()=>null);if(!confirmed||!Object.entries(changes).every(([key,val])=>confirmed[key as keyof Stored]===val))throw new UnconfirmedMutation('Application tracking needs reconciliation before retrying.');saved=confirmed;}
  await updateDocument('activities',event.$id,{event:'Application tracking changed',details:JSON.stringify({...details,state:'completed'})}).catch(()=>{throw new UnconfirmedMutation('Application tracking saved but its audit needs reconciliation.');});
  return {id:record.$id,caseVersion:record.version,version:saved.version,value};
 }));
}
