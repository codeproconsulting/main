import test, { before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),originalFetch=globalThis.fetch,originalEnv={...process.env};
const manager={$id:'manager',role:'manager',name:'Synthetic manager',active:true};
const counselor={$id:'counselor',role:'counselor',name:'Synthetic counselor',active:true};
const token='d21265d0-363f-4a4c-b777-0e67b36930da';
let vite,crm,recurrenceStore,delegationStore,stores,loseIntentAck,loseTaskAck,failFinish,failCreate,failActivation,losePatchAck,failParent,failRecurrenceJournal,missingRecurrenceSchema,failTaskPatch;
const rejects=status=>error=>error instanceof Response&&error.status===status;
function form(values={}){const result=new FormData();for(const [key,value] of Object.entries({submissionId:token,title:'Synthetic follow-up',dueAt:'2026-12-01T10:00:00+05:00',...values}))result.set(key,value);return result;}
before(async()=>{
 Object.assign(process.env,{NODE_ENV:'test',APPWRITE_ENDPOINT:'http://127.0.0.1/v1',APPWRITE_DATABASE_ID:'synthetic',APPWRITE_PROJECT_ID:'synthetic',APPWRITE_API_KEY:'synthetic'});
 vite=await createServer({configFile:false,root,resolve:{alias:{'~':root+'app'}},server:{middlewareMode:true,hmr:false,ws:false},logLevel:'error'});
 crm=await vite.ssrLoadModule('/app/admin/crm.server.ts');recurrenceStore=await vite.ssrLoadModule('/app/admin/task-recurrence.server.ts');delegationStore=await vite.ssrLoadModule('/app/admin/task-delegation.server.ts');
 globalThis.fetch=async(input,options={})=>{
  const [,collection,id]=new URL(input).pathname.match(/\/collections\/(\w+)\/documents(?:\/([^/]+))?$/)??[];
  const store=stores[collection];assert.ok(store,'unexpected collection');
  if(options.method==='POST'){
   const {documentId,data,permissions}=JSON.parse(options.body);assert.deepEqual(permissions,[]);
   if(store.has(documentId))return Response.json({}, {status:409});
   if(collection==='activities'&&failRecurrenceJournal&&data.event==='Recurring completion requested')throw Error('Synthetic journal outage');
   if(collection==='tasks'&&missingRecurrenceSchema&&data.recurrence)return Response.json({}, {status:400});
   if(collection==='tasks'&&failCreate)throw Error('synthetic unavailable write');
   const row={...data,$id:documentId};store.set(documentId,row);
   if((collection==='tasks'&&loseTaskAck)||(collection==='activities'&&loseIntentAck))throw Error('synthetic lost acknowledgement');
   return Response.json(row);
  }
  if(options.method==='PATCH'){
   if(collection==='tasks'&&failTaskPatch)throw Error('Synthetic unconfirmed task patch');
   if(collection==='tasks'&&failParent&&JSON.parse(options.body).data.status==='Completed')throw Error('Synthetic parent failure');
   if(collection==='tasks'&&failActivation&&JSON.parse(options.body).data.status==='Open')throw Error('Synthetic activation failure');
   if(collection==='activities'&&failFinish)throw Error('synthetic audit completion failure');
   assert.ok(store.has(id));Object.assign(store.get(id),JSON.parse(options.body).data);if(collection==='tasks'&&losePatchAck)throw Error('Synthetic lost patch acknowledgement');return Response.json(store.get(id));
  }
  return store.has(id)?Response.json(store.get(id)):Response.json({}, {status:404});
 };
});
beforeEach(()=>{
 delete process.env.CRM_TASK_REMINDER_OFFSETS_ENABLED;
 delete process.env.CRM_TASK_DELEGATION_ENABLED;
 delete process.env.CRM_TASK_DETAILS_ENABLED;
 delete process.env.CRM_TASK_RECURRENCE_ENABLED;
 stores={staff:new Map([manager,counselor].map(row=>[row.$id,{...row}])),leads:new Map([['lead',{$id:'lead',owner:'counselor',stage:'New'}]]),tasks:new Map(),activities:new Map()};
 loseIntentAck=loseTaskAck=failFinish=failCreate=failActivation=losePatchAck=failParent=failRecurrenceJournal=missingRecurrenceSchema=failTaskPatch=false;
});
after(async()=>{globalThis.fetch=originalFetch;await vite.close();for(const key of Object.keys(process.env))if(!(key in originalEnv))delete process.env[key];Object.assign(process.env,originalEnv);});

test('creation repeats one task/audit and rejects changed payloads',async()=>{
 const [first,second]=await Promise.all([crm.createTask(manager,'lead',form()),crm.createTask(manager,'lead',form())]);
 assert.equal(first.$id,second.$id);assert.equal(stores.tasks.size,1);assert.equal(stores.activities.size,1);
 assert.equal(first.owner,'counselor');assert.equal(first.dueAt,'2026-12-01T05:00:00.000Z');
 for(const change of [{title:'Different'},{dueAt:'2026-12-02T10:00:00Z'}])await assert.rejects(()=>crm.createTask(manager,'lead',form(change)),rejects(409));
 assert.equal([...stores.activities.values()][0].event,'Follow-up created');
});
test('lost intent/task acknowledgements are reconciled without duplicating records',async()=>{
 loseIntentAck=loseTaskAck=true;
 const first=await crm.createTask(manager,'lead',form());
 assert.equal(first.version,1);assert.equal(stores.tasks.size,1);assert.equal(stores.activities.size,1);
 const again=await crm.createTask(manager,'lead',form());assert.equal(first.$id,again.$id);
});
test('audit completion failure retries the same task and preserves later lifecycle changes',async()=>{
 failFinish=true;await assert.rejects(()=>crm.createTask(manager,'lead',form()));
 const task=[...stores.tasks.values()][0];assert.equal(stores.tasks.size,1);
 assert.equal([...stores.activities.values()][0].event,'Follow-up creation requested');
 Object.assign(task,{status:'Completed',dueAt:'2026-12-04T00:00:00Z',outcome:'Synthetic completion',version:3});
 failFinish=false;
 const recovered=await crm.createTask(manager,'lead',form());
 assert.equal(recovered.status,'Completed');assert.equal(recovered.version,3);assert.equal(recovered.dueAt,'2026-12-04T00:00:00Z');
 assert.equal(stores.tasks.size,1);assert.equal(stores.activities.size,1);
 const original=JSON.parse([...stores.activities.values()][0].details);assert.equal(original.dueAt,'2026-12-01T05:00:00.000Z');
});
test('unconfirmed writes retain recovery evidence and changed assignments cannot complete an old request',async()=>{
 failCreate=true;await assert.rejects(()=>crm.createTask(manager,'lead',form()),error=>error instanceof crm.UnconfirmedMutation);
 assert.equal(stores.tasks.size,0);assert.equal(stores.activities.size,1);
 stores.staff.set('next',{$id:'next',role:'counselor',active:true});stores.leads.get('lead').owner='next';
 failCreate=false;await assert.rejects(()=>crm.createTask(manager,'lead',form()),rejects(409));assert.equal(stores.tasks.size,0);
});
test('creation validates current actor, lead, assignee and submission before writes',async()=>{
 for(const invalid of [{submissionId:''},{submissionId:'invalid'},{title:''},{dueAt:'2026-12-01T10:00:00'},{title:'x'.repeat(301)}])await assert.rejects(()=>crm.createTask(manager,'lead',form(invalid)),rejects(400));
 assert.equal(stores.activities.size,0);
 stores.staff.get('manager').active=false;await assert.rejects(()=>crm.createTask(manager,'lead',form()),rejects(403));
 stores.staff.get('manager').active=true;stores.staff.get('counselor').revocationPending='pending';await assert.rejects(()=>crm.createTask(manager,'lead',form()),rejects(403));
 delete stores.staff.get('counselor').revocationPending;
 stores.leads.get('lead').owner='manager';await assert.rejects(()=>crm.createTask(counselor,'lead',form()),rejects(403));
 stores.leads.get('lead').owner='';await assert.rejects(()=>crm.createTask(manager,'lead',form()),rejects(400));
 assert.equal(stores.tasks.size,0);assert.equal(stores.activities.size,0);
});

test('recurrence creation is gated and binds the original rule and anchor across retries',async()=>{
 await assert.rejects(()=>crm.createTask(manager,'lead',form({recurrence:'daily'})),rejects(503));
 assert.equal(stores.tasks.size,0);
 process.env.CRM_TASK_RECURRENCE_ENABLED='true';
 await assert.rejects(()=>crm.createTask(manager,'lead',form({recurrence:'yearly'})),rejects(400));
 const first=await crm.createTask(manager,'lead',form({recurrence:'monthly'}));
 assert.equal(first.recurrence,'monthly');assert.equal(first.recurrenceAnchor,'2026-12-01T05:00:00.000Z');
 const replay=await crm.createTask(manager,'lead',form({recurrence:'monthly'}));assert.equal(replay.$id,first.$id);assert.equal(stores.tasks.size,1);
 await assert.rejects(()=>crm.createTask(manager,'lead',form({recurrence:'weekly'})),rejects(409));
 await assert.rejects(()=>crm.createTask(manager,'lead',form()),rejects(409));
 assert.equal(JSON.parse(stores.activities.get(first.$id).details).recurrence,'monthly');
});

test('recurrence journal freezes successor deadline and payload across retries and lost acknowledgements',async()=>{
 const parent={$id:'parent',leadId:'lead',caseId:'case-one',title:'Synthetic recurring task',owner:'counselor',status:'Open',dueAt:'2030-01-01T10:00Z',outcome:'',version:1,recurrence:'daily',recurrenceAnchor:'2030-01-01T10:00Z'};
 loseIntentAck=true;loseTaskAck=true;
 const first=await recurrenceStore.prepareRecurringSuccessor(parent,'manager','Synthetic completed call',Date.parse('2030-01-02T12:00Z'));
 assert.equal(first.child.status,'Pending recurrence');assert.equal(first.child.dueAt,'2030-01-03T10:00:00.000Z');assert.equal(first.child.caseId,'case-one');
 loseIntentAck=loseTaskAck=false;
 const retry=await recurrenceStore.prepareRecurringSuccessor(parent,'manager','Synthetic completed call',Date.parse('2030-01-10T12:00Z'));
 assert.equal(retry.child.$id,first.child.$id);assert.equal(retry.child.dueAt,first.child.dueAt);assert.equal(stores.tasks.size,1);assert.equal(stores.activities.size,1);
 await assert.rejects(()=>recurrenceStore.prepareRecurringSuccessor(parent,'manager','Different outcome'),rejects(409));
 await assert.rejects(()=>recurrenceStore.prepareRecurringSuccessor({...parent,owner:'other'},'manager','Synthetic completed call'),rejects(409));
 await assert.rejects(()=>recurrenceStore.prepareRecurringSuccessor({...parent,caseId:'other'},'manager','Synthetic completed call'),rejects(409));
 assert.equal(parent.status,'Open');
});

test('recurring completion closes one parent and activates exactly one successor',async()=>{
 process.env.CRM_TASK_RECURRENCE_ENABLED='true';
 const parent=await crm.createTask(manager,'lead',form({recurrence:'weekly'}));
 const completed=await crm.changeTask(manager,parent.$id,'complete','1','Synthetic completion');
 assert.equal(completed.status,'Completed');assert.ok(completed.recurrenceNext);
 const child=stores.tasks.get(completed.recurrenceNext);assert.equal(child.status,'Open');assert.equal(child.owner,'counselor');assert.equal(child.recurrenceParent,parent.$id);assert.equal(child.version,2);assert.equal(stores.tasks.size,2);
 await assert.rejects(()=>crm.changeTask(manager,parent.$id,'complete','1','Synthetic completion'),rejects(409));assert.equal(stores.tasks.size,2);
 const replay=await recurrenceStore.activateRecurringSuccessor(parent.$id,'counselor');assert.equal(replay.$id,child.$id);assert.equal(stores.tasks.size,2);assert.equal(child.version,2);
 child.status='Completed';child.version=3;await recurrenceStore.activateRecurringSuccessor(parent.$id,'counselor');assert.equal(child.status,'Completed');
});

test('manager recovery activates a confirmed pending successor after an activation outage',async()=>{
 process.env.CRM_TASK_RECURRENCE_ENABLED='true';const parent=await crm.createTask(manager,'lead',form({recurrence:'daily'}));failActivation=true;
 await assert.rejects(()=>crm.changeTask(manager,parent.$id,'complete','1','Synthetic completion'),error=>error instanceof crm.UnconfirmedMutation);
 const saved=stores.tasks.get(parent.$id),pending=stores.tasks.get(saved.recurrenceNext);assert.equal(saved.status,'Completed');assert.equal(pending.status,'Pending recurrence');
 await assert.rejects(()=>crm.followUpFor(manager,pending.$id),rejects(404));
 await assert.rejects(()=>crm.recoverRecurringTask(counselor,parent.$id,2),rejects(403));
 failActivation=false;const recovered=await crm.recoverRecurringTask(manager,parent.$id,2);assert.equal(recovered.status,'Open');assert.equal(stores.tasks.size,2);
 await assert.rejects(()=>crm.recoverRecurringTask(manager,parent.$id,1),rejects(409));
 await crm.recoverRecurringTask(manager,parent.$id,2);assert.equal(stores.tasks.size,2);assert.equal(stores.tasks.get(recovered.$id).version,2);
});

test('lost parent and activation acknowledgements still confirm one successor',async()=>{
 process.env.CRM_TASK_RECURRENCE_ENABLED='true';const parent=await crm.createTask(manager,'lead',form({recurrence:'daily'}));losePatchAck=true;
 const completed=await crm.changeTask(manager,parent.$id,'complete','1','Synthetic completion');
 assert.equal(completed.status,'Completed');assert.equal(stores.tasks.size,2);assert.equal(stores.tasks.get(completed.recurrenceNext).status,'Open');
});
test('failed parent write leaves an invisible successor and retries the original journal',async()=>{
 process.env.CRM_TASK_RECURRENCE_ENABLED='true';const parent=await crm.createTask(manager,'lead',form({recurrence:'daily'}));failParent=true;
 await assert.rejects(()=>crm.changeTask(manager,parent.$id,'complete','1','Synthetic completion'),error=>error instanceof crm.UnconfirmedMutation);
 assert.equal(stores.tasks.get(parent.$id).status,'Open');const child=[...stores.tasks.values()].find(row=>row.$id!==parent.$id);assert.equal(child.status,'Pending recurrence');
 await assert.rejects(()=>crm.recoverRecurringTask(manager,parent.$id,1),rejects(409));
 failParent=false;await crm.changeTask(manager,parent.$id,'complete','1','Synthetic completion');assert.equal(stores.tasks.size,2);assert.equal(child.status,'Open');
});
test('snooze keeps recurrence anchor and cancellation creates no successor',async()=>{
 process.env.CRM_TASK_RECURRENCE_ENABLED='true';const parent=await crm.createTask(manager,'lead',form({recurrence:'monthly'}));
 const snoozed=await crm.changeTask(manager,parent.$id,'snooze','1','Synthetic postpone','1d');assert.equal(snoozed.recurrenceAnchor,parent.recurrenceAnchor);
 await crm.changeTask(manager,parent.$id,'cancel','2','Synthetic stop');assert.equal(stores.tasks.size,1);assert.equal(stores.tasks.get(parent.$id).status,'Cancelled');
});
test('recovery rejects disabled feature, closed lead and revoked management',async()=>{
 process.env.CRM_TASK_RECURRENCE_ENABLED='true';const parent=await crm.createTask(manager,'lead',form({recurrence:'daily'}));failActivation=true;
 await assert.rejects(()=>crm.changeTask(manager,parent.$id,'complete','1','Synthetic completion'));failActivation=false;
 delete process.env.CRM_TASK_RECURRENCE_ENABLED;await assert.rejects(()=>crm.recoverRecurringTask(manager,parent.$id,2),rejects(503));process.env.CRM_TASK_RECURRENCE_ENABLED='true';
 stores.leads.get('lead').stage='Lost';await assert.rejects(()=>crm.recoverRecurringTask(manager,parent.$id,2),rejects(409));stores.leads.get('lead').stage='New';
 stores.staff.get('manager').active=false;await assert.rejects(()=>crm.recoverRecurringTask(manager,parent.$id,2),rejects(403));
});

test('completion rejects inactive assignee and concurrent requests activate one child',async()=>{
 process.env.CRM_TASK_RECURRENCE_ENABLED='true';const parent=await crm.createTask(manager,'lead',form({recurrence:'weekly'}));
 stores.staff.get('counselor').active=false;await assert.rejects(()=>crm.changeTask(manager,parent.$id,'complete','1','Synthetic completion'),rejects(403));assert.equal(stores.tasks.size,1);stores.staff.get('counselor').active=true;
 const attempts=await Promise.allSettled([crm.changeTask(manager,parent.$id,'complete','1','Synthetic completion'),crm.changeTask(manager,parent.$id,'complete','1','Synthetic completion')]);
 assert.equal(attempts.filter(row=>row.status==='fulfilled').length,1);assert.equal(stores.tasks.size,2);
});
test('journal finish outage recovers without reactivating or reopening the child',async()=>{
 process.env.CRM_TASK_RECURRENCE_ENABLED='true';const parent=await crm.createTask(manager,'lead',form({recurrence:'daily'}));failFinish=true;
 await assert.rejects(()=>crm.changeTask(manager,parent.$id,'complete','1','Synthetic completion'),error=>error instanceof crm.UnconfirmedMutation);
 const saved=stores.tasks.get(parent.$id),child=stores.tasks.get(saved.recurrenceNext);assert.equal(saved.status,'Completed');assert.equal(child.status,'Open');assert.equal(child.version,2);
 failFinish=false;await crm.recoverRecurringTask(manager,parent.$id,2);assert.equal(child.version,2);assert.equal(stores.tasks.size,2);assert.equal(stores.activities.get(child.$id).event,'Recurring follow-up completed');
});

test('missing schema fails without task creation and identical request can resume after setup',async()=>{
 process.env.CRM_TASK_RECURRENCE_ENABLED='true';missingRecurrenceSchema=true;
 await assert.rejects(()=>crm.createTask(manager,'lead',form({recurrence:'daily'})));assert.equal(stores.tasks.size,0);assert.equal(stores.activities.size,1);
 missingRecurrenceSchema=false;await crm.createTask(manager,'lead',form({recurrence:'daily'}));assert.equal(stores.tasks.size,1);assert.equal(stores.activities.size,1);
});
test('journal and pending-child outages keep the parent open and resume one durable request',async()=>{
 process.env.CRM_TASK_RECURRENCE_ENABLED='true';const parent=await crm.createTask(manager,'lead',form({recurrence:'daily'}));failRecurrenceJournal=true;
 await assert.rejects(()=>crm.changeTask(manager,parent.$id,'complete','1','Synthetic completion'));assert.equal(stores.tasks.size,1);assert.equal(stores.tasks.get(parent.$id).status,'Open');
 failRecurrenceJournal=false;failCreate=true;await assert.rejects(()=>crm.changeTask(manager,parent.$id,'complete','1','Synthetic completion'));assert.equal(stores.tasks.size,1);assert.equal(stores.tasks.get(parent.$id).status,'Open');
 failCreate=false;await crm.changeTask(manager,parent.$id,'complete','1','Synthetic completion');assert.equal(stores.tasks.size,2);
});

test('task classification is gated, validates values and binds creation retries',async()=>{
 const classification={taskType:'Call',taskPriority:'High'};
 await assert.rejects(()=>crm.createTask(manager,'lead',form(classification)),rejects(503));assert.equal(stores.tasks.size,0);
 process.env.CRM_TASK_DETAILS_ENABLED='true';
 for(const values of [{taskType:'Other',taskPriority:'High'},{taskType:'Call',taskPriority:'Low'},{taskType:'Call'}])await assert.rejects(()=>crm.createTask(manager,'lead',form(values)),rejects(400));
 const task=await crm.createTask(manager,'lead',form(classification));assert.equal(task.taskType,'Call');assert.equal(task.taskPriority,'High');assert.equal(task.completedAt,undefined);
 assert.equal((await crm.createTask(manager,'lead',form(classification))).$id,task.$id);assert.equal(stores.tasks.size,1);
 await assert.rejects(()=>crm.createTask(manager,'lead',form({...classification,taskPriority:'Urgent'})),rejects(409));await assert.rejects(()=>crm.createTask(manager,'lead',form()),rejects(409));
});
test('classification edits preserve schedule and recurrence, version/audit changes and reject closed or stale edits',async()=>{
 process.env.CRM_TASK_DETAILS_ENABLED=process.env.CRM_TASK_RECURRENCE_ENABLED='true';const task=await crm.createTask(manager,'lead',form({recurrence:'monthly',taskType:'Call',taskPriority:'Normal'}));
 const updated=await crm.changeTask(manager,task.$id,'classify','1','Synthetic task triage','',{taskType:'Document request',taskPriority:'Urgent'});
 assert.equal(updated.taskType,'Document request');assert.equal(updated.taskPriority,'Urgent');assert.equal(updated.version,2);assert.equal(updated.dueAt,task.dueAt);assert.equal(updated.recurrenceAnchor,task.recurrenceAnchor);assert.equal(updated.status,'Open');
 assert.ok([...stores.activities.values()].some(row=>row.event==='Follow-up classification changed'));
 await assert.rejects(()=>crm.changeTask(manager,task.$id,'classify','1','Stale','',{taskType:'Call',taskPriority:'High'}),rejects(409));
 await crm.changeTask(manager,task.$id,'cancel','2','Synthetic stop');await assert.rejects(()=>crm.changeTask(manager,task.$id,'classify','3','Closed','',{taskType:'Call',taskPriority:'High'}),rejects(409));
});
test('recurrence preserves classification and freezes server completion time through parent write retry',async()=>{
 process.env.CRM_TASK_DETAILS_ENABLED=process.env.CRM_TASK_RECURRENCE_ENABLED='true';const task=await crm.createTask(manager,'lead',form({recurrence:'daily',taskType:'Email',taskPriority:'High'}));failParent=true;
 await assert.rejects(()=>crm.changeTask(manager,task.$id,'complete','1','Synthetic completion'));
 const journal=[...stores.activities.values()].find(row=>row.event==='Recurring completion requested'),requestedAt=JSON.parse(journal.details).requestedAt;
 failParent=false;losePatchAck=true;const completed=await crm.changeTask(manager,task.$id,'complete','1','Synthetic completion');assert.equal(completed.completedAt,new Date(requestedAt).toISOString());
 const child=stores.tasks.get(completed.recurrenceNext);assert.equal(child.taskType,'Email');assert.equal(child.taskPriority,'High');assert.equal(child.completedAt,undefined);
 await assert.rejects(()=>crm.changeTask(manager,task.$id,'complete','1','Synthetic completion'),rejects(409));assert.equal(stores.tasks.get(task.$id).completedAt,completed.completedAt);
});
test('ordinary completion confirms lost acknowledgement and classification rechecks current actor',async()=>{
 process.env.CRM_TASK_DETAILS_ENABLED='true';const task=await crm.createTask(manager,'lead',form());stores.staff.get('manager').active=false;
 await assert.rejects(()=>crm.changeTask(manager,task.$id,'classify','1','Synthetic triage','',{taskType:'Call',taskPriority:'High'}),rejects(403));stores.staff.get('manager').active=true;
 losePatchAck=true;const completed=await crm.changeTask(manager,task.$id,'complete','1','Synthetic completion');assert.ok(Number.isFinite(Date.parse(completed.completedAt)));assert.equal(completed.version,2);
});

test('classification confirms lost writes and fails closed on unknown patch or audit finalization',async()=>{
 process.env.CRM_TASK_DETAILS_ENABLED='true';const task=await crm.createTask(manager,'lead',form());const metadata={taskType:'Call',taskPriority:'High'};
 failTaskPatch=true;await assert.rejects(()=>crm.changeTask(manager,task.$id,'classify','1','Synthetic triage','',metadata),error=>error instanceof crm.UnconfirmedMutation);assert.equal(stores.tasks.get(task.$id).version,1);
 failTaskPatch=false;losePatchAck=true;failFinish=true;await assert.rejects(()=>crm.changeTask(manager,task.$id,'classify','1','Synthetic triage','',metadata),error=>error instanceof crm.UnconfirmedMutation);assert.equal(stores.tasks.get(task.$id).version,2);assert.equal(stores.tasks.get(task.$id).taskType,'Call');
});

test('delegation is default-off and manager-only with current recipient/lead checks',async()=>{
 const task=await crm.createTask(manager,'lead',form());stores.staff.set('delegate',{...counselor,$id:'delegate'});
 await assert.rejects(()=>delegationStore.delegateTask(manager,task.$id,1,'delegate','Synthetic delegation'),rejects(503));process.env.CRM_TASK_DELEGATION_ENABLED='true';
 await assert.rejects(()=>delegationStore.delegateTask(counselor,task.$id,1,'delegate','Synthetic delegation'),rejects(403));
 await assert.rejects(()=>delegationStore.delegateTask(manager,task.$id,1,'delegate',''),rejects(400));
 stores.staff.get('delegate').active=false;await assert.rejects(()=>delegationStore.delegateTask(manager,task.$id,1,'delegate','Synthetic delegation'),rejects(403));stores.staff.get('delegate').active=true;
 stores.leads.get('lead').stage='Lost';await assert.rejects(()=>delegationStore.delegateTask(manager,task.$id,1,'delegate','Synthetic delegation'),rejects(409));
});
test('delegation changes only task assignment, binds retries and reads back lost acknowledgements',async()=>{
 const task=await crm.createTask(manager,'lead',form());stores.staff.set('delegate',{...counselor,$id:'delegate'});process.env.CRM_TASK_DELEGATION_ENABLED='true';loseIntentAck=losePatchAck=true;
 const delegated=await delegationStore.delegateTask(manager,task.$id,1,'delegate','Synthetic delegation');assert.equal(delegated.owner,'delegate');assert.equal(delegated.delegatedFrom,'counselor');assert.equal(delegated.version,2);assert.equal(delegated.dueAt,task.dueAt);assert.equal(stores.leads.get('lead').owner,'counselor');
 const replay=await delegationStore.delegateTask(manager,task.$id,1,'delegate','Synthetic delegation');assert.equal(replay.delegatedAt,delegated.delegatedAt);assert.equal(replay.version,2);
 await assert.rejects(()=>delegationStore.delegateTask(manager,task.$id,1,'delegate','Changed reason'),rejects(409));
 const returned=await delegationStore.delegateTask(manager,task.$id,2,'counselor','Synthetic return');assert.equal(returned.owner,'counselor');assert.equal(returned.delegatedFrom,'');assert.equal(returned.delegatedAt,'');assert.equal(returned.version,3);
});
test('delegation retains unknown-write/audit failures and rejects changed ownership on retry',async()=>{
 const task=await crm.createTask(manager,'lead',form());stores.staff.set('delegate',{...counselor,$id:'delegate'});process.env.CRM_TASK_DELEGATION_ENABLED='true';failTaskPatch=true;
 await assert.rejects(()=>delegationStore.delegateTask(manager,task.$id,1,'delegate','Synthetic delegation'),error=>error instanceof crm.UnconfirmedMutation);assert.equal(stores.tasks.get(task.$id).owner,'counselor');
 failTaskPatch=false;failFinish=true;await assert.rejects(()=>delegationStore.delegateTask(manager,task.$id,1,'delegate','Synthetic delegation'),error=>error instanceof crm.UnconfirmedMutation);assert.equal(stores.tasks.get(task.$id).owner,'delegate');
 failFinish=false;stores.leads.get('lead').owner='manager';await assert.rejects(()=>delegationStore.delegateTask(manager,task.$id,1,'delegate','Synthetic delegation'),rejects(409));
});

test('delegated contact context exposes only minimum fields and never grants the lead',async()=>{
 const task=await crm.createTask(manager,'lead',form());const delegate={...counselor,$id:'delegate'};stores.staff.set('delegate',delegate);Object.assign(stores.leads.get('lead'),{name:'Synthetic contact',email:'contact@example.invalid',phone:'+441234000000',country:'Italy',details:'Synthetic private enquiry',contactGroup:'synthetic-group'});process.env.CRM_TASK_DELEGATION_ENABLED='true';
 await delegationStore.delegateTask(manager,task.$id,1,'delegate','Synthetic delegation');
 const context=await delegationStore.taskContactContext(delegate,task.$id);assert.deepEqual(context,{taskId:task.$id,version:2,enquiryAvailable:false,contact:{name:'Synthetic contact',email:'contact@example.invalid',phone:'+441234000000',country:'Italy'}});
 assert.equal((await delegationStore.taskContactContext(manager,task.$id)).enquiryAvailable,true);
 await assert.rejects(()=>crm.leadFor(delegate,'lead'),rejects(403));assert.doesNotMatch(JSON.stringify(context),/details|contactGroup|owner|synthetic-group/);
 stores.tasks.get(task.$id).status='Completed';await assert.rejects(()=>delegationStore.taskContactContext(delegate,task.$id),rejects(403));stores.tasks.get(task.$id).status='Pending recurrence';await assert.rejects(()=>delegationStore.taskContactContext(delegate,task.$id),rejects(404));stores.tasks.get(task.$id).status='Open';
 stores.staff.get('delegate').active=false;await assert.rejects(()=>delegationStore.taskContactContext(delegate,task.$id),rejects(403));
});

test('current delegate can classify and complete recurrence without lead access and successor retains grant',async()=>{
 process.env.CRM_TASK_DELEGATION_ENABLED=process.env.CRM_TASK_RECURRENCE_ENABLED=process.env.CRM_TASK_DETAILS_ENABLED='true';const delegate={...counselor,$id:'delegate'};stores.staff.set('delegate',delegate);
 const task=await crm.createTask(manager,'lead',form({recurrence:'daily'}));await delegationStore.delegateTask(manager,task.$id,1,'delegate','Synthetic delegation');
 const classified=await crm.changeTask(delegate,task.$id,'classify','2','Synthetic triage','',{taskType:'Call',taskPriority:'High'});assert.equal(classified.version,3);assert.equal(classified.owner,'delegate');
 const completed=await crm.changeTask(delegate,task.$id,'complete','3','Synthetic completed call');assert.equal(completed.status,'Completed');const child=stores.tasks.get(completed.recurrenceNext);assert.equal(child.owner,'delegate');assert.equal(child.delegatedFrom,'counselor');assert.equal(child.taskType,'Call');assert.equal(child.status,'Open');
 await assert.rejects(()=>crm.followUpFor(delegate,task.$id),rejects(403));assert.equal((await crm.followUpFor(delegate,child.$id)).$id,child.$id);await assert.rejects(()=>crm.leadFor(delegate,'lead'),rejects(403));
});

test('concurrent delegation requests cannot assign the same version to two people',async()=>{
 const task=await crm.createTask(manager,'lead',form());for(const id of ['delegate-one','delegate-two'])stores.staff.set(id,{...counselor,$id:id});process.env.CRM_TASK_DELEGATION_ENABLED='true';
 const attempts=await Promise.allSettled(['delegate-one','delegate-two'].map(id=>delegationStore.delegateTask(manager,task.$id,1,id,'Synthetic delegation')));assert.equal(attempts.filter(row=>row.status==='fulfilled').length,1);assert.equal(stores.tasks.get(task.$id).version,2);assert.equal(stores.tasks.size,1);
});

test('reminder settings creation binds canonical retries and recurring successors',async()=>{
 await assert.rejects(()=>crm.createTask(manager,'lead',form({reminderOffsets:'0,60'})),rejects(503));
 process.env.CRM_TASK_REMINDER_OFFSETS_ENABLED='true';process.env.CRM_TASK_RECURRENCE_ENABLED='true';
 await assert.rejects(()=>crm.createTask(manager,'lead',form({reminderOffsets:'60'})),rejects(400));
 const parent=await crm.createTask(manager,'lead',form({reminderOffsets:'1440,0,60',recurrence:'daily'}));assert.equal(parent.reminderOffsets,'0,60,1440');
 assert.equal((await crm.createTask(manager,'lead',form({reminderOffsets:'0,60,1440',recurrence:'daily'}))).$id,parent.$id);
 await assert.rejects(()=>crm.createTask(manager,'lead',form({reminderOffsets:'0',recurrence:'daily'})),rejects(409));
 await crm.changeTask(manager,parent.$id,'complete','1','Synthetic completion');
 assert.equal([...stores.tasks.values()].find(row=>row.recurrenceParent===parent.$id).reminderOffsets,'0,60,1440');
});
test('reminder setting edits require reason/version/current identity and read back ambiguous writes',async()=>{
 const task=await crm.createTask(manager,'lead',form());
 await assert.rejects(()=>crm.changeTask(manager,task.$id,'reminders','1','Reason','',undefined,'0,60'),rejects(503));
 process.env.CRM_TASK_REMINDER_OFFSETS_ENABLED='true';
 for(const [reason,value] of [['','0'],['Reason','60'],['Reason','0,0']])await assert.rejects(()=>crm.changeTask(manager,task.$id,'reminders','1',reason,'',undefined,value),rejects(400));
 losePatchAck=true;const changed=await crm.changeTask(manager,task.$id,'reminders','1','Synthetic reminder preference','',undefined,'60,0');assert.equal(changed.reminderOffsets,'0,60');assert.equal(changed.version,2);assert.equal(changed.dueAt,task.dueAt);
 await assert.rejects(()=>crm.changeTask(manager,task.$id,'reminders','1','Stale','',undefined,'0'),rejects(409));
 assert.ok([...stores.activities.values()].some(row=>row.event==='Follow-up reminder times changed'));
});

test('unknown reminder setting and audit writes retain reconciliation locks',async()=>{
 process.env.CRM_TASK_REMINDER_OFFSETS_ENABLED='true';const task=await crm.createTask(manager,'lead',form());failTaskPatch=true;
 await assert.rejects(()=>crm.changeTask(manager,task.$id,'reminders','1','Synthetic preference','',undefined,'0,60'),error=>error instanceof crm.UnconfirmedMutation);
 assert.equal(stores.tasks.get(task.$id).version,1);
});
