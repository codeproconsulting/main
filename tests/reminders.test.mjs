import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {remindDueTasks,reminderId} from '../scripts/remind-tasks.mjs';
import {runReminderLoop} from '../scripts/reminder-runner.mjs';
const now='2030-01-01T12:00:00.000Z';
const hash=key=>createHash('sha256').update(key).digest('hex').slice(0,32);
const task=(id='task-one',changes={})=>({$id:id,leadId:'lead-one',owner:'counselor-one',status:'Open',title:'Synthetic follow-up',dueAt:'2030-01-01T11:00:00.000Z',version:1,...changes});
function fixture(tasks=[task()]){
 const stores={first_response_progress:new Map(),activities:new Map(),cases:new Map(),appointments:new Map(),tasks:new Map(tasks.map(row=>[row.$id,row])),leads:new Map([['lead-one',{$id:'lead-one',owner:'counselor-one',stage:'New'}]]),staff:new Map([['counselor-one',{$id:'counselor-one',role:'counselor',active:true}]]),notifications:new Map(),locks:new Map(),worker_health:new Map()},calls=[],errors=[];
 let lateProgress,progressFailure='',pauseLeadUpdate,pauseStaffUpdate,pauseNotification, beforeNotification=false,afterNotification=false,afterList=null,failQuery=false,failHealth=false,releaseFailure=false,signal,escalationFailure='',reviewFailure='',failRoster=false;
 const failure=status=>Object.assign(new Error('Synthetic failure'),{status});
 const api=async(path,method='GET',payload)=>{
  const url=new URL(path,'http://localhost'),[,collection,id]=url.pathname.match(/\/collections\/(\w+)\/documents(?:\/([^/]+))?$/)||[],store=stores[collection];if(!store)throw new Error('Unexpected collection');calls.push({collection,id,method});
  if(collection==='worker_health'&&failHealth)throw failure(503);
  if(method==='GET'&&collection==='leads'&&!id){const queries=url.searchParams.getAll('queries[]').map(JSON.parse),cursor=queries.find(q=>q.method==='cursorAfter')?.values[0]||'';return {documents:[...store.values()].filter(row=>['New','Attempting contact'].includes(row.stage)&&row.$id>cursor).sort((a,b)=>a.$id.localeCompare(b.$id)).slice(0,25)};}
  if(method==='GET'&&!id)return {documents:[],total:0};
  if(method==='GET'){if(!store.has(id))throw failure(404);return structuredClone(store.get(id));}
  if(method==='POST'){
   assert.deepEqual(payload.permissions,[]);if(store.has(payload.documentId))throw failure(409);
   if(collection==='notifications'&&pauseNotification){const pause=pauseNotification;pauseNotification=null;pause.enter();await pause.wait;}
   if(collection==='first_response_progress'&&progressFailure==='post-late'){progressFailure='';lateProgress=()=>store.set(payload.documentId,{$id:payload.documentId,...structuredClone(payload.data)});throw failure(503);}
   if(collection==='first_response_progress'&&progressFailure==='post-before'){progressFailure='';throw failure(503);}
   if(collection==='first_response_progress'&&progressFailure==='post-rejected'){progressFailure='';throw failure(400);}
   if(collection==='notifications'&&beforeNotification){beforeNotification=false;throw failure(503);}
   if(collection==='notifications'&&payload.data.kind==='task-escalation'&&escalationFailure==='before'){escalationFailure='';throw failure(503);}
   if(collection==='notifications'&&payload.data.kind==='case-review'&&reviewFailure==='before'){reviewFailure='';throw failure(503);}
   const row={$id:payload.documentId,...(collection==='activities'?{$createdAt:now}:{}),...structuredClone(payload.data)};store.set(row.$id,row);
   if(collection==='notifications'&&payload.data.kind==='case-review'&&reviewFailure==='after'){reviewFailure='';throw failure(503);}
   if(collection==='notifications'&&payload.data.kind==='task-escalation'&&escalationFailure==='after'){escalationFailure='';throw failure(503);}
   if(collection==='first_response_progress'&&progressFailure==='post-after'){progressFailure='';throw failure(503);}
   if(collection==='notifications'&&afterNotification){afterNotification=false;throw failure(503);}return structuredClone(row);
  }
  if(method==='PATCH'&&collection==='leads'&&pauseLeadUpdate){const pause=pauseLeadUpdate;pauseLeadUpdate=null;pause.enter();await pause.wait;}
  if(method==='PATCH'&&collection==='staff'&&pauseStaffUpdate){const pause=pauseStaffUpdate;pauseStaffUpdate=null;pause.enter();await pause.wait;}
  if(method==='PATCH'){if(!store.has(id))throw failure(404);if(collection==='first_response_progress'&&progressFailure==='patch-before'){progressFailure='';throw failure(503);}const row={...store.get(id),...structuredClone(payload.data)};store.set(id,row);if(collection==='first_response_progress'&&progressFailure==='patch-after'){progressFailure='';throw failure(503);}return structuredClone(row);}
  if(method==='DELETE'){if(releaseFailure&&collection==='locks')throw failure(503);store.delete(id);return;}
 };
 const allDocuments=async(collection,queries)=>{
  if(collection==='staff'){if(failRoster)throw failure(503);return [...stores.staff.values()].filter(row=>row.active&&['owner','admin','manager'].includes(row.role));}
  if(collection==='appointments'){
   const constraints=queries.map(JSON.parse);
   assert.ok(constraints.some(q=>q.attribute==='startsAt'&&q.method==='greaterThan'&&q.values[0]===now));
   assert.ok(constraints.some(q=>q.attribute==='startsAt'&&q.method==='lessThanEqual'&&['2030-01-01T13:00:00.000Z','2030-01-02T12:00:00.000Z'].includes(q.values[0])));
   return [...stores.appointments.values()];
  }
  if(collection==='cases'){
   assert.ok(queries.map(JSON.parse).some(q=>q.attribute==='deadline'&&q.method==='lessThanEqual'&&['2030-01-02T12:00:00.000Z','2030-01-08T12:00:00.000Z'].includes(q.values[0])));
   return [...stores.cases.values()];
  }
  assert.equal(collection,'tasks');if(failQuery)throw failure(503);assert.ok(queries.map(JSON.parse).some(q=>q.method==='equal'&&q.attribute==='status'&&q.values[0]==='Open'));
  const horizon=queries.map(JSON.parse).find(q=>q.attribute==='dueAt'&&q.method==='lessThanEqual').values[0];assert.ok([now,'2030-01-02T12:00:00.000Z'].includes(horizon));
  const rows=[...stores.tasks.values()].filter(t=>t.status==='Open'&&t.dueAt<=horizon).map(t=>structuredClone(t));if(afterList){afterList(stores);afterList=null;}return rows;
 };
 return {api,stores,calls,errors,finishLateProgress:()=>lateProgress(),failProgress:mode=>progressFailure=mode,pauseLead:value=>pauseLeadUpdate=value,pauseStaff:value=>pauseStaffUpdate=value,pauseNotice:value=>pauseNotification=value,failReview:mode=>reviewFailure=mode,failEscalation:mode=>escalationFailure=mode,failRoster:()=>failRoster=true,setSignal:value=>signal=value,run:(includeAppointments=false,includeCases=false,includeTaskEscalations=false,includeDelegatedTasks=false,enqueueStaffReminder,includeTaskOffsets=false,includeAppointmentOffsets=false,includeCaseOffsets=false,includeFirstResponse=false,firstResponseCursor,includeTeamCaseReviews=false,includeAssignedFirstContact=false,useAssignmentTime=false)=>remindDueTasks({includeTeamCaseReviews,includeAssignedFirstContact,useAssignmentTime,includeFirstResponse,firstResponseCursor,includeCaseOffsets,includeAppointmentOffsets,includeTaskOffsets,includeAppointments,includeCases,includeTaskEscalations,includeDelegatedTasks,enqueueStaffReminder,api,allDocuments,databaseId:'synthetic',now,clock:()=>now,onError:event=>errors.push(event),signal}),failBefore:()=>beforeNotification=true,loseAck:()=>afterNotification=true,afterList:fn=>afterList=fn,failQuery:()=>failQuery=true,failHealth:()=>failHealth=true,failRelease:()=>releaseFailure=true};
}
test('due task is delivered once with private metadata and remains read across retry/restart',async()=>{
 const f=fixture([task(),task('future',{dueAt:'2031-01-01T00:00:00.000Z'})]);let result=await f.run();assert.equal(result.created,1);assert.equal(f.stores.notifications.size,1);const notice=[...f.stores.notifications.values()][0];assert.equal(notice.read,false);assert.equal(notice.sourceId,'task-one');assert.equal(notice.sourceVersion,1);assert.equal(notice.recipient,'counselor-one');assert.equal(f.stores.worker_health.get('reminders').status,'healthy');notice.read=true;notice.escalationHours="";
 result=await f.run();assert.equal(result.created,0);assert.equal(result.duplicate,1);assert.equal(f.stores.notifications.get(notice.$id).read,true);assert.equal(f.stores.locks.size,0);
});
test('worker rechecks completion, cancellation, future rescheduling and deleted source after candidate query',async()=>{
 for(const change of [{status:'Completed'},{status:'Cancelled'},{dueAt:'2031-01-01T00:00:00.000Z',version:2},null]){const f=fixture();f.afterList(stores=>change?stores.tasks.set('task-one',{...stores.tasks.get('task-one'),...change}):stores.tasks.delete('task-one'));const result=await f.run();assert.equal(result.created,0);assert.equal(result.skipped,1);}
});
test('reassignment uses current lead and task owner; partial transfer does not expose a reminder',async()=>{
 for(const consistent of [true,false]){const f=fixture();f.afterList(stores=>{stores.staff.set('counselor-two',{$id:'counselor-two',role:'counselor',active:true});stores.leads.get('lead-one').owner='counselor-two';if(consistent)Object.assign(stores.tasks.get('task-one'),{owner:'counselor-two',version:2});});const result=await f.run();assert.equal(result.created,consistent?1:0);if(consistent)assert.equal([...f.stores.notifications.values()][0].recipient,'counselor-two');}
});
test('inactive/non-CRM assignees, closed/unassigned/deleted leads and invalid tasks are skipped',async()=>{
 const mutations=[s=>s.staff.get('counselor-one').active=false,s=>s.staff.get('counselor-one').role='editor',s=>s.staff.clear(),s=>s.leads.get('lead-one').stage='Archived',s=>s.leads.get('lead-one').owner='',s=>s.leads.clear(),s=>s.tasks.get('task-one').dueAt='',s=>s.tasks.get('task-one').version=0];
 for(const mutate of mutations){const f=fixture();f.afterList(mutate);assert.equal((await f.run()).created,0);assert.equal(f.stores.notifications.size,0);}
});
test('write failure retries on next cycle; lost acknowledgment does not duplicate the durable notice',async()=>{
 for(const mode of ['failBefore','loseAck']){const f=fixture();f[mode]();assert.equal((await f.run()).failed,1);assert.equal(f.stores.worker_health.get('reminders').status,'degraded');await f.run();assert.equal(f.stores.notifications.size,1);assert.equal(f.stores.worker_health.get('reminders').status,'healthy');assert.equal(f.stores.locks.size,0);}
});
test('failure on one task does not prevent another task from being delivered',async()=>{
 const f=fixture([task(),task('second')]);f.failBefore();const result=await f.run();assert.equal(result.failed,1);assert.equal(result.created,1);assert.equal(f.errors.length,1);assert.deepEqual(Object.keys(f.errors[0]).sort(),['id','status']);
});
test('concurrent cycles serialize through one private worker lock without flooding',async()=>{
 const f=fixture();const result=await Promise.all([f.run(),f.run()]);assert.equal(f.stores.notifications.size,1);assert.equal(result.filter(r=>r.contended).length,1);assert.equal(f.stores.locks.size,0);
});
test('crash-left global lock fails closed; controlled operator removal allows retry',async()=>{
 const f=fixture(),id=hash('worker:reminders');f.stores.locks.set(id,{$id:id,owner:'crashed',key:'worker:reminders',acquiredAt:'2020-01-01T00:00:00.000Z'});assert.equal((await f.run()).contended,true);assert.equal(f.stores.notifications.size,0);assert.equal(f.stores.locks.get(id).owner,'crashed');f.stores.locks.delete(id);assert.equal((await f.run()).created,1);
});
test('crash-left lead lock records a degraded cycle while unrelated leads can progress',async()=>{
 const f=fixture();f.stores.locks.set(hash('lead:lead-one'),{owner:'crashed'});const result=await f.run();assert.equal(result.failed,1);assert.equal(result.created,0);assert.equal(f.stores.worker_health.get('reminders').status,'degraded');assert.equal(f.errors[0].status,'lead_lock_busy');
});
test('query failure records failed health, while heartbeat failure prevents delivery',async()=>{
 const f=fixture();f.failQuery();await assert.rejects(()=>f.run());assert.equal(f.stores.worker_health.get('reminders').status,'failed');assert.equal(f.stores.locks.size,0);
 const other=fixture();other.failHealth();await assert.rejects(()=>other.run());assert.equal(other.stores.notifications.size,0);assert.equal(other.stores.locks.size,0);
});
test('dedup conflicts with mismatched recipients fail rather than suppressing an alert silently',async()=>{
 const f=fixture();f.stores.notifications.set(reminderId(task()),{$id:reminderId(task()),recipient:'other',sourceId:'task-one'});const result=await f.run();assert.equal(result.failed,1);assert.equal(result.duplicate,0);
});
test('rescheduled due tasks get a fresh key and the worker never visits publishing/cases/appointments',async()=>{
 const f=fixture();await f.run();Object.assign(f.stores.tasks.get('task-one'),{dueAt:'2030-01-01T11:30:00.000Z',version:2});await f.run();assert.equal(f.stores.notifications.size,2);assert.ok(f.calls.every(c=>!['posts','cases','appointments'].includes(c.collection)));
});
test('failed lock release preserves the lock; the next cycle cannot take it over',async()=>{
 const f=fixture();f.failRelease();await assert.rejects(()=>f.run());assert.equal((await f.run()).contended,true);assert.ok(f.stores.locks.size>0);
});
test('runner wakes immediately on shutdown and does not start another cycle',async()=>{
 const controller=new AbortController();let cycles=0;const running=runReminderLoop({cycle:async()=>{cycles++;},signal:controller.signal,interval:60000});await new Promise(resolve=>setTimeout(resolve,5));controller.abort();await running;assert.equal(cycles,1);
});
test('runner retries failures, waits for in-flight work on stop, and --once surfaces errors',async()=>{
 const controller=new AbortController();let attempts=0,errors=0;await runReminderLoop({cycle:async()=>{attempts++;if(attempts===1)throw new Error('synthetic');controller.abort();},signal:controller.signal,interval:1,onError:()=>errors++});assert.equal(attempts,2);assert.equal(errors,1);
 const stop=new AbortController();let release,finished=false;const gate=new Promise(resolve=>release=resolve),running=runReminderLoop({cycle:async()=>{await gate;finished=true;},signal:stop.signal});stop.abort();assert.equal(finished,false);release();await running;assert.equal(finished,true);
 await assert.rejects(()=>runReminderLoop({cycle:async()=>{throw new Error('synthetic');},once:true,signal:new AbortController().signal}));
});

test('worker stops between tasks and releases its cycle lock without claiming a successful full cycle',async()=>{
 const controller=new AbortController(),f=fixture();f.setSignal(controller.signal);f.afterList(()=>controller.abort());const result=await f.run();assert.equal(result.stopped,true);assert.equal(result.created,0);assert.equal(f.stores.locks.size,0);assert.equal(f.stores.worker_health.get('reminders').status,'stopped');assert.equal(f.stores.worker_health.get('reminders').lastSuccessAt,undefined);
});
test('already stopped worker performs no I/O',async()=>{const controller=new AbortController();controller.abort();const f=fixture();f.setSignal(controller.signal);assert.equal((await f.run()).stopped,true);assert.equal(f.calls.length,0);});


test('appointment reminders are opt-in, deduplicated and only delivered for current booked slots',async()=>{
 const f=fixture([]);
 const booking={$id:'booking-one',leadId:'lead-one',owner:'counselor-one',status:'Booked',version:1,title:'Synthetic booking',startsAt:'2030-01-01T13:00:00.000Z'};
 f.stores.appointments.set(booking.$id,booking);
 f.stores.appointments.set('expired',{...booking,$id:'expired',startsAt:now});
 f.stores.appointments.set('cancelled',{...booking,$id:'cancelled',status:'Cancelled'});
 assert.equal((await f.run()).created,0);
 f.loseAck();
 assert.equal((await f.run(true)).failed,1);
 assert.equal((await f.run(true)).duplicate,1);
 const notice=[...f.stores.notifications.values()][0];
 assert.equal(notice.kind,'appointment');
 assert.equal(notice.dueAt,now);
 assert.equal(notice.sourceId,booking.$id);
});


test('case reminders coexist with follow-ups and bookings and suppress closed, expired and mismatched records',async()=>{
 const f=fixture();
 const record={$id:'case-one',leadId:'lead-one',owner:'counselor-one',stage:'Visa submitted',deadline:'2030-01-02T12:00:00.000Z',version:1};
 for(const [id,change] of [['case-one',{}],['closed',{stage:'Withdrawn'}],['expired',{deadline:now}],['wrong-owner',{owner:'outside'}]]){
  f.stores.cases.set(id,{...record,...change,$id:id});
 }
 f.stores.appointments.set('booking',{$id:'booking',leadId:'lead-one',owner:'counselor-one',status:'Booked',startsAt:'2030-01-01T13:00:00.000Z',version:1,title:'Synthetic'});
 assert.equal((await f.run(true,false)).created,2);
 const next=await f.run(true,true);
 assert.equal(next.created,1);
 assert.equal(next.duplicate,2);
 assert.equal((await f.run(true,true)).duplicate,3);
 const notice=[...f.stores.notifications.values()].find(row=>row.kind==='case');
 assert.equal(notice.sourceId,'case-one');
 assert.equal(notice.dueAt,now);
});

test('escalation is default-off, targets configured management and deduplicates independently',async()=>{
 const f=fixture();f.stores.staff.set('manager',{$id:'manager',role:'manager',active:true,overdueHours:'1'});f.stores.staff.set('unconfigured',{$id:'unconfigured',role:'admin',active:true});f.stores.staff.set('scoped',{$id:'scoped',role:'manager',active:true,managerScope:'team',overdueHours:'1'});
 await f.run();assert.equal(f.stores.notifications.size,1);
 let result=await f.run(false,false,true);assert.equal(result.created,1);assert.equal(f.stores.notifications.size,2);
 const escalation=[...f.stores.notifications.values()].find(row=>row.kind==='task-escalation');assert.equal(escalation.recipient,'manager');assert.equal(escalation.escalationHours,'1');escalation.read=true;
 result=await f.run(false,false,true);assert.equal(result.created,0);assert.equal(result.duplicate,2);assert.equal(f.stores.notifications.get(escalation.$id).read,true);
});
test('escalation revalidates role, setting and staff lock after candidate discovery',async()=>{
 for(const change of [{active:false},{overdueHours:'0'},{overdueHours:'2'},{revocationPending:'pending'},{managerScope:'team'},{role:'editor'}]){
  const f=fixture();f.stores.staff.set('manager',{$id:'manager',active:true,role:'manager',overdueHours:'1'});f.afterList(stores=>Object.assign(stores.staff.get('manager'),change));
  await f.run(false,false,true);assert.equal(f.stores.notifications.size,1);
 }
 const f=fixture();f.stores.staff.set('manager',{$id:'manager',active:true,role:'manager',overdueHours:'1'});f.stores.locks.set(hash('staff:access'),{owner:'synthetic-owner'});
 assert.equal((await f.run(false,false,true)).failed,1);assert.equal(f.stores.notifications.size,1);assert.equal(f.stores.locks.get(hash('staff:access')).owner,'synthetic-owner');
});
test('escalation threshold and identity follow current task version and ownership',async()=>{
 const f=fixture();f.stores.staff.set('manager',{$id:'manager',active:true,role:'admin',overdueHours:'2'});await f.run(false,false,true);assert.equal(f.stores.notifications.size,1);
 f.stores.staff.get('manager').overdueHours='1';await f.run(false,false,true);assert.equal(f.stores.notifications.size,2);
 f.stores.tasks.get('task-one').version=2;await f.run(false,false,true);assert.equal(f.stores.notifications.size,4);
 f.stores.tasks.get('task-one').status='Pending recurrence';assert.equal((await f.run(false,false,true)).created,0);
});

test('escalation writes recover from lost replies without blocking other recipients or assignee notices',async()=>{
 for(const mode of ['before','after']){
  const f=fixture();for(const id of ['first-manager','second-manager'])f.stores.staff.set(id,{$id:id,active:true,role:'manager',overdueHours:'1'});
  f.failEscalation(mode);assert.equal((await f.run(false,false,true)).failed,1);assert.ok([...f.stores.notifications.values()].some(row=>row.recipient==='second-manager'));await f.run(false,false,true);assert.equal(f.stores.notifications.size,3);
 }
 const f=fixture();f.failRoster();const result=await f.run(false,false,true);assert.equal(result.created,1);assert.equal(result.failed,1);assert.equal(f.stores.worker_health.get('reminders').status,'degraded');
});

test('delegated reminders target only the current assignee and never enqueue provider email',async()=>{
 const delegated=task('delegated',{owner:'delegate',version:2,delegatedFrom:'counselor-one',delegatedTeam:'',delegatedBy:'manager',delegatedAt:'2030-01-01T10:00Z'});
 const f=fixture([delegated]);f.stores.staff.set('delegate',{$id:'delegate',role:'counselor',active:true});let emails=0;
 assert.equal((await f.run()).created,0);assert.equal((await f.run(false,false,false,true,async()=>emails++)).created,1);assert.equal(emails,0);
 const notice=[...f.stores.notifications.values()][0];assert.equal(notice.recipient,'delegate');assert.match(notice.body,/follow-up/);
 await f.run(false,false,false,true);assert.equal(f.stores.notifications.size,1);
 f.stores.staff.get('delegate').revocationPending='pending';assert.equal((await f.run(false,false,false,true)).created,0);
 f.stores.staff.get('delegate').revocationPending='';f.stores.leads.get('lead-one').owner='other';assert.equal((await f.run(false,false,false,true)).created,0);
});

test('advance task notices use bounded horizon and distinct idempotent identities without provider sends',async()=>{
 const upcoming=task('upcoming',{dueAt:'2030-01-01T13:00:00.000Z',reminderOffsets:'0,60,1440'}),f=fixture([upcoming]);let sends=0;
 const run=()=>f.run(false,false,false,false,()=>{sends++;},true);
 let result=await run();assert.equal(result.created,2);assert.equal(sends,0);
 const rows=[...f.stores.notifications.values()];assert.deepEqual(rows.map(row=>row.reminderOffset).sort(),['1440','60']);assert.ok(rows.every(row=>row.dueAt===upcoming.dueAt&&row.title.startsWith('Upcoming follow-up:')));assert.notEqual(reminderId(upcoming,60),reminderId(upcoming,1440));
 result=await run();assert.equal(result.created,0);assert.equal(result.duplicate,2);
 f.stores.tasks.get('upcoming').reminderOffsets='0';result=await run();assert.equal(result.created,0);
});
test('advance scans revalidate current task and do not create missed advance notices for overdue work',async()=>{
 for(const changes of [{status:'Completed'},{reminderOffsets:'0'},{dueAt:'2030-01-03T00:00:00.000Z',version:2}]){
 const f=fixture([task('upcoming',{dueAt:'2030-01-01T13:00:00.000Z',reminderOffsets:'0,60,1440'})]);f.afterList(stores=>Object.assign(stores.tasks.get('upcoming'),changes));assert.equal((await f.run(false,false,false,false,undefined,true)).created,0);
 }
 const f=fixture([task('overdue',{reminderOffsets:'0,60,1440'})]);assert.equal((await f.run(false,false,false,false,undefined,true)).created,1);assert.equal([...f.stores.notifications.values()][0].reminderOffset,undefined);
});

test('appointment offsets scan one day and deduplicate separately while preserving legacy hour identity',async()=>{
 const f=fixture([]);const appointment={$id:'meeting',leadId:'lead-one',owner:'counselor-one',status:'Booked',title:'Synthetic meeting',startsAt:'2030-01-01T13:00:00.000Z',version:1,reminderOffsets:'60,1440'};f.stores.appointments.set('meeting',appointment);let sends=0;
 const run=()=>f.run(true,false,false,false,()=>{sends++;},false,true);
 assert.equal((await run()).created,2);assert.equal(sends,1);const notices=[...f.stores.notifications.values()];assert.equal(notices.filter(row=>row.reminderOffset==='1440').length,1);
 assert.ok(f.stores.notifications.has(hash('appointment:meeting:1:counselor-one:2030-01-01T12:00:00.000Z')));
 assert.equal((await run()).duplicate,2);appointment.reminderOffsets='60';assert.equal((await run()).duplicate,1);
});

test('case deadlines notify only the nominated active manager at selected offsets without provider sends',async()=>{
 const f=fixture([]),record={$id:'case',leadId:'lead-one',owner:'counselor-one',stage:'Submitted',deadline:'2030-01-08T12:00:00.000Z',version:1,reminderOffsets:'1440,4320,10080',reminderReviewer:'manager'};f.stores.cases.set('case',record);f.stores.staff.set('manager',{$id:'manager',active:true,role:'manager'});f.stores.staff.set('other-manager',{$id:'other-manager',active:true,role:'manager'});let sends=0;
 const run=()=>f.run(false,true,false,false,()=>{sends++;},false,false,true);
 assert.equal((await run()).created,2);assert.equal(sends,0);const notices=[...f.stores.notifications.values()];assert.equal(notices.filter(row=>row.kind==='case-review'&&row.recipient==='manager').length,1);assert.ok(notices.every(row=>row.recipient!=='other-manager'));assert.equal((await run()).duplicate,2);
 f.stores.staff.get('manager').revocationPending='pending';assert.equal((await run()).duplicate,1);f.stores.staff.get('manager').revocationPending='';f.stores.staff.get('manager').managerScope='team';assert.equal((await run()).duplicate,1);
 record.reminderOffsets='1440';assert.equal((await run()).duplicate,0);
});

test('case review failures remain isolated from owner delivery and retry without duplicate notices',async()=>{
 for(const mode of ['before','after']){
 const f=fixture([]);f.stores.cases.set('case',{$id:'case',leadId:'lead-one',owner:'counselor-one',stage:'Submitted',deadline:'2030-01-02T12:00:00.000Z',version:1,reminderOffsets:'1440',reminderReviewer:'manager'});f.stores.staff.set('manager',{$id:'manager',active:true,role:'manager'});f.failReview(mode);let enqueues=0;
 const run=()=>f.run(false,true,false,false,()=>{enqueues++;},false,false,true);
 assert.equal((await run()).failed,1);assert.equal(enqueues,1);assert.equal([...f.stores.notifications.values()].filter(row=>row.kind==='case').length,1);assert.equal((await run()).failed,0);assert.equal(f.stores.notifications.size,2);
 }
});

test('moving an application causes a new reminder for the retained enquiry and version',async()=>{
 const f=fixture([]);f.stores.leads.set('retained',{$id:'retained',owner:'counselor-one',stage:'New'});
 f.stores.cases.set('case-one',{$id:'case-one',leadId:'lead-one',owner:'counselor-one',stage:'Visa submitted',deadline:'2030-01-02T12:00:00.000Z',version:1});
 assert.equal((await f.run(false,true)).created,1);
 Object.assign(f.stores.cases.get('case-one'),{leadId:'retained',version:2});
 assert.equal((await f.run(false,true)).created,1);
 const notices=[...f.stores.notifications.values()].filter(row=>row.kind==='case');
 assert.deepEqual(notices.map(({entityId,sourceVersion})=>({entityId,sourceVersion})),[{entityId:'lead-one',sourceVersion:1},{entityId:'retained',sourceVersion:2}]);
 assert.equal((await f.run(false,true)).duplicate,1);
});

test('moving an appointment creates a new versioned reminder for the retained enquiry',async()=>{
 const f=fixture([]);f.stores.leads.set('retained',{$id:'retained',owner:'counselor-one',stage:'New'});
 f.stores.appointments.set('booking',{$id:'booking',leadId:'lead-one',owner:'counselor-one',status:'Booked',startsAt:'2030-01-01T13:00:00.000Z',version:1,title:'Synthetic'});
 assert.equal((await f.run(true)).created,1);Object.assign(f.stores.appointments.get('booking'),{leadId:'retained',version:2});assert.equal((await f.run(true)).created,1);
 assert.deepEqual([...f.stores.notifications.values()].map(({entityId,sourceVersion})=>({entityId,sourceVersion})),[{entityId:'lead-one',sourceVersion:1},{entityId:'retained',sourceVersion:2}]);assert.equal((await f.run(true)).duplicate,1);
});


test('unassigned first-response worker sends one private current manager notice and resumes after retry',async()=>{
 const f=fixture([]),policy=JSON.stringify({timezone:'Asia/Karachi',days:[2],startMinute:540,endMinute:1020,targetMinutes:60});
 f.stores.leads.set('unassigned',{$id:'unassigned',$createdAt:'2030-01-01T04:00:00.000Z',owner:'',stage:'New',version:1});f.stores.staff.set('manager',{$id:'manager',role:'manager',active:true,firstResponsePolicy:policy});f.stores.staff.set('restricted',{$id:'restricted',role:'manager',active:true,managerScope:'team',firstResponsePolicy:policy});
 let result=await f.run(false,false,false,false,undefined,false,false,false,true);assert.equal(result.created,1);assert.equal(f.stores.notifications.size,1);assert.equal([...f.stores.notifications.values()][0].recipient,'manager');
 result=await f.run(false,false,false,false,undefined,false,false,false,true);assert.equal(result.duplicate,1);assert.equal(f.stores.notifications.size,1);assert.equal(f.stores.locks.size,0);
 f.stores.leads.get('unassigned').owner='counselor-one';result=await f.run(false,false,false,false,undefined,false,false,false,true);assert.equal(result.created,0);
});
test('first-response worker pages more than 25 enquiries and restarts at the beginning',async()=>{
 const f=fixture([]),policy=JSON.stringify({timezone:'Asia/Karachi',days:[2],startMinute:540,endMinute:1020,targetMinutes:60});f.stores.leads.clear();f.stores.staff.set('manager',{$id:'manager',role:'manager',active:true,firstResponsePolicy:policy});for(let i=0;i<26;i++){const id='lead-'+String(i).padStart(2,'0');f.stores.leads.set(id,{$id:id,$createdAt:'2030-01-01T04:00:00.000Z',owner:'',stage:'New',version:1});}
 const run=cursor=>f.run(false,false,false,false,undefined,false,false,false,true,cursor);let page=await run();assert.equal(page.created,25);assert.equal(page.firstResponseCursor,'lead-24');page=await run(page.firstResponseCursor);assert.equal(page.created,1);assert.equal(page.firstResponseCursor,undefined);page=await run();assert.equal(page.duplicate,25);assert.equal(f.stores.notifications.size,26);
});
test('first-response worker rechecks changes and retries failed notice writes without duplication',async()=>{
 for(const mode of ['assigned','staff-lock','failBefore','loseAck']){const f=fixture([]),policy=JSON.stringify({timezone:'Asia/Karachi',days:[2],startMinute:540,endMinute:1020,targetMinutes:60});f.stores.leads.clear();f.stores.leads.set('lead',{$id:'lead',$createdAt:'2030-01-01T04:00:00.000Z',owner:'',stage:'New',version:1});f.stores.staff.set('manager',{$id:'manager',role:'manager',active:true,firstResponsePolicy:policy});
 const run=()=>f.run(false,false,false,false,undefined,false,false,false,true);
 if(mode==='assigned')f.afterList(stores=>stores.leads.get('lead').owner='counselor-one');else if(mode==='staff-lock')f.stores.locks.set(hash('staff:access'),{owner:'busy'});else f[mode]();
 const result=await run();if(mode==='assigned'){assert.equal(result.created,0);continue;}assert.equal(result.failed,1);if(mode==='staff-lock')f.stores.locks.delete(hash('staff:access'));await run();assert.equal(f.stores.notifications.size,1);assert.equal(f.stores.locks.size,0);
 }
});
test('first-response worker persists bounded slices beyond 400 days and resumes without duplicate notices',async()=>{
 const f=fixture([]),policy=JSON.stringify({timezone:'Asia/Karachi',days:[0],startMinute:540,endMinute:541,targetMinutes:60});f.stores.leads.clear();f.stores.leads.set('old',{$id:'old',$createdAt:'2028-01-01T00:00:00.000Z',owner:'',stage:'New',version:1});f.stores.staff.set('manager',{$id:'manager',role:'manager',active:true,firstResponsePolicy:policy});
 const run=()=>f.run(false,false,false,false,undefined,false,false,false,true);let result=await run();assert.equal(result.failed,0);assert.equal(f.stores.notifications.size,0);assert.equal(f.stores.first_response_progress.size,1);
 let previous=Date.parse([...f.stores.first_response_progress.values()][0].through),cycles=1;while(!f.stores.notifications.size&&cycles++<30){result=await run();const current=Date.parse([...f.stores.first_response_progress.values()][0].through);assert.ok(current>=previous);previous=current;}
 assert.equal(f.stores.notifications.size,1);assert.ok(cycles>13);assert.equal([...f.stores.first_response_progress.values()][0].reached,true);assert.equal((await run()).duplicate,1);
});



test('first-response worker holds the shared lead and staff locks against concurrent edits',async()=>{
 const {createServer}=await import('vite'),{fileURLToPath}=await import('node:url'),root=fileURLToPath(new URL('../',import.meta.url)),vite=await createServer({configFile:false,root,resolve:{alias:{'~':root+'app'}},server:{middlewareMode:true,hmr:false,ws:false},logLevel:'error'}),crm=await vite.ssrLoadModule('/app/admin/crm.server.ts');
 const f=fixture([]),policy=JSON.stringify({timezone:'Asia/Karachi',days:[2],startMinute:540,endMinute:1020,targetMinutes:60}),oldFetch=globalThis.fetch,oldEnv={...process.env};f.stores.leads.clear();f.stores.leads.set('lead',{$id:'lead',$createdAt:'2030-01-01T04:00:00.000Z',owner:'',stage:'New',version:1});f.stores.staff.set('manager',{$id:'manager',role:'manager',active:true,firstResponsePolicy:policy});
 Object.assign(process.env,{NODE_ENV:'production',APPWRITE_ENDPOINT:'http://127.0.0.1/v1',APPWRITE_PROJECT_ID:'synthetic',APPWRITE_DATABASE_ID:'synthetic',APPWRITE_API_KEY:'synthetic'});globalThis.fetch=async(input,options={})=>{try{const data=await f.api(new URL(input).pathname,options.method||'GET',options.body?JSON.parse(options.body):undefined);return data===undefined?new Response(null,{status:204}):Response.json(data);}catch(error){return Response.json({}, {status:error.status||500});}};
 let resume,entered;const wait=new Promise(resolve=>resume=resolve),hit=new Promise(resolve=>entered=resolve);f.pauseNotice({wait,enter:entered});
 try{const worker=f.run(false,false,false,false,undefined,false,false,false,true);await hit;
  for(const key of ['lead:lead','staff:access'])await assert.rejects(()=>crm.serialized(key,async()=>{}),error=>error.status===409);
  const settings=await vite.ssrLoadModule('/app/admin/first-response-settings.server.ts'),manager=f.stores.staff.get('manager'),leadForm=new FormData(),policyForm=new FormData();
  for(const [key,value] of Object.entries({version:'1',stage:'New',priority:'Normal',owner:'counselor-one',reason:'Synthetic reassignment'}))leadForm.set(key,value);
  for(const [key,value] of Object.entries({recipient:'manager',policy:'',expectedPolicy:policy}))policyForm.set(key,value);
  process.env.CRM_FIRST_RESPONSE_ESCALATION_ENABLED='true';
  await assert.rejects(()=>crm.updateLead(manager,'lead',leadForm),error=>error.status===409);
  await assert.rejects(()=>settings.saveFirstResponsePolicy(manager,policyForm),error=>error.status===409);
  resume();assert.equal((await worker).created,1);let releaseEdit,enteredEdit;const editWait=new Promise(resolve=>releaseEdit=resolve),editHit=new Promise(resolve=>enteredEdit=resolve);const edit=crm.serialized('lead:lead',async()=>{enteredEdit();await editWait;f.stores.leads.get('lead').owner='counselor-one';});await editHit;assert.equal((await f.run(false,false,false,false,undefined,false,false,false,true)).failed,1);releaseEdit();await edit;assert.equal((await f.run(false,false,false,false,undefined,false,false,false,true)).created,0);assert.equal(f.stores.leads.get('lead').owner,'counselor-one');assert.equal(f.stores.locks.size,0);
 }finally{resume();globalThis.fetch=oldFetch;for(const key of Object.keys(process.env))if(!(key in oldEnv))delete process.env[key];Object.assign(process.env,oldEnv);await vite.close();}
});


test('first-response worker waits for an actual policy update and observes the new threshold',async()=>{
 const {createServer}=await import('vite'),{fileURLToPath}=await import('node:url'),root=fileURLToPath(new URL('../',import.meta.url)),vite=await createServer({configFile:false,root,resolve:{alias:{'~':root+'app'}},server:{middlewareMode:true,hmr:false,ws:false},logLevel:'error'}),settings=await vite.ssrLoadModule('/app/admin/first-response-settings.server.ts');
 const f=fixture([]),policy=JSON.stringify({timezone:'Asia/Karachi',days:[2],startMinute:540,endMinute:1020,targetMinutes:60}),next=JSON.stringify({timezone:'Asia/Karachi',days:[2],startMinute:540,endMinute:1020,targetMinutes:600}),oldFetch=globalThis.fetch,oldEnv={...process.env};f.stores.leads.clear();f.stores.leads.set('lead',{$id:'lead',$createdAt:'2030-01-01T04:00:00.000Z',owner:'',stage:'New',version:1});f.stores.staff.set('manager',{$id:'manager',role:'manager',active:true,firstResponsePolicy:policy});
 Object.assign(process.env,{NODE_ENV:'production',APPWRITE_ENDPOINT:'http://127.0.0.1/v1',APPWRITE_PROJECT_ID:'synthetic',APPWRITE_DATABASE_ID:'synthetic',APPWRITE_API_KEY:'synthetic',CRM_FIRST_RESPONSE_ESCALATION_ENABLED:'true'});globalThis.fetch=async(input,options={})=>{try{const data=await f.api(new URL(input).pathname,options.method||'GET',options.body?JSON.parse(options.body):undefined);return data===undefined?new Response(null,{status:204}):Response.json(data);}catch(error){return Response.json({}, {status:error.status||500});}};
 let resume,entered;const wait=new Promise(resolve=>resume=resolve),hit=new Promise(resolve=>entered=resolve);f.pauseStaff({wait,enter:entered});const form=new FormData();for(const [key,value] of Object.entries({recipient:'manager',policy:next,expectedPolicy:policy}))form.set(key,value);
 try{const change=settings.saveFirstResponsePolicy(f.stores.staff.get('manager'),form);await hit;const run=()=>f.run(false,false,false,false,undefined,false,false,false,true);assert.equal((await run()).failed,1);resume();await change;assert.equal((await run()).created,0);assert.equal(f.stores.notifications.size,0);assert.equal(f.stores.locks.size,0);}
 finally{resume();globalThis.fetch=oldFetch;for(const key of Object.keys(process.env))if(!(key in oldEnv))delete process.env[key];Object.assign(process.env,oldEnv);await vite.close();}
});


test('first-response worker respects an actual in-flight assignment and does not notify afterwards',async()=>{
 const {createServer}=await import('vite'),{fileURLToPath}=await import('node:url'),root=fileURLToPath(new URL('../',import.meta.url)),vite=await createServer({configFile:false,root,resolve:{alias:{'~':root+'app'}},server:{middlewareMode:true,hmr:false,ws:false},logLevel:'error'}),crm=await vite.ssrLoadModule('/app/admin/crm.server.ts');
 const f=fixture([]),policy=JSON.stringify({timezone:'Asia/Karachi',days:[2],startMinute:540,endMinute:1020,targetMinutes:60}),oldFetch=globalThis.fetch,oldEnv={...process.env};f.stores.leads.clear();f.stores.leads.set('lead',{$id:'lead',$createdAt:'2030-01-01T04:00:00.000Z',owner:'',stage:'New',priority:'Normal',nextFollowUp:'',version:1});f.stores.staff.set('manager',{$id:'manager',role:'manager',active:true,firstResponsePolicy:policy});
 Object.assign(process.env,{NODE_ENV:'production',APPWRITE_ENDPOINT:'http://127.0.0.1/v1',APPWRITE_PROJECT_ID:'synthetic',APPWRITE_DATABASE_ID:'synthetic',APPWRITE_API_KEY:'synthetic'});globalThis.fetch=async(input,options={})=>{try{const data=await f.api(new URL(input).pathname,options.method||'GET',options.body?JSON.parse(options.body):undefined);return data===undefined?new Response(null,{status:204}):Response.json(data);}catch(error){return Response.json({}, {status:error.status||500});}};
 let resume,entered;const wait=new Promise(resolve=>resume=resolve),hit=new Promise(resolve=>entered=resolve);f.pauseLead({wait,enter:entered});const form=new FormData();for(const [key,value] of Object.entries({version:'1',stage:'New',priority:'Normal',owner:'counselor-one',reason:'Synthetic assignment'}))form.set(key,value);
 try{const change=crm.updateLead(f.stores.staff.get('manager'),'lead',form);await hit;const run=()=>f.run(false,false,false,false,undefined,false,false,false,true);assert.equal((await run()).failed,1);resume();await change;assert.equal((await run()).created,0);assert.equal(f.stores.notifications.size,0);assert.equal(f.stores.locks.size,0);}
 finally{resume();globalThis.fetch=oldFetch;for(const key of Object.keys(process.env))if(!(key in oldEnv))delete process.env[key];Object.assign(process.env,oldEnv);await vite.close();}
});


test('uncertain long-schedule progress writes retain both locks until targeted reconciliation',async()=>{
 for(const mode of ['post-before','post-after','patch-before','patch-after','post-rejected']){
  const f=fixture([]),policy=JSON.stringify({timezone:'Asia/Karachi',days:[0],startMinute:540,endMinute:541,targetMinutes:60});f.stores.leads.clear();f.stores.leads.set('old',{$id:'old',$createdAt:'2028-01-01T00:00:00.000Z',owner:'',stage:'New',version:1});f.stores.staff.set('manager',{$id:'manager',role:'manager',active:true,firstResponsePolicy:policy});const run=()=>f.run(false,false,false,false,undefined,false,false,false,true);
  if(mode.startsWith('patch'))assert.equal((await run()).failed,0);f.failProgress(mode);assert.equal((await run()).failed,1);assert.equal(f.stores.notifications.size,0);
  if(mode==='post-rejected')assert.equal(f.stores.locks.size,0);else{assert.equal(f.stores.locks.size,2);assert.ok(f.stores.locks.has(hash('lead:old')));assert.ok(f.stores.locks.has(hash('staff:access')));f.stores.locks.clear();}
  assert.equal((await run()).failed,0);assert.equal(f.stores.first_response_progress.size,1);assert.equal(f.stores.locks.size,0);
 }
});


test('late progress commit cannot race a later worker before lock reconciliation',async()=>{
 const f=fixture([]),policy=JSON.stringify({timezone:'Asia/Karachi',days:[0],startMinute:540,endMinute:541,targetMinutes:60});f.stores.leads.clear();f.stores.leads.set('old',{$id:'old',$createdAt:'2028-01-01T00:00:00.000Z',owner:'',stage:'New',version:1});f.stores.staff.set('manager',{$id:'manager',role:'manager',active:true,firstResponsePolicy:policy});const run=()=>f.run(false,false,false,false,undefined,false,false,false,true);
 f.failProgress('post-late');assert.equal((await run()).failed,1);assert.equal(f.stores.first_response_progress.size,0);assert.equal((await run()).failed,1);f.finishLateProgress();assert.equal(f.stores.first_response_progress.size,1);assert.equal((await run()).failed,1);assert.equal(f.stores.locks.size,2);
 const before=[...f.stores.first_response_progress.values()][0].through;f.stores.locks.clear();assert.equal((await run()).failed,0);assert.ok(Date.parse([...f.stores.first_response_progress.values()][0].through)>Date.parse(before));assert.equal(f.stores.notifications.size,0);
});
test('changed policy and enquiry version do not reuse stale first-response progress',async()=>{
 const f=fixture([]),policy=JSON.stringify({timezone:'Asia/Karachi',days:[0],startMinute:540,endMinute:541,targetMinutes:60});f.stores.leads.clear();f.stores.leads.set('old',{$id:'old',$createdAt:'2028-01-01T00:00:00.000Z',owner:'',stage:'New',version:1});f.stores.staff.set('manager',{$id:'manager',role:'manager',active:true,firstResponsePolicy:policy});const run=()=>f.run(false,false,false,false,undefined,false,false,false,true);
 assert.equal((await run()).failed,0);const original=[...f.stores.first_response_progress.keys()][0];f.stores.staff.get('manager').firstResponsePolicy=JSON.stringify({...JSON.parse(policy),targetMinutes:61});assert.equal((await run()).failed,0);assert.equal(f.stores.first_response_progress.size,2);assert.ok(f.stores.first_response_progress.has(original));f.stores.leads.get('old').version=2;assert.equal((await run()).failed,0);assert.equal(f.stores.first_response_progress.size,3);f.stores.leads.get('old').owner='counselor-one';assert.equal((await run()).created,0);assert.equal(f.stores.notifications.size,0);
});


test('unassigned attempting-contact enquiries remain eligible until contact is recorded',async()=>{
 const f=fixture([]),policy=JSON.stringify({timezone:'Asia/Karachi',days:[2],startMinute:540,endMinute:1020,targetMinutes:60});f.stores.leads.clear();f.stores.staff.set('manager',{$id:'manager',role:'manager',active:true,firstResponsePolicy:policy});for(const [id,stage] of [['attempt','Attempting contact'],['contacted','Contacted']])f.stores.leads.set(id,{$id:id,$createdAt:'2030-01-01T04:00:00.000Z',owner:'',stage,version:1});
 const result=await f.run(false,false,false,false,undefined,false,false,false,true);assert.equal(result.created,1);assert.equal([...f.stores.notifications.values()][0].entityId,'attempt');
});
test('moving an unassigned enquiry to attempting contact refreshes its versioned notice',async()=>{
 const f=fixture([]),policy=JSON.stringify({timezone:'Asia/Karachi',days:[2],startMinute:540,endMinute:1020,targetMinutes:60});f.stores.leads.clear();const lead={$id:'lead',$createdAt:'2030-01-01T04:00:00.000Z',owner:'',stage:'New',version:1};f.stores.leads.set(lead.$id,lead);f.stores.staff.set('manager',{$id:'manager',role:'manager',active:true,firstResponsePolicy:policy});const run=()=>f.run(false,false,false,false,undefined,false,false,false,true);
 assert.equal((await run()).created,1);lead.stage='Attempting contact';lead.version=2;assert.equal((await run()).created,1);assert.deepEqual([...f.stores.notifications.values()].map(row=>row.sourceVersion),[1,2]);lead.stage='Contacted';lead.version=3;assert.equal((await run()).created,0);
});

test('one rejected first-response progress write does not block another manager',async()=>{
 const f=fixture([]),policy=JSON.stringify({timezone:'Asia/Karachi',days:[0],startMinute:540,endMinute:541,targetMinutes:60});f.stores.leads.clear();f.stores.leads.set('old',{$id:'old',$createdAt:'2028-01-01T00:00:00.000Z',owner:'',stage:'New',version:1});for(const id of ['manager-one','manager-two'])f.stores.staff.set(id,{$id:id,role:'manager',active:true,firstResponsePolicy:policy});f.failProgress('post-rejected');
 const result=await f.run(false,false,false,false,undefined,false,false,false,true);assert.equal(result.failed,1);assert.equal(f.stores.first_response_progress.size,1);assert.equal([...f.stores.first_response_progress.values()][0].recipient,'manager-two');assert.equal(f.stores.locks.size,0);
});
test('first-response worker stops between managers when shutdown is requested',async()=>{
 const f=fixture([]),policy=JSON.stringify({timezone:'Asia/Karachi',days:[2],startMinute:540,endMinute:1020,targetMinutes:60}),controller=new AbortController();f.stores.leads.clear();f.stores.leads.set('lead',{$id:'lead',$createdAt:'2030-01-01T04:00:00.000Z',owner:'',stage:'New',version:1});for(const id of ['manager-one','manager-two'])f.stores.staff.set(id,{$id:id,role:'manager',active:true,firstResponsePolicy:policy});f.setSignal(controller.signal);
 let resume,entered;const wait=new Promise(resolve=>resume=resolve),hit=new Promise(resolve=>entered=resolve);f.pauseNotice({wait,enter:entered});const pending=f.run(false,false,false,false,undefined,false,false,false,true);await hit;controller.abort();resume();const result=await pending;assert.equal(result.stopped,true);assert.equal(f.stores.notifications.size,1);assert.equal(f.stores.worker_health.get('reminders').status,'stopped');assert.equal(f.stores.locks.size,0);
});
test('first-response worker avoids reloading managers without an eligible configured policy',async()=>{
 const f=fixture([]),policy=JSON.stringify({timezone:'Asia/Karachi',days:[2],startMinute:540,endMinute:1020,targetMinutes:60});f.stores.leads.clear();f.stores.leads.set('lead',{$id:'lead',$createdAt:'2030-01-01T04:00:00.000Z',owner:'',stage:'New',version:1});for(const [id,extra] of [['enabled',{firstResponsePolicy:policy}],['disabled',{}],['malformed',{firstResponsePolicy:'invalid'}],['restricted',{firstResponsePolicy:policy,managerScope:'team'}]])f.stores.staff.set(id,{$id:id,role:'manager',active:true,...extra});
 const result=await f.run(false,false,false,false,undefined,false,false,false,true);assert.equal(result.created,1);assert.equal([...f.stores.notifications.values()][0].recipient,'enabled');const reads=f.calls.filter(call=>call.collection==='staff'&&call.method==='GET').map(call=>call.id);assert.deepEqual(reads,['enabled']);
});
test('first-response worker does not take staff lock for assigned enquiries',async()=>{
 const f=fixture([]),policy=JSON.stringify({timezone:'Asia/Karachi',days:[2],startMinute:540,endMinute:1020,targetMinutes:60});f.stores.leads.set('lead-one',{$id:'lead-one',$createdAt:'2030-01-01T04:00:00.000Z',owner:'counselor-one',stage:'New',version:1});f.stores.staff.set('manager',{$id:'manager',role:'manager',active:true,firstResponsePolicy:policy});f.stores.locks.set(hash('staff:access'),{owner:'busy'});
 const result=await f.run(false,false,false,false,undefined,false,false,false,true);assert.equal(result.failed,0);assert.equal(result.created,0);assert.equal(f.stores.locks.get(hash('staff:access')).owner,'busy');
});
test('invalid first-connected evidence degrades unassigned escalation instead of silently skipping',async()=>{
 const f=fixture([]),policy=JSON.stringify({timezone:'Asia/Karachi',days:[2],startMinute:540,endMinute:1020,targetMinutes:60});f.stores.leads.clear();f.stores.leads.set('lead',{$id:'lead',$createdAt:'2030-01-01T04:00:00.000Z',owner:'',stage:'New',version:1,firstConnectedAt:'invalid'});f.stores.staff.set('manager',{$id:'manager',role:'manager',active:true,firstResponsePolicy:policy});const result=await f.run(false,false,false,false,undefined,false,false,false,true);assert.equal(result.failed,1);assert.equal(f.errors[0].status,'invalid_connection_projection');assert.equal(f.stores.notifications.size,0);assert.equal(f.stores.locks.size,0);
});

test('worker sends team case review only for a current active matching team',async()=>{for(const scenario of ['allowed','disabled','other-team','inactive','revoked']){const f=fixture([]);f.stores.crm_teams=new Map([['team-a',{$id:'team-a',status:scenario==='inactive'?'inactive':'active'}]]);f.stores.leads.get('lead-one').teamId='team-a';f.stores.cases.set('case',{$id:'case',leadId:'lead-one',owner:'counselor-one',stage:'Submitted',deadline:'2030-01-08T12:00:00.000Z',version:1,reminderOffsets:'10080',reminderReviewer:'team-manager'});f.stores.staff.set('team-manager',{$id:'team-manager',active:true,role:'manager',managerScope:'team',teamId:scenario==='other-team'?'team-b':'team-a',...(scenario==='revoked'?{revocationPending:'yes'}:{})});if(scenario==='other-team')f.stores.crm_teams.set('team-b',{$id:'team-b',status:'active'});await f.run(false,true,false,false,undefined,false,false,true,false,undefined,scenario!=='disabled');const count=[...f.stores.notifications.values()].filter(row=>row.kind==='case-review').length;assert.equal(count,scenario==='allowed'?1:0,scenario);}});


test('assigned first-contact worker is opt-in, owner-bound, private and idempotent',async()=>{
 const f=fixture([]),policy=JSON.stringify({timezone:'Asia/Karachi',days:[2],startMinute:540,endMinute:1020,targetMinutes:60});
 f.stores.leads.set('lead-one',{$id:'lead-one',$createdAt:'2030-01-01T04:00:00.000Z',owner:'counselor-one',stage:'New',version:1});f.stores.staff.set('manager',{$id:'manager',role:'manager',active:true,firstResponsePolicy:policy});
 const run=enabled=>f.run(false,false,false,false,undefined,false,false,false,false,undefined,false,enabled);
 assert.equal((await run(false)).created,0);assert.equal((await run(true)).created,1);
 const notice=[...f.stores.notifications.values()][0];assert.equal(notice.kind,'assigned-first-contact');assert.equal(notice.assignedOwner,'counselor-one');assert.equal(notice.recipient,'manager');assert.match(notice.body,/No connected contact is recorded/);
 assert.equal((await run(true)).duplicate,1);assert.equal(f.stores.notifications.size,1);
 Object.assign(f.stores.leads.get('lead-one'),{owner:'new-owner',version:2});f.stores.staff.set('new-owner',{$id:'new-owner',role:'counselor',active:true});assert.equal((await run(true)).created,1);
 Object.assign(f.stores.leads.get('lead-one'),{firstConnectedAt:'2030-01-01T10:00:00Z',firstConnectedEvent:'event',version:3});assert.equal((await run(true)).created,0);
});
test('assigned first-contact worker skips inactive owners and retries a lost notice acknowledgement',async()=>{
 const f=fixture([]),policy=JSON.stringify({timezone:'Asia/Karachi',days:[2],startMinute:540,endMinute:1020,targetMinutes:60});f.stores.leads.set('lead-one',{$id:'lead-one',$createdAt:'2030-01-01T04:00:00.000Z',owner:'counselor-one',stage:'New',version:1});f.stores.staff.set('manager',{$id:'manager',role:'manager',active:true,firstResponsePolicy:policy});const run=()=>f.run(false,false,false,false,undefined,false,false,false,false,undefined,false,true);
 f.stores.staff.get('counselor-one').active=false;assert.equal((await run()).created,0);f.stores.staff.get('counselor-one').active=true;f.loseAck();assert.equal((await run()).failed,1);assert.equal((await run()).duplicate,1);assert.equal(f.stores.notifications.size,1);
});

test('assigned contact escalation resumes long working schedules and separates progress after reassignment',async()=>{
 const f=fixture([]),policy=JSON.stringify({timezone:'Asia/Karachi',days:[0],startMinute:540,endMinute:541,targetMinutes:60});f.stores.leads.clear();const lead={$id:'old',$createdAt:'2028-01-01T00:00:00.000Z',owner:'counselor-one',stage:'New',version:1};f.stores.leads.set('old',lead);f.stores.staff.set('manager',{$id:'manager',role:'manager',active:true,firstResponsePolicy:policy});const run=()=>f.run(false,false,false,false,undefined,false,false,false,false,undefined,false,true);
 assert.equal((await run()).failed,0);const oldId=[...f.stores.first_response_progress.keys()][0];assert.ok(oldId);f.stores.staff.set('new-owner',{$id:'new-owner',role:'counselor',active:true});lead.owner='new-owner';lead.version=2;assert.equal((await run()).failed,0);assert.equal(f.stores.first_response_progress.size,2);assert.ok(f.stores.first_response_progress.has(oldId));let cycles=2;while(!f.stores.notifications.size&&cycles++<30)assert.equal((await run()).failed,0);assert.equal(f.stores.notifications.size,1);assert.equal([...f.stores.notifications.values()][0].assignedOwner,'new-owner');assert.equal((await run()).duplicate,1);
});
test('assigned contact progress with uncertain writes retains lead and staff locks',async()=>{
 const f=fixture([]),policy=JSON.stringify({timezone:'Asia/Karachi',days:[0],startMinute:540,endMinute:541,targetMinutes:60});f.stores.leads.clear();f.stores.leads.set('old',{$id:'old',$createdAt:'2028-01-01T00:00:00.000Z',owner:'counselor-one',stage:'New',version:1});f.stores.staff.set('manager',{$id:'manager',role:'manager',active:true,firstResponsePolicy:policy});const run=()=>f.run(false,false,false,false,undefined,false,false,false,false,undefined,false,true);
 f.failProgress('post-late');assert.equal((await run()).failed,1);assert.ok(f.stores.locks.has(hash('lead:old')));assert.ok(f.stores.locks.has(hash('staff:access')));assert.equal((await run()).failed,1);f.finishLateProgress();f.stores.locks.clear();assert.equal((await run()).failed,0);assert.equal(f.stores.first_response_progress.size,1);
});

test('assigned contact worker serializes against actual contact recording and reassignment',async()=>{
 const {createServer}=await import('vite'),{fileURLToPath}=await import('node:url'),root=fileURLToPath(new URL('../',import.meta.url)),vite=await createServer({configFile:false,root,resolve:{alias:{'~':root+'app'}},server:{middlewareMode:true,hmr:false,ws:false},logLevel:'error'}),crm=await vite.ssrLoadModule('/app/admin/crm.server.ts'),contacts=await vite.ssrLoadModule('/app/admin/contact-attempt.server.ts');
 const f=fixture([]),policy=JSON.stringify({timezone:'Asia/Karachi',days:[2],startMinute:540,endMinute:1020,targetMinutes:60}),oldFetch=globalThis.fetch,oldEnv={...process.env};f.stores.leads.clear();f.stores.leads.set('lead',{$id:'lead',$createdAt:'2030-01-01T04:00:00.000Z',owner:'counselor-one',stage:'New',priority:'Normal',nextFollowUp:'',version:1});f.stores.staff.set('manager',{$id:'manager',role:'manager',active:true,firstResponsePolicy:policy});
 Object.assign(process.env,{NODE_ENV:'production',APPWRITE_ENDPOINT:'http://127.0.0.1/v1',APPWRITE_PROJECT_ID:'synthetic',APPWRITE_DATABASE_ID:'synthetic',APPWRITE_API_KEY:'synthetic',CRM_CONTACT_LOG_ENABLED:'true',CRM_FIRST_CONNECTED_PROJECTION_ENABLED:'true'});globalThis.fetch=async(input,options={})=>{try{const data=await f.api(new URL(input).pathname,options.method||'GET',options.body?JSON.parse(options.body):undefined);return data===undefined?new Response(null,{status:204}):Response.json(data);}catch(error){return Response.json({}, {status:error.status||500});}};
 let resume,entered;const wait=new Promise(resolve=>resume=resolve),hit=new Promise(resolve=>entered=resolve);f.pauseNotice({wait,enter:entered});const run=()=>f.run(false,false,false,false,undefined,false,false,false,false,undefined,false,true),contact=()=>contacts.recordContactAttempt(f.stores.staff.get('counselor-one'),'lead',{submissionId:'a947af90-6d0d-4e1c-98c4-abc78d5f76e4',channel:'Phone',outcome:'Connected',note:'Synthetic'}),form=new FormData();for(const [key,value] of Object.entries({version:'1',stage:'New',priority:'Normal',owner:'counselor-one',reason:'Synthetic'}))form.set(key,value);
 try{const worker=run();await hit;await assert.rejects(contact,error=>error.status===409);await assert.rejects(()=>crm.updateLead(f.stores.staff.get('manager'),'lead',form),error=>error.status===409);resume();assert.equal((await worker).created,1);await contact();assert.ok(f.stores.leads.get('lead').firstConnectedEvent);assert.equal((await run()).created,0);assert.equal(f.stores.locks.size,0);}
 finally{resume();globalThis.fetch=oldFetch;for(const key of Object.keys(process.env))if(!(key in oldEnv))delete process.env[key];Object.assign(process.env,oldEnv);await vite.close();}
});
test('assignment-based escalation waits for the current owner and keeps legacy fallback',async()=>{
 const f=fixture([]),policy=JSON.stringify({timezone:'Asia/Karachi',days:[2],startMinute:540,endMinute:1020,targetMinutes:60}),lead={$id:'lead-one',$createdAt:'2030-01-01T04:00:00.000Z',assignedAt:'2030-01-01T11:30:00.000Z',owner:'counselor-one',stage:'New',version:1};f.stores.leads.set('lead-one',lead);f.stores.staff.set('manager',{$id:'manager',role:'manager',active:true,firstResponsePolicy:policy});const run=mode=>f.run(false,false,false,false,undefined,false,false,false,false,undefined,false,true,mode);
 assert.equal((await run(true)).created,0);assert.equal((await run(false)).created,1);const notice=[...f.stores.notifications.values()][0];notice.read=true;lead.assignedAt='2030-01-01T10:00:00.000Z';assert.equal((await run(true)).duplicate,1);assert.equal(f.stores.notifications.size,1);assert.equal(notice.read,true);assert.equal(notice.dueAt,lead.$createdAt);delete lead.assignedAt;assert.equal((await run(true)).duplicate,1);lead.assignedAt='invalid';assert.equal((await run(true)).failed,1);
});
