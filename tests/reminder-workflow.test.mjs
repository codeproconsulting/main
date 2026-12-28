import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),originalFetch=globalThis.fetch,originalEnv={...process.env};
const now='2030-01-01T12:00:00.000Z',staff=role=>({$id:role==='counselor'?'counselor-one':role+'-one',role,name:'Synthetic staff',active:true});
let vite,crm,notices,stores,failAudit,afterTaskRead;
const reply=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json'}});
const rejects=status=>error=>error instanceof Response&&error.status===status;
function reset(){
 stores={crm_teams:new Map(),first_response_progress:new Map(),locks:new Map(),appointments:new Map(),cases:new Map(),leads:new Map([['lead-one',{$id:'lead-one',owner:'counselor-one',stage:'New',version:1}]]),tasks:new Map([['task-one',{$id:'task-one',leadId:'lead-one',owner:'counselor-one',title:'Synthetic task',status:'Open',dueAt:'2030-01-01T11:00:00.000Z',version:1}]]),staff:new Map([['manager-one',staff('manager')],['counselor-one',staff('counselor')],['counselor-two',{$id:'counselor-two',name:'Synthetic two',role:'counselor',active:true}]]),notifications:new Map([['notice-one',{$id:'notice-one',recipient:'counselor-one',entityId:'lead-one',kind:'task',sourceId:'task-one',sourceVersion:1,dueAt:'2030-01-01T11:00:00.000Z',title:'Stored title',body:'Stored body',read:false}]]),activities:new Map(),worker_health:new Map()};failAudit=false;afterTaskRead=null;
}
before(async()=>{
 Object.assign(process.env,{NODE_ENV:'test',APPWRITE_ENDPOINT:'http://127.0.0.1/v1',APPWRITE_PROJECT_ID:'synthetic',APPWRITE_API_KEY:'synthetic',APPWRITE_DATABASE_ID:'synthetic'});
 vite=await createServer({configFile:false,root,resolve:{alias:{'~':`${root}app`}},server:{middlewareMode:true,hmr:false,ws:false},logLevel:'error'});crm=await vite.ssrLoadModule('/app/admin/crm.server.ts');notices=await vite.ssrLoadModule('/app/admin/notifications.server.ts');
 globalThis.fetch=async(input,options={})=>{
  const url=new URL(input),[,collection,id]=url.pathname.match(/\/collections\/(\w+)\/documents(?:\/([^/]+))?$/)||[],store=stores[collection];if(!store)throw new Error('Unexpected collection');const method=options.method||'GET',payload=options.body?JSON.parse(options.body):null;
  if(method==='GET'){
   if(id){const response=store.has(id)?reply(store.get(id)):reply({},404);if(collection==='tasks'&&afterTaskRead){const fn=afterTaskRead;afterTaskRead=null;fn();}return response;}
   let documents=[...store.values()];for(const q of url.searchParams.getAll('queries[]').map(JSON.parse)){if(q.method==='equal')documents=documents.filter(d=>q.values.includes(d[q.attribute]));if(q.method==='orderAsc')documents.sort((a,b)=>String(a[q.attribute]).localeCompare(String(b[q.attribute])));if(q.method==='cursorAfter'){const index=documents.findIndex(d=>d.$id===q.values[0]);documents=documents.slice(index+1);}}const limit=url.searchParams.getAll('queries[]').map(JSON.parse).find(q=>q.method==='limit')?.values[0]??100;const offset=url.searchParams.getAll('queries[]').map(JSON.parse).find(q=>q.method==='offset')?.values[0]??0;return reply({documents:documents.slice(offset,offset+limit),total:documents.length});
  }
  if(method==='POST'){if(store.has(payload.documentId))return reply({},409);if(collection==='activities'&&failAudit)return reply({},503);assert.deepEqual(payload.permissions,[]);const record={...payload.data,$id:payload.documentId};store.set(record.$id,record);return reply(record);}
  if(method==='PATCH'){if(!store.has(id))return reply({},404);const record={...store.get(id),...payload.data};store.set(id,record);return reply(record);}
  throw new Error('Unexpected method');
 };
});
after(async()=>{globalThis.fetch=originalFetch;await vite.close();for(const key of Object.keys(process.env))if(!(key in originalEnv))delete process.env[key];Object.assign(process.env,originalEnv);});
test('inbox scopes recipient, revalidates task/lead, and derives text from current source',async()=>{
 reset();stores.notifications.set('foreign',{...stores.notifications.get('notice-one'),$id:'foreign',recipient:'counselor-two'});const result=await notices.noticesFor(staff('counselor'),'',now);assert.equal(result.notices.length,1);assert.equal(result.notices[0].title,'Follow-up due: Synthetic task');await notices.readNotice(staff('counselor'),'notice-one',now);assert.equal(stores.notifications.get('notice-one').read,true);assert.equal(stores.tasks.get('task-one').status,'Open');
});
test('canceled/completed/rescheduled/version-changed notices are hidden and cannot be marked read',async()=>{
 for(const change of [{status:'Cancelled'},{status:'Completed'},{status:'Pending recurrence'},{dueAt:'2031-01-01T00:00:00.000Z'},{version:2}]){reset();Object.assign(stores.tasks.get('task-one'),change);assert.equal((await notices.noticesFor(staff('counselor'),'',now)).notices.length,0);await assert.rejects(()=>notices.readNotice(staff('counselor'),'notice-one',now),rejects(409));assert.equal(stores.notifications.get('notice-one').read,false);}
});
test('reassignment revokes the old recipient including managers; new owner cannot read old notices',async()=>{
 reset();stores.leads.get('lead-one').owner='counselor-two';assert.equal((await notices.noticesFor(staff('counselor'),'',now)).notices.length,0);await assert.rejects(()=>notices.readNotice(staff('counselor'),'notice-one',now),rejects(409));await assert.rejects(()=>notices.readNotice(stores.staff.get('counselor-two'),'notice-one',now),rejects(403));
 stores.notifications.get('notice-one').recipient='manager-one';assert.equal((await notices.noticesFor(staff('manager'),'',now)).notices.length,0);
});
test('deleted sources and legacy/unknown kinds are hidden; content-only roles cannot access inbox or mark read',async()=>{
 for(const collection of ['leads','tasks']){reset();stores[collection].clear();assert.equal((await notices.noticesFor(staff('counselor'),'',now)).notices.length,0);}
 reset();stores.notifications.get('notice-one').kind='lead';assert.equal((await notices.noticesFor(staff('counselor'),'',now)).notices.length,0);
 for(const role of ['editor','publisher']){await assert.rejects(()=>notices.noticesFor(staff(role),'',now),rejects(403));await assert.rejects(()=>notices.readNotice(staff(role),'notice-one',now),rejects(403));}
});
test('inbox provides a cursor even when the raw page contains only stale reminders',async()=>{
 reset();stores.notifications.clear();for(let i=0;i<26;i++)stores.notifications.set('n'+i,{$id:'n'+i,recipient:'counselor-one',kind:'legacy'});const result=await notices.noticesFor(staff('counselor'),'',now);assert.equal(result.notices.length,0);assert.equal(result.next,'n24');assert.equal((await notices.noticesFor(staff('counselor'),result.next,now)).next,'');await assert.rejects(()=>notices.noticesFor(staff('counselor'),'../bad',now),rejects(400));
});
test('task reschedule normalizes timezone, increments version and invalidates existing notices',async()=>{
 reset();const task=await crm.changeTask(staff('counselor'),'task-one','reschedule','1','Student requested later','2030-01-02T10:00:00+05:00');assert.equal(task.dueAt,'2030-01-02T05:00:00.000Z');assert.equal(task.version,2);assert.equal(task.status,'Open');assert.equal((await notices.noticesFor(staff('counselor'),'',now)).notices.length,0);assert.equal([...stores.activities.values()][0].event,'Follow-up rescheduled');
});
test('complete and cancel require reason/current version and close the task without deleting audit history',async()=>{
 for(const intent of ['complete','cancel']){reset();const task=await crm.changeTask(staff('counselor'),'task-one',intent,'1','Synthetic outcome');assert.equal(task.status,intent==='complete'?'Completed':'Cancelled');assert.equal(task.version,2);assert.equal(stores.activities.size,1);await assert.rejects(()=>crm.changeTask(staff('counselor'),'task-one',intent,'2','Retry'),rejects(409));}
});
test('task changes reject stale forms, invalid action/reason/timezone and foreign counselors',async()=>{
 for(const args of [['complete','0','Reason',''],['complete','','Reason',''],['reschedule','1','Reason','2030-01-02T10:00'],['reschedule','1','Reason',''],['complete','1','',''],['invent','1','Reason','']]){reset();await assert.rejects(()=>crm.changeTask(staff('counselor'),'task-one',...args));assert.equal(stores.tasks.get('task-one').version,1);}
 reset();await assert.rejects(()=>crm.changeTask(stores.staff.get('counselor-two'),'task-one','cancel','1','Reason'),rejects(403));await assert.rejects(()=>crm.changeTask(staff('editor'),'task-one','cancel','1','Reason'),rejects(403));
});
test('task mutations re-read assignment under the lead lock; failed audit prevents update',async()=>{
 reset();afterTaskRead=()=>stores.leads.get('lead-one').owner='counselor-two';await assert.rejects(()=>crm.changeTask(staff('counselor'),'task-one','complete','1','Reason'),rejects(403));assert.equal(stores.tasks.get('task-one').status,'Open');
 reset();failAudit=true;await assert.rejects(()=>crm.changeTask(staff('counselor'),'task-one','cancel','1','Reason'));assert.equal(stores.tasks.get('task-one').status,'Open');
});
test('simultaneous task actions serialize and reject the second stale change',async()=>{
 reset();const results=await Promise.allSettled([crm.changeTask(staff('counselor'),'task-one','cancel','1','First'),crm.changeTask(staff('counselor'),'task-one','reschedule','1','Second','2030-01-02T10:00:00Z')]);assert.equal(results[0].status,'fulfilled');assert.equal(results[1].status,'rejected');assert.equal(results[1].reason.status,409);assert.equal(stores.activities.size,1);
});
test('task creation uses the current active lead assignee and writes a recoverable audit',async()=>{
 reset();const form=new FormData();form.set('submissionId','d21265d0-363f-4a4c-b777-0e67b36930da');form.set('title','Synthetic task');form.set('dueAt','2030-01-02T10:00:00+05:00');const task=await crm.createTask(staff('manager'),'lead-one',form);assert.equal(task.owner,'counselor-one');assert.equal(task.dueAt,'2030-01-02T05:00:00.000Z');assert.equal([...stores.activities.values()][0].event,'Follow-up created');
 stores.staff.get('counselor-one').active=false;await assert.rejects(()=>crm.createTask(staff('manager'),'lead-one',form),rejects(403));
});
test('health distinguishes never-started, healthy, stale, failed and restricted roles',async()=>{
 reset();const manager=staff('manager');assert.equal((await notices.reminderHealth(manager,Date.parse(now))).status,'not started');stores.worker_health.set('reminders',{status:'healthy',finishedAt:now,startedAt:now,lastSuccessAt:now,errorCount:0});assert.equal((await notices.reminderHealth(manager,Date.parse(now))).status,'healthy');assert.equal((await notices.reminderHealth(manager,Date.parse(now)+180001)).status,'stale');stores.worker_health.get('reminders').status='failed';assert.equal((await notices.reminderHealth(manager,Date.parse(now))).status,'failed');await assert.rejects(()=>notices.reminderHealth(staff('counselor')),rejects(403));
});

test('application save checks current lead scope inside the shared mutation queue',async()=>{
 reset();const operations=await vite.ssrLoadModule('/app/admin/operations.server.ts');let release;const gate=new Promise(resolve=>release=resolve);
 const transfer=crm.serialized('lead:lead-one',async()=>{await gate;stores.leads.get('lead-one').owner='counselor-two';});
 const form=new FormData();form.set('leadId','lead-one');form.set('kind','Education');form.set('stage','Shortlisted');
 const save=operations.saveCase(staff('counselor'),form);release();await transfer;await assert.rejects(()=>save,rejects(403));
});

function applicationForm(changes={}){const f=new FormData();for(const [key,value]of Object.entries({leadId:'lead-one',kind:'Education',stage:'Shortlisted',institution:'Synthetic institution',course:'Synthetic course',country:'UK',...changes}))f.set(key,String(value));return f;}
test('multiple applications retain independent versions and audit IDs',async()=>{
 reset();const operations=await vite.ssrLoadModule('/app/admin/operations.server.ts');const a=await operations.saveCase(staff('counselor'),applicationForm());const b=await operations.saveCase(staff('counselor'),applicationForm({kind:'Immigration',institution:'Synthetic category'}));assert.notEqual(a.$id,b.$id);assert.equal(stores.cases.size,2);assert.equal(stores.activities.size,2);for(const event of stores.activities.values())assert.equal(JSON.parse(event.details).state,'completed');
 const updated=await operations.saveCase(staff('counselor'),applicationForm({id:a.$id,version:1,stage:'Submitted'}));assert.equal(updated.version,2);assert.equal(stores.cases.get(b.$id).version,1);await assert.rejects(()=>operations.saveCase(staff('counselor'),applicationForm({id:a.$id,version:1})),rejects(409));
});
test('application audit failure prevents creation and updates',async()=>{
 reset();const operations=await vite.ssrLoadModule('/app/admin/operations.server.ts');failAudit=true;await assert.rejects(()=>operations.saveCase(staff('counselor'),applicationForm()));assert.equal(stores.cases.size,0);failAudit=false;const saved=await operations.saveCase(staff('counselor'),applicationForm());failAudit=true;await assert.rejects(()=>operations.saveCase(staff('counselor'),applicationForm({id:saved.$id,version:1,stage:'Submitted'})));assert.equal(stores.cases.get(saved.$id).version,1);
});
test('application validation and lead binding reject unauthorized or malformed saves',async()=>{
 reset();const operations=await vite.ssrLoadModule('/app/admin/operations.server.ts');for(const changes of [{kind:'Unknown'},{stage:'Unknown'},{deadline:'2030-01-01T12:00'}])await assert.rejects(()=>operations.saveCase(staff('counselor'),applicationForm(changes)),rejects(400));await assert.rejects(()=>operations.saveCase(staff('editor'),applicationForm()),rejects(403));await assert.rejects(()=>operations.saveCase(stores.staff.get('counselor-two'),applicationForm()),rejects(403));const saved=await operations.saveCase(staff('counselor'),applicationForm());stores.leads.set('other-lead',{$id:'other-lead',owner:'counselor-one'});await assert.rejects(()=>operations.saveCase(staff('counselor'),applicationForm({id:saved.$id,leadId:'other-lead',version:1})),rejects(403));
});
test('application lost write acknowledgment retains the committed version and pending audit for recovery',async()=>{
 reset();const operations=await vite.ssrLoadModule('/app/admin/operations.server.ts');const saved=await operations.saveCase(staff('counselor'),applicationForm());const transport=globalThis.fetch;
 globalThis.fetch=async(input,options)=>{const response=await transport(input,options);if(options?.method==='PATCH'&&String(input).includes('/collections/cases/'))throw new Error('Synthetic lost acknowledgment');return response;};
 try{await assert.rejects(()=>operations.saveCase(staff('counselor'),applicationForm({id:saved.$id,version:1,stage:'Submitted'})));}finally{globalThis.fetch=transport;}
 assert.equal(stores.cases.get(saved.$id).version,2);assert.ok([...stores.activities.values()].some(a=>JSON.parse(a.details).state==='pending'));await assert.rejects(()=>operations.saveCase(staff('counselor'),applicationForm({id:saved.$id,version:1})),rejects(409));
});

test('lead reassignment transfers application ownership/version and revokes former counselor listing and edits',async()=>{
 reset();const operations=await vite.ssrLoadModule('/app/admin/operations.server.ts');const application=await operations.saveCase(staff('counselor'),applicationForm());
 const transfer=new FormData();for(const [key,value]of Object.entries({version:'1',stage:'New',priority:'Normal',owner:'counselor-two',reason:'Synthetic handoff'}))transfer.set(key,value);
 await crm.updateLead(staff('manager'),'lead-one',transfer);
 assert.equal(stores.cases.get(application.$id).owner,'counselor-two');assert.equal(stores.cases.get(application.$id).version,2);
 assert.equal((await operations.scopedRecords(staff('counselor'),'cases')).records.length,0);
 const next=stores.staff.get('counselor-two');assert.equal((await operations.scopedRecords(next,'cases')).records.length,1);
 await assert.rejects(()=>operations.saveCase(staff('counselor'),applicationForm({id:application.$id,version:2})),rejects(403));
 await assert.rejects(()=>operations.saveCase(next,applicationForm({id:application.$id,version:1})),rejects(409));
 assert.equal((await operations.saveCase(next,applicationForm({id:application.$id,version:2,stage:'Submitted'}))).version,3);
});

test('handoff transfers more than one page of applications including terminal stages',async()=>{
 reset();for(let i=0;i<102;i++)stores.cases.set('case-'+i,{$id:'case-'+i,leadId:'lead-one',owner:'counselor-one',version:1,stage:'Withdrawn'});
 const form=new FormData();for(const [key,value]of Object.entries({version:'1',stage:'New',priority:'Normal',owner:'counselor-two',reason:'Synthetic paginated handoff'}))form.set(key,value);
 await crm.updateLead(staff('manager'),'lead-one',form);assert.equal(stores.cases.size,102);for(const row of stores.cases.values()){assert.equal(row.owner,'counselor-two');assert.equal(row.version,2);}
});

test('immigration cases reject education-only stages and existing services cannot be changed',async()=>{
 reset();const operations=await vite.ssrLoadModule('/app/admin/operations.server.ts');for(const stage of ['Conditional offer','Unconditional offer','Deposit paid','Enrolled'])await assert.rejects(()=>operations.saveCase(staff('counselor'),applicationForm({kind:'Immigration',stage})),rejects(400));
 const saved=await operations.saveCase(staff('counselor'),applicationForm({kind:'Immigration',stage:'Visa preparation'}));await assert.rejects(()=>operations.saveCase(staff('counselor'),applicationForm({id:saved.$id,version:1,kind:'Education'})),rejects(400));assert.equal(stores.cases.get(saved.$id).kind,'Immigration');
});
test('interrupted handoff retains old lead scope and retry reconciles application owners',async()=>{
 reset();for(const id of ['case-a','case-b'])stores.cases.set(id,{$id:id,leadId:'lead-one',owner:'counselor-one',version:1});const form=new FormData();for(const [k,v]of Object.entries({version:'1',stage:'New',priority:'Normal',owner:'counselor-two',reason:'Synthetic recovery'}))form.set(k,v);
 const transport=globalThis.fetch, originalMode=process.env.NODE_ENV;
 process.env.NODE_ENV='development';
 globalThis.fetch=async(input,options)=>{
  if(options?.method==='PATCH'&&String(input).endsWith('/collections/cases/documents/case-b'))return reply({},503);
  return transport(input,options);
 };
 try{
  await assert.rejects(()=>crm.updateLead(staff('manager'),'lead-one',form),error=>error instanceof crm.UnconfirmedMutation);
  assert.deepEqual([...stores.locks.values()].map(lock=>lock.key),['lead:lead-one','staff:access','calendar:appointments']);
  await assert.rejects(()=>crm.updateLead(staff('manager'),'lead-one',form),rejects(409));
 }finally{
  globalThis.fetch=transport;
  process.env.NODE_ENV=originalMode;
 }
 // Simulate targeted operator removal after inspecting the pending handoff.
 stores.locks.clear();
 assert.equal(stores.leads.get('lead-one').owner,'counselor-one');assert.ok([...stores.activities.values()].some(a=>JSON.parse(a.details).state==='pending'));const operations=await vite.ssrLoadModule('/app/admin/operations.server.ts');assert.equal((await operations.scopedRecords(stores.staff.get('counselor-two'),'cases')).records.length,0);
 await crm.updateLead(staff('manager'),'lead-one',form);for(const row of stores.cases.values()){assert.equal(row.owner,'counselor-two');assert.equal(row.version,2);}assert.equal(stores.leads.get('lead-one').owner,'counselor-two');
});

test('application completeness is enforced server-side for each service and requires an active assignee',async()=>{
 reset();const operations=await vite.ssrLoadModule('/app/admin/operations.server.ts');for(const changes of [{institution:''},{country:''},{course:''}])await assert.rejects(()=>operations.saveCase(staff('counselor'),applicationForm(changes)),rejects(400));
 const visa=await operations.saveCase(staff('counselor'),applicationForm({kind:'Immigration',course:''}));assert.equal(visa.course,'');stores.leads.get('lead-one').owner='';await assert.rejects(()=>operations.saveCase(staff('manager'),applicationForm()),rejects(400));stores.leads.get('lead-one').owner='counselor-one';stores.staff.get('counselor-one').active=false;await assert.rejects(()=>operations.saveCase(staff('manager'),applicationForm()),rejects(403));
});

function bookingForm(changes = {}) {
 const form = new FormData();
 for (const [key, value] of Object.entries({ leadId: 'lead-one', title: 'Synthetic consultation', startsAt: '2030-02-01T10:00:00+05:00', endsAt: '2030-02-01T11:00:00+05:00', status: 'Booked', ...changes })) form.set(key, String(value));
 return form;
}
function handoffForm() {
 const form = new FormData();
 for (const [key, value] of Object.entries({version:'1', stage:'New', priority:'Normal', owner:'counselor-two', reason:'Synthetic handoff'})) form.set(key, value);
 return form;
}

test('appointment conflicts serialize across different leads for one counselor and allow adjacent slots', async () => {
 reset();
 const operations = await vite.ssrLoadModule('/app/admin/operations.server.ts');
 stores.leads.set('second', {$id:'second',owner:'counselor-one'});
 const results = await Promise.allSettled([
  operations.saveAppointment(staff('counselor'), bookingForm()),
  operations.saveAppointment(staff('counselor'), bookingForm({leadId:'second',startsAt:'2030-02-01T05:30:00Z',endsAt:'2030-02-01T06:30:00Z'})),
 ]);
 assert.equal(results[0].value.startsAt,'2030-02-01T05:00:00.000Z');
 assert.equal(results[1].reason.status,409);
 const adjacent = await operations.saveAppointment(staff('counselor'), bookingForm({leadId:'second',startsAt:'2030-02-01T06:00:00Z',endsAt:'2030-02-01T07:00:00Z'}));
 assert.equal(adjacent.status,'Booked');
 stores.leads.set('third',{$id:'third',owner:'counselor-two'});
 const other = await operations.saveAppointment(staff('manager'),bookingForm({leadId:'third'}));
 assert.equal(other.owner,'counselor-two');
});

test('calendar conflict checks include records after the first page and exclude terminal bookings', async () => {
 reset();
 const operations = await vite.ssrLoadModule('/app/admin/operations.server.ts');
 for (let i=0;i<100;i++) stores.appointments.set('old-'+i,{$id:'old-'+i,owner:'counselor-one',status:'Cancelled'});
 stores.appointments.set('zz-late',{$id:'zz-late',owner:'counselor-one',status:'Booked',startsAt:'2030-02-01T05:30:00Z',endsAt:'2030-02-01T06:30:00Z'});
 await assert.rejects(()=>operations.saveAppointment(staff('counselor'),bookingForm()),rejects(409));
 stores.appointments.get('zz-late').status='Completed';
 assert.equal((await operations.saveAppointment(staff('counselor'),bookingForm())).status,'Booked');
});

test('appointment edits enforce timezone dates, versions, outcome timing and reasons', async () => {
 reset();
 const operations = await vite.ssrLoadModule('/app/admin/operations.server.ts');
 for (const changes of [{startsAt:'2030-02-30T05:00:00Z'}, {startsAt:'2030-02-01T05:00'}, {endsAt:'2030-02-01T05:00:00Z'}, {status:'Cancelled'}]) {
  await assert.rejects(()=>operations.saveAppointment(staff('counselor'),bookingForm(changes)),rejects(400));
 }
 const created = await operations.saveAppointment(staff('counselor'),bookingForm());
 const id=created.$id;
 await assert.rejects(()=>operations.saveAppointment(staff('counselor'),bookingForm({id,version:1,status:'No show',reason:'Synthetic reason'})),rejects(400));
 const moved={id,version:1,startsAt:'2030-02-01T07:00:00Z',endsAt:'2030-02-01T08:00:00Z'};
 await assert.rejects(()=>operations.saveAppointment(staff('counselor'),bookingForm(moved)),rejects(400));
 assert.equal((await operations.saveAppointment(staff('counselor'),bookingForm({...moved,reason:'Synthetic reschedule'}))).version,2);
 await assert.rejects(()=>operations.saveAppointment(staff('counselor'),bookingForm(moved)),rejects(409));
 await assert.rejects(()=>operations.saveAppointment(staff('counselor'),bookingForm({...moved,version:2,status:'Cancelled'})),rejects(400));
 const cancelled=await operations.saveAppointment(staff('counselor'),bookingForm({...moved,version:2,status:'Cancelled',reason:'Synthetic cancellation'}));
 assert.equal(cancelled.status,'Cancelled');
 await assert.rejects(()=>operations.saveAppointment(staff('counselor'),bookingForm({...moved,version:3})),rejects(400));
 assert.equal((await operations.saveAppointment(staff('counselor'),bookingForm({...moved,id:'',version:''}))).status,'Booked');
 const past={startsAt:'2020-01-01T05:00:00Z',endsAt:'2020-01-01T06:00:00Z'};
 const pastRecord=await operations.saveAppointment(staff('counselor'),bookingForm(past));
 const noShow=await operations.saveAppointment(staff('counselor'),bookingForm({...past,id:pastRecord.$id,version:1,status:'No show',reason:'Synthetic outcome'}));
 assert.equal(noShow.status,'No show');
});

test('appointment permissions recheck current ownership after waiting for the lead lock', async () => {
 reset();
 const operations = await vite.ssrLoadModule('/app/admin/operations.server.ts');
 await assert.rejects(()=>operations.saveAppointment(staff('editor'),bookingForm()),rejects(403));
 stores.staff.get('counselor-one').active=false;
 await assert.rejects(()=>operations.saveAppointment(staff('manager'),bookingForm()),rejects(403));
 stores.staff.get('counselor-one').active=true;
 const created=await operations.saveAppointment(staff('counselor'),bookingForm());
 stores.leads.set('other',{$id:'other',owner:'counselor-one'});
 await assert.rejects(()=>operations.saveAppointment(staff('counselor'),bookingForm({leadId:'other',id:created.$id,version:1})),rejects(403));
 let release;
 const gate=new Promise(resolve=>release=resolve);
 const transfer=crm.serialized('lead:lead-one',async()=>{await gate;stores.leads.get('lead-one').owner='counselor-two';});
 const pending=operations.saveAppointment(staff('counselor'),bookingForm());
 release();await transfer;
 await assert.rejects(()=>pending,rejects(403));
 assert.equal(stores.appointments.size,1);
});

test('appointment writes require audit intent and preserve recovery evidence after lost acknowledgment', async () => {
 reset();
 const operations = await vite.ssrLoadModule('/app/admin/operations.server.ts');
 failAudit=true;
 await assert.rejects(()=>operations.saveAppointment(staff('counselor'),bookingForm()));
 assert.equal(stores.appointments.size,0);
 failAudit=false;
 const transport=globalThis.fetch;
 globalThis.fetch=async(input,options)=>{
  const result=await transport(input,options);
  if(options?.method==='POST'&&String(input).includes('/collections/appointments/documents'))throw new Error('Synthetic lost acknowledgment');
  return result;
 };
 try{await assert.rejects(()=>operations.saveAppointment(staff('counselor'),bookingForm()));}finally{globalThis.fetch=transport;}
 const event=JSON.parse([...stores.activities.values()][0].details);
 assert.equal(event.state,'pending');assert.ok(stores.appointments.has(event.appointmentId));
 await assert.rejects(()=>operations.saveAppointment(staff('counselor'),bookingForm()),rejects(409));
});

test('handoff preflight rejects collisions before writes and transfers appointments after the conflict clears', async () => {
 reset();
 const operations = await vite.ssrLoadModule('/app/admin/operations.server.ts');
 const created=await operations.saveAppointment(staff('counselor'),bookingForm());
 stores.leads.set('second',{$id:'second',owner:'counselor-two'});
 const conflict=await operations.saveAppointment(staff('manager'),bookingForm({leadId:'second'}));
 const before=stores.activities.size;
 await assert.rejects(()=>crm.updateLead(staff('manager'),'lead-one',handoffForm()),rejects(409));
 assert.equal(stores.activities.size,before);
 assert.equal(stores.leads.get('lead-one').owner,'counselor-one');
 assert.equal(stores.appointments.get(created.$id).version,1);
 await operations.saveAppointment(staff('manager'),bookingForm({leadId:'second',id:conflict.$id,version:1,status:'Cancelled',reason:'Synthetic cancellation'}));
 await crm.updateLead(staff('manager'),'lead-one',handoffForm());
 const assignee=stores.staff.get('counselor-two');
 assert.equal((await operations.scopedRecords(staff('counselor'),'appointments')).records.length,0);
 assert.ok((await operations.scopedRecords(assignee,'appointments')).records.some(a=>a.$id===created.$id));
 assert.equal(stores.appointments.get(created.$id).version,2);
 await assert.rejects(()=>operations.saveAppointment(assignee,bookingForm({id:created.$id,version:1})),rejects(409));
});

test('interrupted calendar handoff reserves moved slots and retries without bumping already moved versions', async () => {
 reset();
 const operations = await vite.ssrLoadModule('/app/admin/operations.server.ts');
 await operations.saveAppointment(staff('counselor'),bookingForm());
 await operations.saveAppointment(staff('counselor'),bookingForm({startsAt:'2030-02-02T05:00:00Z',endsAt:'2030-02-02T06:00:00Z'}));
 const [a,b]=[...stores.appointments.values()].sort((x,y)=>x.$id.localeCompare(y.$id));
 const transport=globalThis.fetch;
 globalThis.fetch=async(input,options)=>options?.method==='PATCH'&&String(input).endsWith('/appointments/documents/'+b.$id)?reply({},503):transport(input,options);
 try{await assert.rejects(()=>crm.updateLead(staff('manager'),'lead-one',handoffForm()));}finally{globalThis.fetch=transport;}
 assert.equal(stores.leads.get('lead-one').owner,'counselor-one');
 assert.equal(stores.appointments.get(a.$id).owner,'counselor-two');
 assert.equal((await operations.scopedRecords(stores.staff.get('counselor-two'),'appointments')).records.length,0);
 await assert.rejects(()=>operations.saveAppointment(staff('manager'),bookingForm({id:a.$id,version:2})),rejects(409));
 stores.leads.set('target',{$id:'target',owner:'counselor-two'});
 await assert.rejects(()=>operations.saveAppointment(staff('manager'),bookingForm({leadId:'target',startsAt:a.startsAt,endsAt:a.endsAt})),rejects(409));
 await crm.updateLead(staff('manager'),'lead-one',handoffForm());
 assert.equal(stores.appointments.get(a.$id).version,2);
 assert.equal(stores.appointments.get(b.$id).owner,'counselor-two');
});

test('booked appointments prevent unassignment until an outcome is recorded', async () => {
 reset();
 const operations = await vite.ssrLoadModule('/app/admin/operations.server.ts');
 const past = {startsAt:'2020-01-01T05:00:00Z',endsAt:'2020-01-01T06:00:00Z'};
 const appointment = await operations.saveAppointment(staff('counselor'),bookingForm(past));
 const unassign = handoffForm();unassign.set('owner','');
 await assert.rejects(()=>crm.updateLead(staff('manager'),'lead-one',unassign),rejects(400));
 assert.equal(stores.leads.get('lead-one').owner,'counselor-one');
 await operations.saveAppointment(staff('counselor'),bookingForm({...past,id:appointment.$id,version:1,status:'Completed'}));
 await crm.updateLead(staff('manager'),'lead-one',unassign);
 assert.equal(stores.appointments.get(appointment.$id).owner,'');
 assert.equal(stores.appointments.get(appointment.$id).status,'Completed');
});

test('queue reaches records past 100 and checks a repeated lead once per page', async()=>{
 reset();
 stores.tasks.clear();
 for(let i=0;i<101;i++){
  const id=`task-${String(i).padStart(3,'0')}`;
  stores.tasks.set(id,{$id:id,leadId:'lead-one',owner:'counselor-one',status:'Open',dueAt:now});
 }
 const transport=globalThis.fetch;
 let leadReads=0;
 globalThis.fetch=async(input,options)=>{
  if(String(input).endsWith('/collections/leads/documents/lead-one'))leadReads++;
  return transport(input,options);
 };
 try{
  const first=await crm.taskPage(staff('counselor'),1);
  assert.equal(first.records.length,25);
  assert.equal(first.hasMore,true);
  const last=await crm.taskPage(staff('counselor'),5);
  assert.deepEqual(last.records.map(record=>record.$id),['task-100']);
  assert.equal(last.hasMore,false);
  assert.equal(leadReads,2);
 }finally{globalThis.fetch=transport;}
});


test('appointment inbox hides reminders after the booking starts, changes or leaves the owner',async()=>{
 reset();
 const booking={$id:'booking',leadId:'lead-one',owner:'counselor-one',status:'Booked',startsAt:'2030-01-01T13:00:00.000Z',title:'Synthetic booking',version:1};
 stores.appointments.set(booking.$id,booking);
 stores.notifications.set('notice-one',{...stores.notifications.get('notice-one'),kind:'appointment',sourceId:booking.$id,dueAt:now});
 assert.equal((await notices.noticesFor(staff('counselor'),'',now)).notices[0].title,'Upcoming appointment: Synthetic booking');
 assert.equal((await notices.noticesFor(staff('counselor'),'',booking.startsAt)).notices.length,0);
 booking.version++;
 assert.equal((await notices.noticesFor(staff('counselor'),'',now)).notices.length,0);
 booking.version--;
 stores.leads.get('lead-one').owner='counselor-two';
 await assert.rejects(()=>notices.readNotice(staff('counselor'),'notice-one',now),rejects(409));
});


test('case deadline inbox follows current version, deadline, stage and owner',async()=>{
 reset();
 const record={$id:'case-one',leadId:'lead-one',owner:'counselor-one',stage:'Visa submitted',deadline:'2030-01-02T12:00:00.000Z',version:1};
 stores.cases.set(record.$id,record);
 stores.notifications.set('notice-one',{...stores.notifications.get('notice-one'),kind:'case',sourceId:record.$id,dueAt:now});
 assert.equal((await notices.noticesFor(staff('counselor'),'',now)).notices[0].title,'Upcoming application deadline');
 assert.equal((await notices.noticesFor(staff('counselor'),'',record.deadline)).notices.length,0);
 for(const changes of [{stage:'Enrolled'},{version:2},{owner:'counselor-two'},{deadline:'2030-01-02T11:00:00Z'}]){
  stores.cases.set(record.$id,{...record,...changes});
  assert.equal((await notices.noticesFor(staff('counselor'),'',now)).notices.length,0);
  await assert.rejects(()=>notices.readNotice(staff('counselor'),'notice-one',now),rejects(409));
 }
});

test('manager escalations are current-config scoped and acknowledgement never completes task',async()=>{
 function escalation(){reset();process.env.ENABLE_TASK_ESCALATIONS='true';stores.staff.get('manager-one').overdueHours='1';stores.notifications.set('escalation',{...stores.notifications.get('notice-one'),$id:'escalation',kind:'task-escalation',recipient:'manager-one',escalationHours:'1'});}
 escalation();const page=await notices.noticesFor(staff('manager'),'',now);assert.equal(page.notices.length,1);assert.match(page.notices[0].title,/escalation/);
 await notices.readNotice(staff('manager'),'escalation',now);assert.equal(stores.notifications.get('escalation').read,true);assert.equal(stores.tasks.get('task-one').status,'Open');
 for(const mutate of [()=>delete process.env.ENABLE_TASK_ESCALATIONS,()=>stores.staff.get('manager-one').overdueHours='0',()=>stores.staff.get('manager-one').overdueHours='2',()=>stores.staff.get('manager-one').active=false,()=>stores.staff.get('manager-one').role='counselor',()=>stores.staff.get('manager-one').managerScope='team',()=>stores.staff.get('manager-one').revocationPending='pending',()=>stores.tasks.get('task-one').status='Pending recurrence',()=>stores.tasks.get('task-one').version=2,()=>stores.leads.get('lead-one').owner='counselor-two']){
  escalation();mutate();assert.equal((await notices.noticesFor(staff('manager'),'',now)).notices.length,0);await assert.rejects(()=>notices.readNotice(staff('manager'),'escalation',now),rejects(409));
 }
 escalation();await assert.rejects(()=>notices.readNotice(staff('counselor'),'escalation',now),rejects(403));delete process.env.ENABLE_TASK_ESCALATIONS;
});

test('task classification changes invalidate prior reminders without moving the due time',async()=>{
 reset();process.env.CRM_TASK_DETAILS_ENABLED='true';
 try{const previousDue=stores.tasks.get('task-one').dueAt;const task=await crm.changeTask(staff('counselor'),'task-one','classify','1','Synthetic triage','',{taskType:'Call',taskPriority:'Urgent'});assert.equal(task.dueAt,previousDue);assert.equal(task.version,2);assert.equal((await notices.noticesFor(staff('counselor'),'',now)).notices.length,0);}finally{delete process.env.CRM_TASK_DETAILS_ENABLED;}
});

test('delegated inbox validates current task grant without granting the lead',async()=>{
 reset();process.env.CRM_TASK_DELEGATION_ENABLED='true';const delegate={$id:'delegate',role:'counselor',active:true};stores.staff.set('delegate',delegate);Object.assign(stores.tasks.get('task-one'),{owner:'delegate',version:2,delegatedFrom:'counselor-one',delegatedTeam:'',delegatedBy:'manager-one',delegatedAt:'2030-01-01T10:00Z'});
 stores.notifications.clear();stores.notifications.set('delegated',{...{recipient:'delegate',entityId:'lead-one',kind:'task',sourceId:'task-one',sourceVersion:2,dueAt:'2030-01-01T11:00:00.000Z',read:false},$id:'delegated'});
 try{
  assert.equal((await notices.noticesFor(delegate,'',now)).notices.length,1);await notices.readNotice(delegate,'delegated',now);assert.equal(stores.tasks.get('task-one').status,'Open');await assert.rejects(()=>crm.leadFor(delegate,'lead-one'),rejects(403));
  stores.staff.get('delegate').active=false;assert.equal((await notices.noticesFor({...delegate,active:true},'',now)).notices.length,0);stores.staff.get('delegate').active=true;
  stores.tasks.get('task-one').status='Completed';assert.equal((await notices.noticesFor(delegate,'',now)).notices.length,0);await assert.rejects(()=>notices.readNotice(delegate,'delegated',now),rejects(409));
 }finally{delete process.env.CRM_TASK_DELEGATION_ENABLED;}
});

test('advance inbox reminders expire at due and after settings edits without marking tasks complete',async()=>{
 reset();const task=stores.tasks.get('task-one'),notice=stores.notifications.get('notice-one');Object.assign(task,{dueAt:'2030-01-01T13:00:00.000Z',reminderOffsets:'0,60'});Object.assign(notice,{dueAt:task.dueAt,reminderOffset:'60'});
 assert.equal((await notices.noticesFor(staff('counselor'),'',now)).notices.length,0);
 process.env.CRM_TASK_REMINDER_OFFSETS_ENABLED='true';
 try{
 let rows=(await notices.noticesFor(staff('counselor'),'',now)).notices;assert.equal(rows.length,1);assert.match(rows[0].title,/Upcoming follow-up/);assert.equal(rows[0].eventAt,task.dueAt);
 await notices.readNotice(staff('counselor'),'notice-one',now);assert.equal(stores.tasks.get('task-one').status,'Open');
 assert.equal((await notices.noticesFor(staff('counselor'),'',task.dueAt)).notices.length,0);
 await crm.changeTask(staff('counselor'),'task-one','reminders','1','Synthetic new preference','',undefined,'0');
 assert.equal((await notices.noticesFor(staff('counselor'),'',now)).notices.length,0);
 }finally{delete process.env.CRM_TASK_REMINDER_OFFSETS_ENABLED;}
});

test('appointment reminder management enforces current identity, reason/version and preserves schedule',async()=>{
 reset();const operations=await vite.ssrLoadModule('/app/admin/operations.server.ts');
 const record=await operations.saveAppointment(staff('counselor'),bookingForm());
 const edit=(actor,changes={})=>operations.saveAppointment(actor,bookingForm({id:record.$id,version:1,reason:'Synthetic reminder preference',reminderOffsets:'1440,60',...changes}),undefined,'reminders');
 await assert.rejects(()=>edit(staff('manager')),rejects(503));process.env.CRM_APPOINTMENT_REMINDER_OFFSETS_ENABLED='true';
 try{
 await assert.rejects(()=>edit(staff('counselor')),rejects(403));await assert.rejects(()=>edit(staff('manager'),{reason:''}),rejects(400));await assert.rejects(()=>edit(staff('manager'),{reminderOffsets:'0'}),rejects(400));
 const changed=await edit(staff('manager'));assert.equal(changed.reminderOffsets,'60,1440');assert.equal(changed.version,2);assert.equal(changed.startsAt,record.startsAt);assert.equal(changed.endsAt,record.endsAt);
 await assert.rejects(()=>edit(staff('manager')),rejects(409));
 const moved=await operations.saveAppointment(staff('counselor'),bookingForm({id:record.$id,version:2,startsAt:'2030-02-02T10:00:00+05:00',endsAt:'2030-02-02T11:00:00+05:00',reason:'Synthetic reschedule'}),undefined,'reschedule');assert.equal(moved.reminderOffsets,'60,1440');
 stores.staff.get('manager-one').revocationPending='pending';await assert.rejects(()=>edit(staff('manager'),{version:3}),rejects(403));
 }finally{delete process.env.CRM_APPOINTMENT_REMINDER_OFFSETS_ENABLED;}
});
test('appointment booking binds manager reminder choices to canonical retry identity',async()=>{
 reset();const booking=await vite.ssrLoadModule('/app/admin/appointment-booking.server.ts');process.env.CRM_APPOINTMENT_REMINDER_OFFSETS_ENABLED='true';
 const input=changes=>bookingForm({submissionId:'d21265d0-363f-4a4c-b777-0e67b36930da',reminderOffsets:'1440,60',...changes});
 try{
 await assert.rejects(()=>booking.bookAppointment(staff('counselor'),'lead-one',input()),rejects(403));
 const record=await booking.bookAppointment(staff('manager'),'lead-one',input());assert.equal(record.reminderOffsets,'60,1440');
 assert.equal((await booking.bookAppointment(staff('manager'),'lead-one',input({reminderOffsets:'60,1440'}))).$id,record.$id);assert.equal(stores.appointments.size,1);
 await assert.rejects(()=>booking.bookAppointment(staff('manager'),'lead-one',input({reminderOffsets:'60'})),rejects(409));
 }finally{delete process.env.CRM_APPOINTMENT_REMINDER_OFFSETS_ENABLED;}
});
test('attendee booking is gated, scoped and binds retry identity without auditing private details',async()=>{
 reset();const booking=await vite.ssrLoadModule('/app/admin/appointment-booking.server.ts'),operations=await vite.ssrLoadModule('/app/admin/operations.server.ts');
 const attendee=[{name:'Synthetic guest',email:'guest@example.invalid'}];
 const input=changes=>bookingForm({submissionId:'d21265d0-363f-4a4c-b777-0e67b36930da',attendees:JSON.stringify(attendee),...changes});
 await assert.rejects(()=>booking.bookAppointment(staff('counselor'),'lead-one',input()),rejects(404));process.env.CRM_APPOINTMENT_ATTENDEES_ENABLED='true';
 try{
  await assert.rejects(()=>booking.bookAppointment(staff('counselor'),'lead-one',input({attendees:'[{}]'})),rejects(400));
  const record=await booking.bookAppointment(staff('counselor'),'lead-one',input());assert.equal(JSON.parse(record.attendees)[0].email,'guest@example.invalid');
  assert.equal((await booking.bookAppointment(staff('counselor'),'lead-one',input())).$id,record.$id);
  await assert.rejects(()=>booking.bookAppointment(staff('counselor'),'lead-one',input({attendees:JSON.stringify([{...attendee[0],name:'Changed'}])})),rejects(409));
  assert.ok(!JSON.stringify([...stores.activities.values()]).includes('guest@example.invalid'));
  reset();const web=bookingForm({attendeesPresent:'1',attendeeName:'Web guest',attendeeEmail:'web@example.invalid'});const created=await operations.saveAppointment(staff('counselor'),web);assert.equal(JSON.parse(created.attendees)[0].name,'Web guest');
  const edit=bookingForm({id:created.$id,version:1,attendeesPresent:'1'});await assert.rejects(()=>operations.saveAppointment(staff('counselor'),edit),rejects(400));
  reset();const transport=globalThis.fetch;globalThis.fetch=async(input,options)=>{const response=await transport(input,options);if(options?.method==='POST'&&String(input).includes('/appointments/documents'))throw Error('Synthetic lost acknowledgment');return response;};
  try{const recovered=await operations.saveAppointment(staff('counselor'),web);assert.equal(JSON.parse(recovered.attendees)[0].name,'Web guest');assert.equal(stores.appointments.size,1);}finally{globalThis.fetch=transport;}
 }finally{delete process.env.CRM_APPOINTMENT_ATTENDEES_ENABLED;}
});
test('one-day appointment inbox validates configured offset and suppresses changed or started meetings',async()=>{
 reset();const booking={$id:'booking',leadId:'lead-one',owner:'counselor-one',status:'Booked',startsAt:'2030-01-02T12:00:00.000Z',title:'Synthetic booking',version:1,reminderOffsets:'60,1440'};stores.appointments.set('booking',booking);Object.assign(stores.notifications.get('notice-one'),{kind:'appointment',sourceId:'booking',dueAt:now,reminderOffset:'1440'});
 assert.equal((await notices.noticesFor(staff('counselor'),'',now)).notices.length,0);process.env.CRM_APPOINTMENT_REMINDER_OFFSETS_ENABLED='true';
 try{assert.equal((await notices.noticesFor(staff('counselor'),'',now)).notices.length,1);await notices.readNotice(staff('counselor'),'notice-one',now);assert.equal(booking.status,'Booked');
 booking.reminderOffsets='60';assert.equal((await notices.noticesFor(staff('counselor'),'',now)).notices.length,0);booking.reminderOffsets='60,1440';booking.version++;assert.equal((await notices.noticesFor(staff('counselor'),'',now)).notices.length,0);booking.version--;assert.equal((await notices.noticesFor(staff('counselor'),'',booking.startsAt)).notices.length,0);
 }finally{delete process.env.CRM_APPOINTMENT_REMINDER_OFFSETS_ENABLED;}
});

test('appointment reminder edits recover lost patches and retain unknown/audit failures',async()=>{
 reset();process.env.CRM_APPOINTMENT_REMINDER_OFFSETS_ENABLED='true';const operations=await vite.ssrLoadModule('/app/admin/operations.server.ts'),transport=globalThis.fetch;
 try{
 const record=await operations.saveAppointment(staff('counselor'),bookingForm());const edit=version=>operations.saveAppointment(staff('manager'),bookingForm({id:record.$id,version,reason:'Synthetic preference',reminderOffsets:'60'}),undefined,'reminders');
 globalThis.fetch=async(input,options)=>{if(options?.method==='PATCH'&&String(input).includes('/appointments/documents/')){await transport(input,options);throw Error('Synthetic lost patch');}return transport(input,options);};
 assert.equal((await edit(1)).reminderOffsets,'60');globalThis.fetch=transport;
 stores.appointments.get(record.$id).status='Cancelled';await assert.rejects(()=>edit(2),rejects(400));stores.appointments.get(record.$id).status='Booked';
 globalThis.fetch=async(input,options)=>{if(options?.method==='PATCH'&&String(input).includes('/appointments/documents/'))throw Error('Synthetic unknown patch');return transport(input,options);};
 await assert.rejects(()=>edit(2),error=>error instanceof crm.UnconfirmedMutation);
 }finally{globalThis.fetch=transport;delete process.env.CRM_APPOINTMENT_REMINDER_OFFSETS_ENABLED;}
});

test('appointment reminder audit failure retains reconciliation state after settings save',async()=>{
 reset();process.env.CRM_APPOINTMENT_REMINDER_OFFSETS_ENABLED='true';const operations=await vite.ssrLoadModule('/app/admin/operations.server.ts'),transport=globalThis.fetch;
 try{
 const record=await operations.saveAppointment(staff('counselor'),bookingForm());
 globalThis.fetch=async(input,options)=>options?.method==='PATCH'&&String(input).includes('/activities/documents/')?reply({},503):transport(input,options);
 await assert.rejects(()=>operations.saveAppointment(staff('manager'),bookingForm({id:record.$id,version:1,reason:'Synthetic preference',reminderOffsets:'1440'}),undefined,'reminders'),error=>error instanceof crm.UnconfirmedMutation);
 assert.equal(stores.appointments.get(record.$id).reminderOffsets,'1440');assert.equal(stores.appointments.get(record.$id).version,2);
 assert.ok([...stores.activities.values()].some(row=>row.event==='Appointment save requested'));
 }finally{globalThis.fetch=transport;delete process.env.CRM_APPOINTMENT_REMINDER_OFFSETS_ENABLED;}
});

test('appointment handoff preserves selected reminder times and invalidates previous-recipient notices',async()=>{
 reset();process.env.CRM_APPOINTMENT_REMINDER_OFFSETS_ENABLED='true';const operations=await vite.ssrLoadModule('/app/admin/operations.server.ts');
 try{
 const record=await operations.saveAppointment(staff('manager'),bookingForm({reminderOffsets:'1440',reason:'Synthetic preference',startsAt:'2030-01-02T12:00Z',endsAt:'2030-01-02T13:00Z'}));
 Object.assign(stores.notifications.get('notice-one'),{kind:'appointment',sourceId:record.$id,sourceVersion:record.version,dueAt:now,reminderOffset:'1440'});
 assert.equal((await notices.noticesFor(staff('counselor'),'',now)).notices.length,1);
 await crm.updateLead(staff('manager'),'lead-one',handoffForm());assert.equal(stores.appointments.get(record.$id).owner,'counselor-two');assert.equal(stores.appointments.get(record.$id).reminderOffsets,'1440');
 assert.equal((await notices.noticesFor(staff('counselor'),'',now)).notices.length,0);
 }finally{delete process.env.CRM_APPOINTMENT_REMINDER_OFFSETS_ENABLED;}
});

test('case reminder settings require current management, reason/version and preserve application details',async()=>{
 reset();const settings=await vite.ssrLoadModule('/app/admin/case-reminders.server.ts');
 const record={$id:'case',leadId:'lead-one',owner:'counselor-one',kind:'Education',institution:'Synthetic institution',course:'Synthetic course',country:'Italy',intake:'Autumn',stage:'Submitted',deadline:'2030-01-08T12:00:00.000Z',notes:'Synthetic private notes',version:1};stores.cases.set('case',record);
 const save=(actor=staff('manager'),changes={})=>settings.saveCaseReminders(actor,'case',changes.version??1,changes.offsets??'10080,1440',changes.reviewer??'manager-one',changes.reason??'Synthetic deadline review');
 await assert.rejects(()=>save(),rejects(503));process.env.CRM_CASE_REMINDER_OFFSETS_ENABLED='true';
 try{
 await assert.rejects(()=>settings.caseReminderSettings(staff('manager'),'../bad'),rejects(400));
 await assert.rejects(()=>save(staff('counselor')),rejects(403));for(const changes of [{reason:''},{offsets:'60'},{reviewer:'counselor-one'}])await assert.rejects(()=>save(staff('manager'),changes));
 const changed=await save();assert.equal(changed.version,2);assert.equal(changed.reminderOffsets,'1440,10080');assert.equal(changed.reminderReviewer,'manager-one');for(const key of ['institution','course','notes','deadline','owner','stage'])assert.equal(changed[key],record[key]);
 await assert.rejects(()=>save(),rejects(409));const options=await settings.caseReminderSettings(staff('manager'),'case');assert.equal(options.version,2);assert.deepEqual(options.people,[{id:'manager-one',name:'Synthetic staff'}]);
 await crm.updateLead(staff('manager'),'lead-one',handoffForm());assert.equal(stores.cases.get('case').reminderReviewer,'manager-one');assert.equal(stores.cases.get('case').reminderOffsets,'1440,10080');
 stores.staff.get('manager-one').revocationPending='pending';await assert.rejects(()=>settings.caseReminderSettings(staff('manager'),'case'),rejects(403));
 }finally{delete process.env.CRM_CASE_REMINDER_OFFSETS_ENABLED;}
});
test('case review inbox requires the nominated current manager and never grants application access',async()=>{
 reset();process.env.CRM_CASE_REMINDER_OFFSETS_ENABLED='true';
 const record={$id:'case',leadId:'lead-one',owner:'counselor-one',stage:'Submitted',deadline:'2030-01-08T12:00:00.000Z',version:1,reminderOffsets:'1440,10080',reminderReviewer:'manager-one'};stores.cases.set('case',record);Object.assign(stores.notifications.get('notice-one'),{recipient:'manager-one',kind:'case-review',sourceId:'case',sourceVersion:1,dueAt:now,reminderOffset:'10080'});
 try{
 assert.equal((await notices.noticesFor(staff('manager'),'',now)).notices.length,1);await notices.readNotice(staff('manager'),'notice-one',now);assert.equal(record.stage,'Submitted');
 record.reminderReviewer='';assert.equal((await notices.noticesFor(staff('manager'),'',now)).notices.length,0);record.reminderReviewer='manager-one';stores.staff.get('manager-one').managerScope='team';assert.equal((await notices.noticesFor(staff('manager'),'',now)).notices.length,0);
 }finally{delete process.env.CRM_CASE_REMINDER_OFFSETS_ENABLED;}
});

test('case reminder writes read back lost acknowledgements and fail closed on unknown persistence',async()=>{
 const settings=await vite.ssrLoadModule('/app/admin/case-reminders.server.ts'),transport=globalThis.fetch;
 process.env.CRM_CASE_REMINDER_OFFSETS_ENABLED='true';
 try{
 for(const failure of ['lost-patch','unknown-patch','lost-audit','unknown-audit']){
  reset();stores.cases.set('case',{$id:'case',leadId:'lead-one',owner:'counselor-one',kind:'Education',stage:'Submitted',deadline:'2030-01-08T12:00Z',version:1});
  globalThis.fetch=async(input,options)=>{
   const path=String(input),patch=options?.method==='PATCH';
   if(patch&&((failure.includes('patch')&&path.includes('/cases/documents/'))||(failure.includes('audit')&&path.includes('/activities/documents/')))){
    if(failure.startsWith('lost'))await transport(input,options);throw Error('Synthetic lost acknowledgement');
   }
   return transport(input,options);
  };
  const save=()=>settings.saveCaseReminders(staff('manager'),'case',1,'1440,4320','manager-one','Synthetic deadline review');
  if(failure.startsWith('lost'))assert.equal((await save()).version,2);else await assert.rejects(save,error=>error instanceof crm.UnconfirmedMutation);
  assert.equal(stores.cases.get('case').version,failure==='unknown-patch'?1:2);globalThis.fetch=transport;
 }
 }finally{globalThis.fetch=transport;delete process.env.CRM_CASE_REMINDER_OFFSETS_ENABLED;}
});

test('first-response notice rechecks current assignment, policy and manager access before read',async()=>{
 const {createHash}=await import('node:crypto');const raw=JSON.stringify({timezone:'Asia/Karachi',days:[2],startMinute:540,endMinute:1020,targetMinutes:60}),hash=createHash('sha256').update(raw).digest('hex').slice(0,32);
 const setup=()=>{reset();process.env.CRM_FIRST_RESPONSE_ESCALATION_ENABLED='true';Object.assign(stores.leads.get('lead-one'),{$createdAt:'2030-01-01T04:00:00.000Z',owner:'',stage:'New',version:1});stores.staff.get('manager-one').firstResponsePolicy=raw;stores.notifications.set('first',{$id:'first',recipient:'manager-one',entityId:'lead-one',kind:'first-response',sourceId:'lead-one',sourceVersion:1,dueAt:'2030-01-01T04:00:00.000Z',policyHash:hash,title:'stored',body:'stored',read:false});};
 try{setup();assert.equal((await notices.noticesFor(staff('manager'),'',now)).notices.length,1);await notices.readNotice(staff('manager'),'first',now);assert.equal(stores.notifications.get('first').read,true);
  for(const mutate of [()=>stores.leads.get('lead-one').owner='counselor-one',()=>stores.leads.get('lead-one').stage='Contacted',()=>stores.leads.get('lead-one').version=2,()=>stores.staff.get('manager-one').firstResponsePolicy='',()=>stores.staff.get('manager-one').managerScope='team',()=>stores.staff.get('manager-one').revocationPending='pending',()=>stores.notifications.get('first').policyHash='wrong']){setup();mutate();assert.equal((await notices.noticesFor(staff('manager'),'',now)).notices.length,0);await assert.rejects(()=>notices.readNotice(staff('manager'),'first',now),e=>e.status===409);}
 }finally{delete process.env.CRM_FIRST_RESPONSE_ESCALATION_ENABLED;}
});

test('first-response inbox accepts only current bound completed long-schedule progress',async()=>{
 reset();process.env.CRM_FIRST_RESPONSE_ESCALATION_ENABLED='true';const {createHash}=await import('node:crypto'),raw=JSON.stringify({timezone:'Asia/Karachi',days:[0],startMinute:540,endMinute:541,targetMinutes:60}),hash=value=>createHash('sha256').update(value).digest('hex').slice(0,32),policyHash=hash(raw),id=hash(`first-response:lead-one:1:manager-one:${policyHash}`),lead=stores.leads.get('lead-one');Object.assign(lead,{$createdAt:'2028-01-01T00:00:00.000Z',owner:'',stage:'New',version:1});stores.staff.get('manager-one').firstResponsePolicy=raw;
 stores.notifications.set(id,{$id:id,recipient:'manager-one',entityId:'lead-one',kind:'first-response',sourceId:'lead-one',sourceVersion:1,dueAt:lead.$createdAt,policyHash,read:false});stores.first_response_progress.set(id,{$id:id,leadId:'lead-one',leadVersion:1,recipient:'manager-one',policyHash,startAt:lead.$createdAt,through:'2029-06-01T00:00:00.000Z',elapsedMs:'3600000',reached:true});
 try{assert.equal((await notices.noticesFor(staff('manager'),'',now)).notices.length,1);for(const [key,value] of [['recipient','other'],['policyHash','invalid'],['elapsedMs','1'],['through','2031-01-01T00:00:00.000Z'],['reached',false]]){const row=stores.first_response_progress.get(id),before=row[key];row[key]=value;assert.equal((await notices.noticesFor(staff('manager'),'',now)).notices.length,0);row[key]=before;}stores.first_response_progress.delete(id);assert.equal((await notices.noticesFor(staff('manager'),'',now)).notices.length,0);}
 finally{delete process.env.CRM_FIRST_RESPONSE_ESCALATION_ENABLED;}
});

test('team case reviewers are nominated and see only current active-team review notices',async()=>{
 reset();process.env.CRM_CASE_REMINDER_OFFSETS_ENABLED='true';process.env.CRM_TEAM_CASE_REVIEW_ENABLED='true';const settings=await vite.ssrLoadModule('/app/admin/case-reminders.server.ts');
 const manager={$id:'team-manager',name:'Synthetic team manager',role:'manager',active:true,managerScope:'team',teamId:'team-a'},other={...manager,$id:'other-manager',teamId:'team-b'};stores.staff.set(manager.$id,manager);stores.staff.set(other.$id,other);stores.crm_teams.set('team-a',{$id:'team-a',status:'active'});stores.leads.get('lead-one').teamId='team-a';const record={$id:'case',leadId:'lead-one',owner:'counselor-one',kind:'Education',stage:'Submitted',deadline:'2030-01-08T12:00:00.000Z',version:1};stores.cases.set('case',record);
 try{const options=await settings.caseReminderSettings(staff('manager'),'case');assert.ok(options.people.some(person=>person.id==='team-manager'));assert.ok(!options.people.some(person=>person.id==='other-manager'));await assert.rejects(()=>settings.saveCaseReminders(staff('manager'),'case',1,'10080','other-manager','Review'),rejects(403));const saved=await settings.saveCaseReminders(staff('manager'),'case',1,'10080','team-manager','Review');stores.notifications.set('review',{$id:'review',recipient:'team-manager',entityId:'lead-one',kind:'case-review',sourceId:'case',sourceVersion:saved.version,dueAt:now,reminderOffset:'10080',title:'Stored',body:'Stored',read:false});stores.notifications.set('foreign-kind',{$id:'foreign-kind',recipient:'team-manager',entityId:'lead-one',kind:'task',sourceId:'task-one',sourceVersion:1,dueAt:now});assert.equal((await notices.noticesFor(manager,'',now)).notices.length,1);await assert.rejects(()=>notices.readNotice(manager,'foreign-kind',now),rejects(403));await notices.readNotice(manager,'review',now);assert.equal(stores.notifications.get('review').read,true);stores.leads.get('lead-one').teamId='team-b';assert.equal((await notices.noticesFor(manager,'',now)).notices.length,0);await assert.rejects(()=>notices.readNotice(manager,'review',now),rejects(409));stores.leads.get('lead-one').teamId='team-a';stores.crm_teams.get('team-a').status='inactive';await assert.rejects(()=>notices.noticesFor(manager,'',now),rejects(403));}finally{delete process.env.CRM_CASE_REMINDER_OFFSETS_ENABLED;delete process.env.CRM_TEAM_CASE_REVIEW_ENABLED;}
});

test('assigned contact review inbox revalidates owner, recipient, evidence and feature gates',async()=>{
 const {createHash}=await import('node:crypto'),hash=value=>createHash('sha256').update(value).digest('hex').slice(0,32),raw=JSON.stringify({timezone:'Asia/Karachi',days:[2],startMinute:540,endMinute:1020,targetMinutes:60}),policyHash=hash(raw),id=hash(`assigned-first-contact:lead-one:1:counselor-one:manager-one:${policyHash}`);
 const setup=()=>{reset();process.env.CRM_ASSIGNED_FIRST_CONTACT_ESCALATION_ENABLED='true';process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED='true';Object.assign(stores.leads.get('lead-one'),{$createdAt:'2030-01-01T04:00:00.000Z',owner:'counselor-one',stage:'New',version:1});stores.staff.get('manager-one').firstResponsePolicy=raw;stores.notifications.set(id,{$id:id,recipient:'manager-one',entityId:'lead-one',kind:'assigned-first-contact',sourceId:'lead-one',sourceVersion:1,assignedOwner:'counselor-one',dueAt:'2030-01-01T04:00:00.000Z',policyHash,title:'stored',body:'stored',read:false});};
 try{setup();assert.equal((await notices.noticesFor(staff('manager'),'',now)).notices.length,1);await notices.readNotice(staff('manager'),id,now);assert.equal(stores.notifications.get(id).read,true);
  for(const mutate of [()=>stores.leads.get('lead-one').owner='counselor-two',()=>stores.leads.get('lead-one').stage='Contacted',()=>stores.leads.get('lead-one').version=2,()=>Object.assign(stores.leads.get('lead-one'),{firstConnectedAt:'2030-01-01T10:00:00Z',firstConnectedEvent:'event'}),()=>stores.staff.get('counselor-one').active=false,()=>stores.staff.get('manager-one').revocationPending='pending',()=>stores.notifications.get(id).assignedOwner='counselor-two',()=>delete process.env.CRM_ASSIGNED_FIRST_CONTACT_ESCALATION_ENABLED]){setup();mutate();assert.equal((await notices.noticesFor(staff('manager'),'',now)).notices.length,0);await assert.rejects(()=>notices.readNotice(staff('manager'),id,now),e=>e.status===409);}
 }finally{delete process.env.CRM_ASSIGNED_FIRST_CONTACT_ESCALATION_ENABLED;delete process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED;}
});

test('unread dashboard summary counts current scoped reminders and labels bounded scans partial',async()=>{
 reset();stores.notifications.clear();for(let i=0;i<101;i++){const id=`notice-${String(i).padStart(3,'0')}`;stores.notifications.set(id,{$id:id,recipient:'counselor-one',entityId:'lead-one',kind:'task',sourceId:'task-one',sourceVersion:1,dueAt:'2030-01-01T11:00:00.000Z',read:i%2===0});}
 const result=await notices.unreadReminderSummary(staff('counselor'),now);assert.equal(result.unread,50);assert.equal(result.partial,true);assert.equal(result.asOf,now);
 stores.notifications.clear();stores.notifications.set('visible',{$id:'visible',recipient:'counselor-one',entityId:'lead-one',kind:'task',sourceId:'task-one',sourceVersion:1,dueAt:'2030-01-01T11:00:00.000Z',read:false});stores.notifications.set('other',{$id:'other',recipient:'counselor-two',entityId:'lead-one',kind:'task',sourceId:'task-one',sourceVersion:1,dueAt:'2030-01-01T11:00:00.000Z',read:false});assert.deepEqual(await notices.unreadReminderSummary(staff('counselor'),now),{unread:1,partial:false,asOf:now});stores.leads.get('lead-one').owner='counselor-two';assert.equal((await notices.unreadReminderSummary(staff('counselor'),now)).unread,0);stores.staff.get('counselor-one').active=false;await assert.rejects(()=>notices.unreadReminderSummary(staff('counselor'),now),rejects(403));
});
test('appointment service booking is gated and bound to retry identity on mobile and web paths',async()=>{
 reset();const booking=await vite.ssrLoadModule('/app/admin/appointment-booking.server.ts'),operations=await vite.ssrLoadModule('/app/admin/operations.server.ts');
 const input=changes=>bookingForm({submissionId:'d21265d0-363f-4a4c-b777-0e67b36930da',serviceType:'Education',...changes});
 await assert.rejects(()=>booking.bookAppointment(staff('counselor'),'lead-one',input()),rejects(400));
 process.env.CRM_APPOINTMENT_SERVICE_TYPE_ENABLED='true';
 try{
  await assert.rejects(()=>booking.bookAppointment(staff('counselor'),'lead-one',input({serviceType:'Invalid'})),rejects(400));
  const record=await booking.bookAppointment(staff('counselor'),'lead-one',input());assert.equal(record.serviceType,'Education');
  assert.equal((await booking.bookAppointment(staff('counselor'),'lead-one',input())).$id,record.$id);
  await assert.rejects(()=>booking.bookAppointment(staff('counselor'),'lead-one',input({serviceType:'Immigration'})),rejects(409));
  reset();const web=bookingForm({serviceType:'Immigration'});const created=await operations.saveAppointment(staff('counselor'),web);assert.equal(created.serviceType,'Immigration');
  await assert.rejects(()=>operations.saveAppointment(staff('counselor'),bookingForm({id:created.$id,version:1,serviceType:'Education'})),rejects(400));
 }finally{delete process.env.CRM_APPOINTMENT_SERVICE_TYPE_ENABLED;}
});

function unreadRange(size) {
  reset();
  const row = stores.notifications.get('notice-one');
  stores.notifications.clear();
  for (let index = 0; index <= size; index++) {
    const id = 'reminder-' + index;
    stores.notifications.set(id, { ...row, $id: id, read: true });
  }
}

test('finding older unread skips read, stale and reassigned records and never changes task or read status', async () => {
  unreadRange(51);
  const person = staff('counselor');
  Object.assign(stores.notifications.get('reminder-3'), { read: false, sourceVersion: 2 });
  Object.assign(stores.notifications.get('reminder-27'), { read: false, sourceId: 'gone' });
  stores.notifications.get('reminder-51').read = false;
  const unchanged = structuredClone(stores);
  assert.deepEqual(await notices.findOlderUnread(person,'reminder-0',now),{after:'reminder-50',outcome:'found'});
  assert.deepEqual(stores, unchanged);
  const selected = await notices.noticesFor(person,'reminder-50',now);
  assert.deepEqual(selected.notices.map(item=>item.$id),['reminder-51']);
  await notices.readNotice(person,'reminder-51',now);
  const read = stores.notifications.get('reminder-51');
  assert.equal(read.read,true);
  assert.deepEqual(stores.tasks, unchanged.tasks);
  assert.equal(stores.notifications.get('reminder-3').read,false);
  await notices.readNotice(person,'reminder-51',now);
  assert.equal(stores.notifications.get('reminder-51'),read);
  assert.deepEqual(await notices.findOlderUnread(person,'reminder-0',now),{after:'reminder-50',outcome:'end'});
  read.read = false;
  stores.leads.get('lead-one').owner='counselor-two';
  assert.equal((await notices.findOlderUnread(person,'reminder-0',now)).outcome,'end');
});

test('four-page seek gives a resumable boundary without claiming nothing else remains', async () => {
  unreadRange(101);
  stores.notifications.get('reminder-101').read = false;
  const actor = staff('counselor');
  const limit = await notices.findOlderUnread(actor,'reminder-0',now);
  assert.deepEqual(limit,{after:'reminder-75',outcome:'more'});
  const page = await notices.noticesFor(actor,limit.after,now);
  assert.equal(page.next,'reminder-100');
  assert.deepEqual(await notices.findOlderUnread(actor,page.next,now),{after:'reminder-100',outcome:'found'});
  for(const invalid of ['', 'a/b', 'x'.repeat(37)]){
    await assert.rejects(notices.findOlderUnread(actor,invalid,now),rejects(400));
    await assert.rejects(notices.readNotice(actor,invalid,now),rejects(400));
  }
  await assert.rejects(notices.findOlderUnread(staff('editor'),'reminder-0',now),rejects(403));
});

test('an access change during unread discovery prevents a cursor being returned', async () => {
  unreadRange(2);
  stores.notifications.get('reminder-1').read=false;
  afterTaskRead=()=>{ stores.staff.get('counselor-one').revocationPending=true; };
  await assert.rejects(notices.findOlderUnread(staff('counselor'),'reminder-0',now),rejects(403));
  assert.equal(stores.notifications.get('reminder-1').read,false);
});

test('ordinary inbox reads and acknowledgement recheck access during a slow source read',async()=>{
  for (const action of ['list','mark']) {
    reset();
    afterTaskRead=()=>{stores.staff.get('counselor-one').revocationPending=true;};
    const operation=action==='list'
      ? notices.noticesFor(staff('counselor'),'',now)
      : notices.readNotice(staff('counselor'),'notice-one',now);
    await assert.rejects(operation,rejects(403));
    assert.equal(stores.notifications.get('notice-one').read,false);
    assert.equal(stores.tasks.get('task-one').status,'Open');
  }
});
