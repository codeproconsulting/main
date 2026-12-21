import {getDocument,listDocuments,query,updateDocument} from '~/lib/appwrite.server';
import {allow,audit,definitiveWriteRejection,serialized,staffAccessLock,UnconfirmedMutation} from './crm.server';
import {stageChoices as stages,closureStages,type Lead,type Staff} from './domain';
const activeStages=stages.filter(stage=>stage!=='Converted'&&!closureStages.some(closed=>closed===stage));
const enabled=()=>process.env.CRM_LEAD_CLAIM_ENABLED==='true';
async function counselor(staff:Staff){const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.active&&!actor.revocationPending&&actor.role==='counselor');return actor;}
export async function unassignedClaimQueue(staff:Staff,page:number){
 if(!enabled())throw new Response('Claiming enquiries is not enabled.',{status:404});const actor=await counselor(staff);
 const current=Math.max(1,Math.min(10000,Number.isSafeInteger(page)?page:1));
 const result=await listDocuments<Lead>('leads',[query('equal','owner',['']),query('or',undefined,[{method:'equal',attribute:'teamId',values:actor.teamId?['',actor.teamId]:['']},{method:'isNull',attribute:'teamId'}]),query('equal','stage',[...activeStages]),query('orderAsc','$id'),query('limit',undefined,[25]),query('offset',undefined,[(current-1)*25]),query('select',undefined,['$id','$createdAt','service','country','version'])]);
 const latest=await counselor(staff);if((latest.teamId||'')!==(actor.teamId||''))throw new Response('Your team changed. Reload the queue.',{status:409});return {page:current,total:result.total,items:result.documents.map(({ $id,$createdAt,service,country,version})=>({id:$id,receivedAt:$createdAt,service,country,version}))};
}
export async function claimEnquiry(staff:Staff,id:string,version:number){
 if(!enabled())throw new Response('Claiming enquiries is not enabled.',{status:404});if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(id)||!Number.isSafeInteger(version)||version<1)throw new Response('Choose a current enquiry.',{status:400});
 return serialized(`lead:${id}`,()=>serialized(staffAccessLock,async()=>{
  const actor=await counselor(staff),lead=await getDocument<Lead>('leads',id);
  if(lead.owner||lead.duplicateOf||Boolean(lead.teamId&&lead.teamId!==actor.teamId)||!activeStages.some(stage=>stage===lead.stage)||lead.version!==version)throw new Response('This enquiry is no longer available. Refresh the queue.',{status:409});
  const policy=process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED==='true'?await import('./next-action.server'):null,initialTask=policy?await policy.assignmentNextAction(lead,{...lead,owner:actor.$id}):null;
  const changes={owner:actor.$id,...(process.env.CRM_ASSIGNMENT_TIMESTAMP_ENABLED==='true'?{assignedAt:new Date().toISOString()}:lead.assignedAt?{assignedAt:''}:{}),version:version+1,intakeRouting:'',...(initialTask&&lead.firstContactState==='pending'?{firstContactState:'skipped'}:{})};
  let event;try{event=await audit(actor,id,'lead','Enquiry claim requested',{...changes,...(initialTask?{initialTask}:{})});}catch(error){if(definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Claim audit could not be confirmed. Ask an administrator to reconcile it.');}
  if(initialTask)await policy!.createAssignmentNextAction(initialTask);
  try{await updateDocument('leads',id,changes);}catch(error){if(!initialTask&&definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('The claim and initial follow-up need administrator reconciliation.');}
  if(initialTask)try{await updateDocument('activities',event.$id,{event:'Enquiry claimed with initial follow-up'});}catch{throw new UnconfirmedMutation('The claim and follow-up saved but the audit needs administrator reconciliation.');}
  return {id};
 }));
}
