import test, { after, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const originalFetch=globalThis.fetch;
const originalEnv={...process.env};
const staff={ $id:'synthetic-manager',role:'manager',active:true };
const refresh=async()=>staff;
const isStatus=expected=>error=>error instanceof Response&&error.status===expected;
let vite,reports,leads,tasks,requests,audits,failAudit,repeatPage,ignoreTeamFilter,profiles,reassignDuringProfile,failProfiles;

function makeLead(index, fields={}){
 return {
  $id:String(index).padStart(5,'0'),$createdAt:'2030-01-01T00:00:00.000Z',
  name:'Synthetic',email:'lead@example.invalid',phone:'+123',stage:'New',
  country:'',owner:'',source:'Synthetic form',details:'Never exported',
  ...fields,
 };
}

before(async()=>{
 Object.assign(process.env,{APPWRITE_ENDPOINT:'http://127.0.0.1/v1',APPWRITE_PROJECT_ID:'synthetic',APPWRITE_DATABASE_ID:'synthetic',APPWRITE_API_KEY:'synthetic'});
 vite=await createServer({configFile:false,root,resolve:{alias:{'~':root+'app'}},server:{middlewareMode:true,hmr:false,ws:false},logLevel:'error'});
 reports=await vite.ssrLoadModule('/app/admin/reports.server.ts');
 globalThis.fetch=async(input,options)=>{
  const url=new URL(input);
  if(url.pathname.endsWith('/collections/crm_teams/documents/team-alpha'))return Response.json({status:'active'});
  if(url.pathname.endsWith('/collections/staff/documents/assigned'))return Response.json({$id:'assigned',name:'Synthetic counselor',active:true,teamId:'team-alpha'});
  if(url.pathname.endsWith('/collections/staff/documents/former'))return Response.json({$id:'former',name:'Former counselor',active:false,teamId:'team-alpha'});
  if(url.pathname.includes('/collections/staff/documents/'))return Response.json({}, {status:404});
  if(url.pathname.includes('/collections/lead_qualifications/documents/')){if(failProfiles)return Response.json({}, {status:503});const id=url.pathname.split('/').at(-1);if(reassignDuringProfile&&id===reassignDuringProfile){const row=leads.find(lead=>lead.$id===id);if(row)row.teamId='team-beta';reassignDuringProfile='';}return profiles[id]?Response.json(profiles[id]):Response.json({}, {status:404});}
  if(url.pathname.includes('/collections/leads/documents/')){const id=url.pathname.split('/').at(-1),row=leads.find(lead=>lead.$id===id);return row?Response.json(row):Response.json({}, {status:404});}
  if(url.pathname.endsWith('/collections/tasks/documents')){
   const queries=url.searchParams.getAll('queries[]').map(JSON.parse),limit=queries.find(q=>q.method==='limit').values[0],after=queries.find(q=>q.method==='cursorAfter')?.values[0],offset=queries.find(q=>q.method==='offset')?.values[0]??0,matching=tasks.filter(row=>queries.every(q=>q.method==='equal'?q.values.includes(row[q.attribute]):q.method==='or'?q.values.some(inner=>inner.method==='isNull'?row[inner.attribute]==null:inner.values.includes(row[inner.attribute])):true)),start=after?matching.findIndex(row=>row.$id===after)+1:offset;
   return Response.json({documents:matching.slice(start,start+limit),total:matching.length});
  }
  if(url.pathname.endsWith('/collections/leads/documents')){
   const queries=url.searchParams.getAll('queries[]').map(JSON.parse);
   const filters=Object.fromEntries(queries.map(item=>[item.method,item.values??item.attribute]));
   assert.ok(filters.orderAsc==='$id'||filters.orderDesc==='$createdAt');
   assert.ok(filters.limit[0]<=100);
   requests.push(filters);
   const matching=leads.filter(row=>queries.every(item=>{if(item.method==='equal'&&!(ignoreTeamFilter&&item.attribute==='teamId'))return item.values.includes(row[item.attribute]);if(item.method==='or')return item.values.some(q=>q.method==='isNull'?row[q.attribute]==null:q.values.includes(row[q.attribute]));if(item.method==='lessThanEqual')return row[item.attribute]<=item.values[0];return true;}));
   const start=filters.cursorAfter&&!repeatPage?matching.findIndex(lead=>lead.$id===filters.cursorAfter[0])+1:filters.offset?.[0]??0;
   const documents=matching.slice(start,start+filters.limit[0]).map(lead=>
    Object.fromEntries(filters.select.map(key=>[key,lead[key]])));
   // Deliberately inaccurate provider total, including for the cap cases.
   return Response.json({documents,total:filters.orderDesc||filters.lessThanEqual?matching.length:0});
  }
  if(url.pathname.endsWith('/collections/activities/documents')&&options.method==='POST'){
   if(failAudit)return Response.json({}, {status:503});
   audits.push(JSON.parse(options.body).data);
   return Response.json({$id:'synthetic-audit'});
  }
  throw new Error('Unexpected synthetic request');
 };
});
beforeEach(()=>{profiles={};failProfiles=false;reassignDuringProfile='';leads=[];tasks=[];requests=[];audits=[];failAudit=false;repeatPage=false;ignoreTeamFilter=false;});
after(async()=>{
 globalThis.fetch=originalFetch;
 await vite.close();
 for(const key of Object.keys(process.env))if(!(key in originalEnv))delete process.env[key];
 Object.assign(process.env,originalEnv);
});

test('inactive managers and roles outside management cannot read reports or export',async()=>{
 for(const denied of [{...staff,active:false},...['counselor','editor','publisher'].map(role=>({...staff,role}))]){
  await assert.rejects(()=>reports.operationalReport(denied),isStatus(403));
  await assert.rejects(()=>reports.exportLeads(denied,refresh),isStatus(403));
 }
 assert.equal(requests.length,0);
 assert.equal(audits.length,0);
 for(const role of ['owner','admin','manager']){
  assert.equal((await reports.operationalReport({...staff,role})).total,0);
 }
});

test('report scans across pages with only grouping fields and handles unusual labels',async()=>{
 leads=Array.from({length:103},(_,i)=>makeLead(i,{
  owner:i<60?'assigned':'',stage:i<10?'Converted':'New',
  source:i<50?'__proto__':i<90?'constructor':i%2?'':'Secondary',
  country:i<30?'Pakistan':'',
 }));
 const report=await reports.operationalReport(staff);
 assert.deepEqual([report.total,report.unassigned,report.converted,report.truncated],[103,43,10,false]);
 assert.deepEqual(report.sources.rows,[['__proto__',50],['constructor',40],['Secondary',7],['Unknown',6]]);
 assert.deepEqual(report.countries.rows,[['Unknown',73],['Pakistan',30]]);
 assert.equal(requests.length,2);
 assert.deepEqual(requests[0].select,['$id','$createdAt','stage','source','country','owner']);
 assert.deepEqual(requests[1].cursorAfter,['00099']);
 assert.equal(audits.length,0);
});

test('long breakdowns retain the sum in a remaining-groups row',async()=>{
 leads=Array.from({length:25},(_,i)=>makeLead(i,{source:'Source '+i}));
 const {sources}=await reports.operationalReport(staff);
 assert.equal(sources.rows.length,20);
 assert.equal(sources.remainder,5);
});

test('exactly 10,000 leads can be exported, while one more flags the report and prevents export',async()=>{
 leads=Array.from({length:reports.reportLimit},(_,i)=>makeLead(i));
 const exact=await reports.operationalReport(staff);
 assert.equal(exact.truncated,false);
 assert.equal(exact.total,10_000);
 assert.deepEqual(requests.at(-1).limit,[1]);
 const response=await reports.exportLeads(staff,refresh);
 assert.equal((await response.text()).split('\r\n').length,10_002);
 assert.equal(audits.length,1);
 leads.push(makeLead(10_000));
 const overflow=await reports.operationalReport(staff);
 assert.equal(overflow.total,10_000);
 assert.equal(overflow.truncated,true);
 await assert.rejects(()=>reports.exportLeads(staff,refresh),isStatus(413));
 assert.equal(audits.length,1);
});

test('inconsistent cursor data fails rather than returning partial totals or CSV',async()=>{
 leads=Array.from({length:101},(_,i)=>makeLead(i));
 repeatPage=true;
 await assert.rejects(()=>reports.operationalReport(staff),isStatus(503));
 await assert.rejects(()=>reports.exportLeads(staff,refresh),isStatus(503));
 assert.equal(audits.length,0);
});

test('CSV is an audited attachment with a field allowlist and formula-safe quoting',async()=>{
 leads=[makeLead(0,{name:'=1+1',source:'A "quote",\nnew line',country:'\u200b＋1'})];
 const response=await reports.exportLeads(staff,refresh);
 assert.equal(response.headers.get('cache-control'),'private, no-store');
 assert.equal(response.headers.get('content-disposition'),'attachment; filename="proconsulting-leads.csv"');
 assert.equal(response.headers.get('x-content-type-options'),'nosniff');
 const bytes=Buffer.from(await response.arrayBuffer());
 assert.deepEqual([...bytes.subarray(0,3)],[239,187,191]);
 const body=bytes.toString();
 assert.ok(body.includes('"'+"'"+'=1+1"'));
 assert.ok(body.includes('"A ""quote"",\nnew line"'));
 assert.ok(body.includes('"'+"'"+'\u200b＋1"'));
 assert.ok(body.includes('"'+"'"+'+123"'));
 assert.ok(!body.includes('Never exported'));
 assert.equal(requests[0].select.includes('details'),false);
 assert.equal(audits[0].actor,staff.$id);
 assert.deepEqual(JSON.parse(audits[0].details),{count:1});
 assert.equal(reports.csvCell('\tSynthetic'),'"'+"'"+'\tSynthetic"');
});

test('access is checked again and audit failure prevents releasing the file',async()=>{
 leads=[makeLead(0)];
 await assert.rejects(()=>reports.exportLeads(staff,async()=>({...staff,role:'counselor'})),isStatus(403));
 await assert.rejects(()=>reports.exportLeads(staff,async()=>({...staff,$id:'other'})),isStatus(403));
 assert.equal(audits.length,0);
 failAudit=true;
 await assert.rejects(()=>reports.exportLeads(staff,refresh),error=>error.status===503);
});


test('team aggregates filter every page and fail closed on mismatched rows or changed staff scope',async()=>{
 const actor={...staff,managerScope:'team',teamId:'team-alpha'};
 leads=[
  makeLead(0,{teamId:'team-beta',country:'Outside',source:'Outside',stage:'Converted'}),
  ...Array.from({length:101},(_,i)=>makeLead(i+1,{teamId:'team-alpha',country:'Italy',source:'In scope'})),
 ];
 const report=await reports.operationalReport(actor,async()=>actor);
 assert.equal(report.teamScoped,true);
 assert.equal(report.total,101);
 assert.equal(report.converted,0);
 assert.deepEqual(report.sources.rows,[['In scope',101]]);
 assert.deepEqual(report.countries.rows,[['Italy',101]]);
 assert.equal(requests.length,2);
 assert.ok(requests.every(q=>q.equal[0]==='team-alpha'&&!q.select.includes('email')));
 await assert.rejects(()=>reports.operationalReport(actor,async()=>({...actor,teamId:'team-beta'})),isStatus(403));
 ignoreTeamFilter=true;
 await assert.rejects(()=>reports.operationalReport(actor,async()=>actor),isStatus(503));
 await assert.rejects(()=>reports.exportLeads(actor,async()=>actor),isStatus(503));
});


test('team CSV independently scopes every page, audits release, and neutralizes spreadsheet cells',async()=>{
 const actor={...staff,managerScope:'team',teamId:'team-alpha'};
 leads=[
  makeLead(0,{teamId:'team-beta',email:'outside@example.invalid'}),
  ...Array.from({length:101},(_,i)=>makeLead(i+1,{teamId:'team-alpha',name:i===100?'=1+1':'Inside',email:'inside@example.invalid'})),
 ];
 const scoped=()=>reports.exportLeads(actor,async()=>actor);
 const response=await scoped();
 assert.match(response.headers.get('content-disposition'),/proconsulting-team-leads\.csv/);
 const csv=await response.text();
 assert.match(csv,/"'=1\+1"/);
 assert.doesNotMatch(csv,/outside@example\.invalid|teamId|Never exported/);
 assert.equal(csv.trim().split('\r\n').length,102);
 assert.equal(requests.length,2);
 assert.ok(requests.every(row=>row.equal[0]==='team-alpha'));
 assert.deepEqual(JSON.parse(audits[0].details),{count:101,scope:'team',teamId:'team-alpha'});
 await assert.rejects(()=>reports.exportLeads(actor,async()=>({...actor,teamId:'team-beta'})),isStatus(403));
 assert.equal(audits.length,1);
 let refreshCount=0;
 await assert.rejects(()=>reports.exportLeads(actor,async()=>++refreshCount===1?actor:{...actor,managerScope:'global'}),isStatus(403));
 failAudit=true;
 await assert.rejects(scoped,error=>error.status===503);
});
test('connection counts distinguish recorded, unknown and invalid evidence within team scope',async()=>{
 process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED='true';const actor={...staff,managerScope:'team',teamId:'team-alpha'};leads=[makeLead(0,{teamId:'team-alpha',$createdAt:'2020-01-01T00:00:00Z',firstConnectedAt:'2020-01-02T10:00:00.000Z',firstConnectedEvent:'event'}),makeLead(1,{teamId:'team-alpha'}),makeLead(2,{teamId:'team-alpha',$createdAt:'2020-01-01T00:00:00Z',firstConnectedAt:'invalid'}),makeLead(3,{teamId:'team-beta',firstConnectedAt:'2020-01-02T10:00:00.000Z',firstConnectedEvent:'foreign'})];
 try{const result=await reports.operationalReport(actor,async()=>actor);assert.deepEqual(result.connection,{recorded:1,unknown:1,invalid:1,timed:1,invalidTiming:0,averageHours:34});assert.equal(result.total,3);assert.ok(requests[0].select.includes('firstConnectedAt'));assert.ok(requests[0].select.includes('firstConnectedEvent'));}finally{delete process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED;}
});


test('connection timing uses only valid nonnegative elapsed durations in scope',async()=>{
 process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED='true';const actor={...staff,managerScope:'team',teamId:'team-alpha'};
 leads=[makeLead(0,{teamId:'team-alpha',$createdAt:'2020-01-01T00:00:00Z',firstConnectedAt:'2020-01-01T02:00:00.000Z',firstConnectedEvent:'a'}),makeLead(1,{teamId:'team-alpha',$createdAt:'2020-01-01T00:00:00Z',firstConnectedAt:'2020-01-01T06:00:00.000Z',firstConnectedEvent:'b'}),makeLead(2,{teamId:'team-alpha',$createdAt:'2020-01-01T00:00:00Z',firstConnectedAt:'2019-12-31T23:00:00.000Z',firstConnectedEvent:'c'}),makeLead(3,{teamId:'team-alpha',$createdAt:'invalid',firstConnectedAt:'2020-01-01T01:00:00.000Z',firstConnectedEvent:'d'}),makeLead(4,{teamId:'team-alpha'}),makeLead(5,{teamId:'team-beta',firstConnectedAt:'2020-01-10T00:00:00.000Z',firstConnectedEvent:'e'})];
 try{const result=await reports.operationalReport(actor,async()=>actor);assert.deepEqual(result.connection,{recorded:4,unknown:1,invalid:0,timed:2,invalidTiming:2,averageHours:4});assert.ok(requests[0].select.includes('$createdAt'));leads=leads.slice(2,5);assert.equal((await reports.operationalReport(actor,async()=>actor)).connection.averageHours,null);}finally{delete process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED;}
});


test('intake cohorts count UTC creation months and current source within team scope',async()=>{
 const now=new Date(), current=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),1)).toISOString(), previous=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-1,1)).toISOString(),old=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-12,1)).toISOString();
 const actor={...staff,managerScope:'team',teamId:'team-alpha'};
 leads=[makeLead(0,{$createdAt:current,teamId:'team-alpha',source:'Web'}),makeLead(1,{$createdAt:previous,teamId:'team-alpha',source:''}),makeLead(2,{$createdAt:'bad',teamId:'team-alpha'}),makeLead(3,{$createdAt:old,teamId:'team-alpha'}),makeLead(4,{$createdAt:new Date(now.getTime()+86400000).toISOString(),teamId:'team-alpha'}),makeLead(5,{$createdAt:current,teamId:'team-beta',source:'Foreign'})];
 const result=await reports.operationalReport(actor,async()=>actor);assert.equal(result.total,5);assert.equal(result.intake.months.length,12);assert.equal(result.intake.months[0].month,current.slice(0,7));assert.deepEqual(result.intake.months[0].sources.rows,[['Web',1]]);assert.deepEqual(result.intake.months[1].sources.rows,[['Unknown',1]]);assert.equal(result.intake.invalidCreationDates,1);assert.equal(result.intake.futureCreationDates,1);
});


test('intake period accepts only supported choices and includes the requested number of UTC months',async()=>{
 for(const value of ['3','6','12','24']){const period=reports.intakePeriod(value);const result=await reports.operationalReport(staff,refresh,period);assert.equal(result.intake.months.length,Number(value));}
 assert.equal(reports.intakePeriod(null),12);for(const value of ['', '0','13','012','3.0',' 3','NaN'])assert.throws(()=>reports.intakePeriod(value),isStatus(400));
});

test('intake CSV is scoped, audited, formula-safe and fails closed on access changes',async()=>{
 const actor={...staff,managerScope:'team',teamId:'team-alpha'};
 const current=new Date();current.setUTCDate(1);current.setUTCHours(0,0,0,0);
 leads=[makeLead(0,{$createdAt:current.toISOString(),teamId:'team-alpha',source:'=synthetic'}),makeLead(1,{$createdAt:current.toISOString(),teamId:'team-beta',source:'Outside'})];
 const response=await reports.exportIntake(actor,async()=>actor,3);
 assert.match(response.headers.get('cache-control'),/private, no-store/);assert.match(response.headers.get('content-disposition'),/proconsulting-intake/);
 const csv=await response.text();assert.match(csv,/"'=synthetic"/);assert.doesNotMatch(csv,/Outside/);assert.equal(csv.trim().split('\r\n').length,4);
 assert.deepEqual(JSON.parse(audits[0].details),{period:3,count:1,scope:'team',teamId:'team-alpha'});
 await assert.rejects(()=>reports.exportIntake({...staff,role:'counselor'},refresh,3),isStatus(403));
 await assert.rejects(()=>reports.exportIntake(actor,async()=>({...actor,teamId:'team-beta'}),3),isStatus(403));
 let count=0;await assert.rejects(()=>reports.exportIntake(actor,async()=>++count<3?actor:{...actor,active:false},3),isStatus(403));
 failAudit=true;await assert.rejects(()=>reports.exportIntake(actor,async()=>actor,3),error=>error.status===503);
});

test('intake CSV refuses incomplete scans before auditing or releasing data',async()=>{
 leads=Array.from({length:10001},(_,i)=>makeLead(i));
 await assert.rejects(()=>reports.exportIntake(staff,refresh,3),isStatus(413));
 assert.equal(audits.length,0);
});


test('workload report counts current open assignments only within team scope',async()=>{
 const actor={...staff,managerScope:'team',teamId:'team-alpha'};leads=[makeLead(0,{teamId:'team-alpha',owner:'assigned',stage:'New'}),makeLead(1,{teamId:'team-alpha',owner:'assigned',stage:'Counselled'}),makeLead(2,{teamId:'team-alpha',owner:'former',stage:'Nurture'}),makeLead(3,{teamId:'team-alpha',owner:'',stage:'Qualified'}),makeLead(4,{teamId:'team-alpha',owner:'assigned',stage:'Converted'}),makeLead(5,{teamId:'team-alpha',owner:'assigned',stage:'Archived'}),makeLead(6,{teamId:'team-alpha',owner:'assigned',stage:'bad'}),makeLead(7,{teamId:'team-beta',owner:'foreign',stage:'New'})];
 const result=await reports.workloadReport(actor,async()=>actor);assert.equal(result.total,7);assert.equal(result.active,4);assert.equal(result.unassigned,1);assert.equal(result.invalidStage,1);assert.deepEqual(result.rows,[{id:'assigned',name:'Synthetic counselor',active:true,total:2},{id:'former',name:'Former counselor',active:false,total:1}]);assert.ok(requests.every(q=>q.equal[0]==='team-alpha'));
 await assert.rejects(()=>reports.workloadReport({...staff,role:'counselor'},refresh),isStatus(403));await assert.rejects(()=>reports.workloadReport(actor,async()=>({...actor,teamId:'team-beta'})),isStatus(403));ignoreTeamFilter=true;await assert.rejects(()=>reports.workloadReport(actor,async()=>actor),isStatus(503));
});

test('workload retains missing staff and sums assignees beyond the first 20',async()=>{
 leads=Array.from({length:21},(_,i)=>makeLead(i,{owner:'missing-'+i,stage:'New'}));const result=await reports.workloadReport(staff,refresh);assert.equal(result.active,21);assert.equal(result.rows.length,20);assert.equal(result.remainder,1);assert.equal(result.rows[0].name,'Unavailable staff');assert.equal(result.rows[0].active,false);
});


test('workload enquiry drilldown filters owner, open stages and team on every page',async()=>{
 const actor={...staff,managerScope:'team',teamId:'team-alpha'};leads=[...Array.from({length:26},(_,i)=>makeLead(i,{teamId:'team-alpha',owner:'assigned',stage:'New'})),makeLead(26,{teamId:'team-alpha',owner:'assigned',stage:'Converted'}),makeLead(27,{teamId:'team-alpha',owner:'other',stage:'New'}),makeLead(28,{teamId:'team-beta',owner:'assigned',stage:'New'})];
 const first=await reports.workloadEnquiries(actor,async()=>actor,'assigned','1');assert.equal(first.total,26);assert.equal(first.records.length,25);assert.equal(first.hasMore,true);assert.deepEqual(Object.keys(first.records[0]).sort(),['country','id','name','service','stage']);const second=await reports.workloadEnquiries(actor,async()=>actor,'assigned','2');assert.equal(second.records.length,1);assert.equal(second.hasMore,false);
 await assert.rejects(()=>reports.workloadEnquiries(actor,async()=>actor,'../bad','1'),isStatus(400));await assert.rejects(()=>reports.workloadEnquiries({...staff,role:'counselor'},refresh,'assigned','1'),isStatus(403));await assert.rejects(()=>reports.workloadEnquiries(actor,async()=>({...actor,teamId:'team-beta'}),'assigned','1'),isStatus(403));ignoreTeamFilter=true;await assert.rejects(()=>reports.workloadEnquiries(actor,async()=>actor,'assigned','2'),isStatus(503));
});


test('unassigned workload drilldown includes empty and missing owners, not malformed or other-team records',async()=>{
 const actor={...staff,managerScope:'team',teamId:'team-alpha'};leads=[makeLead(0,{teamId:'team-alpha',owner:'',stage:'New'}),makeLead(1,{teamId:'team-alpha',owner:null,stage:'Counselled'}),makeLead(2,{teamId:'team-alpha',owner:' ',stage:'New'}),makeLead(3,{teamId:'team-alpha',owner:'',stage:'Converted'}),makeLead(4,{teamId:'team-beta',owner:'',stage:'New'})];
 const report=await reports.workloadReport(actor,async()=>actor);assert.equal(report.unassigned,2);assert.ok(report.rows.some(row=>row.id===' '&&row.name==='Unavailable staff'));const page=await reports.workloadEnquiries(actor,async()=>actor,'-','1');assert.equal(page.total,2);assert.deepEqual(page.records.map(row=>row.id),['00000','00001']);await assert.rejects(()=>reports.workloadEnquiries(actor,async()=>({...actor,active:false}),'-','1'),isStatus(403));ignoreTeamFilter=true;await assert.rejects(()=>reports.workloadEnquiries(actor,async()=>actor,'-','1'),isStatus(503));
});


test('task deadline report classifies scoped open records and rejects restricted roles',async()=>{
 const now=Date.now();tasks=[{$id:'a',owner:'assigned',status:'Open',dueAt:new Date(now-3600000).toISOString()},{$id:'b',owner:'assigned',status:'Open',dueAt:new Date(now+3600000).toISOString()},{$id:'c',owner:'former',status:'Open',dueAt:new Date(now+172800000).toISOString()},{$id:'d',owner:'',status:'Open',dueAt:'invalid'},{$id:'e',owner:'assigned',status:'Completed',dueAt:new Date(now-3600000).toISOString()}];
 const result=await reports.taskDeadlineReport(staff,refresh);assert.equal(result.count,4);assert.deepEqual(result.totals,{overdue:1,next24:1,later:1,invalid:1});assert.equal(result.rows.find(row=>row.id==='assigned').name,'Synthetic counselor');assert.equal(result.rows.find(row=>row.id==='').name,'Unassigned');assert.equal(result.rows.find(row=>row.id==='former').active,false);
 await assert.rejects(()=>reports.taskDeadlineReport({...staff,role:'counselor'},refresh),isStatus(403));await assert.rejects(()=>reports.taskDeadlineReport({...staff,managerScope:'team',teamId:'team-alpha'},refresh),isStatus(403));await assert.rejects(()=>reports.taskDeadlineReport(staff,async()=>({...staff,active:false})),isStatus(403));
});

test('task deadline report flags truncation after 10,000 records',async()=>{
 tasks=Array.from({length:10001},(_,i)=>({$id:String(i).padStart(5,'0'),owner:'assigned',status:'Open',dueAt:'invalid'}));const result=await reports.taskDeadlineReport(staff,refresh);assert.equal(result.count,10000);assert.equal(result.totals.invalid,10000);assert.equal(result.truncated,true);
});


test('deadline task list enforces current management access, owner and open status with pagination',async()=>{
 tasks=[...Array.from({length:26},(_,i)=>({$id:String(i).padStart(5,'0'),title:'Synthetic task',leadId:'lead',owner:'assigned',status:'Open',dueAt:'2030-01-01T00:00:00Z'})),{$id:'x',title:'Closed',leadId:'lead',owner:'assigned',status:'Completed',dueAt:''},{$id:'y',title:'Other',leadId:'lead',owner:'other',status:'Open',dueAt:''},{$id:'z',title:'Unassigned',leadId:'lead',owner:'',status:'Open',dueAt:''},{$id:'zz',title:'Legacy',leadId:'lead',owner:null,status:'Open',dueAt:''}];
 const first=await reports.taskDeadlineEntries(staff,refresh,'assigned','1');assert.equal(first.total,26);assert.equal(first.records.length,25);assert.equal(first.hasMore,true);assert.equal((await reports.taskDeadlineEntries(staff,refresh,'assigned','2')).records.length,1);const unassigned=await reports.taskDeadlineEntries(staff,refresh,'-','1');assert.equal(unassigned.total,2);await assert.rejects(()=>reports.taskDeadlineEntries({...staff,role:'counselor'},refresh,'assigned','1'),isStatus(403));await assert.rejects(()=>reports.taskDeadlineEntries(staff,async()=>({...staff,active:false}),'assigned','1'),isStatus(403));await assert.rejects(()=>reports.taskDeadlineEntries(staff,refresh,'../bad','1'),isStatus(400));
});

test('filtered deadline lists use the report date semantics for legacy offsets and invalid dates',async()=>{
 const now=Date.now();tasks=[{$id:'a',owner:'assigned',status:'Open',title:'Overdue',leadId:'lead',dueAt:new Date(now-3600000).toISOString().replace('Z','+00:00')},{$id:'b',owner:'assigned',status:'Open',title:'Soon',leadId:'lead',dueAt:new Date(now+3600000).toISOString()},{$id:'c',owner:'assigned',status:'Open',title:'Later',leadId:'lead',dueAt:new Date(now+172800000).toISOString()},{$id:'d',owner:'assigned',status:'Open',title:'Invalid',leadId:'lead',dueAt:'2020-01-01'},{$id:'e',owner:'other',status:'Open',title:'Other',leadId:'lead',dueAt:new Date(now-3600000).toISOString()}];
 for(const [filter,title] of [['overdue','Overdue'],['next24','Soon'],['later','Later'],['invalid','Invalid']]){const result=await reports.taskDeadlineEntries(staff,refresh,'assigned','1',filter);assert.equal(result.total,1);assert.equal(result.records[0].title,title);assert.equal(result.filter,filter);assert.equal(result.truncated,false);}
 await assert.rejects(()=>reports.taskDeadlineEntries(staff,refresh,'assigned','1','bad'),isStatus(400));await assert.rejects(()=>reports.taskDeadlineEntries(staff,async()=>({...staff,active:false}),'assigned','1','overdue'),isStatus(403));
});

test('filtered task owner lists disclose a truncated scan',async()=>{
 tasks=Array.from({length:10001},(_,i)=>({$id:String(i).padStart(5,'0'),owner:'assigned',status:'Open',dueAt:'invalid',title:'Synthetic',leadId:'lead'}));const result=await reports.taskDeadlineEntries(staff,refresh,'assigned','1','invalid');assert.equal(result.total,10000);assert.equal(result.records.length,25);assert.equal(result.hasMore,true);assert.equal(result.truncated,true);
});


test('aged enquiry view filters record update age and current team with safe pagination',async()=>{
 const actor={...staff,managerScope:'team',teamId:'team-alpha'},old=new Date(Date.now()-100*86400000).toISOString(),recent=new Date().toISOString();leads=[...Array.from({length:26},(_,i)=>makeLead(i,{$updatedAt:old,teamId:'team-alpha',stage:'New'})),makeLead(26,{$updatedAt:recent,teamId:'team-alpha',stage:'New'}),makeLead(27,{$updatedAt:old,teamId:'team-alpha',stage:'Converted'}),makeLead(28,{$updatedAt:old,teamId:'team-beta',stage:'New'})];
 const first=await reports.agedEnquiries(actor,async()=>actor,30,'1');assert.equal(first.total,26);assert.equal(first.records.length,25);assert.equal(first.hasMore,true);assert.equal((await reports.agedEnquiries(actor,async()=>actor,30,'2')).records.length,1);assert.ok(first.records.every(row=>row.updatedAt===old));
 assert.equal(reports.enquiryAge(null),30);for(const value of ['0','31','030','-1'])assert.throws(()=>reports.enquiryAge(value),isStatus(400));await assert.rejects(()=>reports.agedEnquiries({...staff,role:'counselor'},refresh,30,'1'),isStatus(403));await assert.rejects(()=>reports.agedEnquiries(actor,async()=>({...actor,teamId:'team-beta'}),30,'1'),isStatus(403));ignoreTeamFilter=true;await assert.rejects(()=>reports.agedEnquiries(actor,async()=>actor,30,'2'),isStatus(503));
});


test('lost reasons are scoped, bounded and exclude free text',async()=>{
 process.env.CRM_LEAD_QUALIFICATION_ENABLED='true';process.env.CRM_LOST_REASON_REPORT_ENABLED='true';
 try{
  leads=[makeLead(1,{stage:'Lost',teamId:'team-alpha'}),makeLead(2,{stage:'Lost',teamId:'team-alpha'}),makeLead(3,{stage:'Lost',teamId:'team-beta'}),makeLead(4,{stage:'New',teamId:'team-alpha'})];
  profiles['00001']={leadId:'00001',version:1,lostReason:'cost',details:'private synthetic note'};profiles['00003']={leadId:'00003',version:1,lostReason:'timing'};
  const team={...staff,managerScope:'team',teamId:'team-alpha'};const report=await reports.lostReasonReport(team,async()=>team);
  assert.equal(report.lost,2);assert.equal(report.counts.cost,1);assert.equal(report.counts.missing,1);assert.equal(report.counts.timing,0);assert.ok(!JSON.stringify(report).includes('private synthetic note'));
  failProfiles=true;await assert.rejects(()=>reports.lostReasonReport(team,async()=>team));failProfiles=false;
  reassignDuringProfile='00001';const moved=await reports.lostReasonReport(team,async()=>team);assert.equal(moved.changed,1);assert.equal(moved.counts.cost,0);
  await assert.rejects(()=>reports.lostReasonReport({...staff,role:'counselor'},refresh),isStatus(403));
  await assert.rejects(()=>reports.lostReasonReport(team,async()=>({...team,teamId:'team-beta'})),isStatus(403));
  leads=Array.from({length:501},(_,i)=>makeLead(i,{stage:'Lost'}));const capped=await reports.lostReasonReport(staff,refresh);assert.equal(capped.selected,500);assert.equal(capped.lost,501);assert.equal(capped.limited,true);
 }finally{delete process.env.CRM_LEAD_QUALIFICATION_ENABLED;delete process.env.CRM_LOST_REASON_REPORT_ENABLED;}
});
test('detailed lead export is explicit, scoped, bounded and includes saved source details',async()=>{
 const previous=process.env.CRM_DETAILED_LEAD_EXPORT_ENABLED;try{delete process.env.CRM_DETAILED_LEAD_EXPORT_ENABLED;await assert.rejects(()=>reports.exportLeads(staff,refresh,true),isStatus(404));process.env.CRM_DETAILED_LEAD_EXPORT_ENABLED='true';const detail=JSON.stringify({espo:{raw:{syntheticField:'Synthetic source content'}}});leads=[makeLead(0,{details:detail,version:3})];const response=await reports.exportLeads(staff,refresh,true);const text=await response.text();assert.ok(text.includes('"details"'));assert.ok(text.includes('Synthetic source content'));assert.ok(requests.at(-1).select.includes('details'));assert.deepEqual(JSON.parse(audits.at(-1).details),{count:1,detailed:true});assert.match(response.headers.get('content-disposition'),/detailed/);await assert.rejects(()=>reports.exportLeads({...staff,managerScope:'team',teamId:'team-alpha'},async()=>({...staff,managerScope:'team',teamId:'team-alpha'}),true),isStatus(403));leads=[makeLead(0,{details:'x'.repeat(2000)})];await assert.rejects(()=>reports.exportLeads(staff,refresh,true,1024),isStatus(413));assert.equal(audits.length,1);}finally{if(previous===undefined)delete process.env.CRM_DETAILED_LEAD_EXPORT_ENABLED;else process.env.CRM_DETAILED_LEAD_EXPORT_ENABLED=previous;}
});
test('lead export rechecks global access after its audit before returning records',async()=>{leads=[makeLead(0)];let calls=0;await assert.rejects(()=>reports.exportLeads(staff,async()=>++calls===1?staff:{...staff,active:false}),isStatus(403));assert.equal(audits.length,1);});

test('detailed export expands Espo fields without losing raw details or mixing headers',async()=>{const old=process.env.CRM_DETAILED_LEAD_EXPORT_ENABLED;process.env.CRM_DETAILED_LEAD_EXPORT_ENABLED='true';try{const raw=(header,row)=>JSON.stringify({espo:{kind:'espo-lead-v1',raw:{header,row}}});leads=[makeLead(0,{details:raw(['custom','shared'],['=1+1','Original'])}),makeLead(1,{details:raw(['another','shared'],['Second','Other'])}),makeLead(2,{details:JSON.stringify({espo:{kind:'espo-lead-v1',raw:{header:['bad'],row:[]}}})})];const result=await reports.exportLeads(staff,refresh,true),csv=await result.text();assert.ok(csv.includes('"Espo: custom"'));assert.ok(csv.includes('"Espo: another"'));assert.ok(csv.includes('"Espo: shared"'));assert.ok(csv.includes('"available"'));assert.ok(csv.includes('"not available"'));assert.ok(csv.includes("\"'=1+1\""));assert.ok(csv.includes('""header""'));assert.ok(csv.includes('Original'));}finally{if(old===undefined)delete process.env.CRM_DETAILED_LEAD_EXPORT_ENABLED;else process.env.CRM_DETAILED_LEAD_EXPORT_ENABLED=old;}});
test('detailed export refuses an expanded CSV exceeding its size limit before auditing',async()=>{const old=process.env.CRM_DETAILED_LEAD_EXPORT_ENABLED;process.env.CRM_DETAILED_LEAD_EXPORT_ENABLED='true';try{const header=Array.from({length:18},(_,i)=>`field_${i}_long`),row=header.map(()=>'');leads=[makeLead(0,{details:JSON.stringify({espo:{kind:'espo-lead-v1',raw:{header,row}}})})];await assert.rejects(()=>reports.exportLeads(staff,refresh,true,1024),isStatus(413));assert.equal(audits.length,0);}finally{if(old===undefined)delete process.env.CRM_DETAILED_LEAD_EXPORT_ENABLED;else process.env.CRM_DETAILED_LEAD_EXPORT_ENABLED=old;}});

test('current conversion cohorts use explicit UTC creation denominators and exclude marked duplicates',async()=>{process.env.CRM_COHORT_CONVERSION_ENABLED='true';try{const now=new Date(),current=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),1)).toISOString(),future=new Date(now.getTime()+86400000).toISOString();leads=[makeLead(1,{$createdAt:current,stage:'Converted',source:'=Synthetic'}),makeLead(2,{$createdAt:current,stage:'Lost',source:'=Synthetic'}),makeLead(3,{$createdAt:current,stage:'Won',source:''}),makeLead(4,{$createdAt:current,stage:'Converted',duplicateOf:'one'}),makeLead(5,{$createdAt:current,duplicateOf:42}),makeLead(6,{$createdAt:'bad'}),makeLead(7,{$createdAt:future})];const result=await reports.cohortConversionReport(staff,refresh,3),month=result.months[0];assert.deepEqual([month.total,month.converted,result.markedDuplicates,result.invalidDuplicateMarkers,result.invalidDates,result.futureDates],[3,1,1,1,1,1]);assert.deepEqual(month.sources.find(row=>row.source==='=Synthetic'),{source:'=Synthetic',total:2,converted:1});const output=await reports.exportCohortConversion(staff,refresh,3),csv=await output.text();assert.match(csv,/"'=Synthetic"/);assert.doesNotMatch(csv,/lead@example.invalid/);assert.equal(audits.length,1);}finally{delete process.env.CRM_COHORT_CONVERSION_ENABLED;}});
test('cohort report enforces scope, revocation and complete-scan export',async()=>{process.env.CRM_COHORT_CONVERSION_ENABLED='true';try{const team={...staff,managerScope:'team',teamId:'team-alpha'},now=new Date().toISOString();leads=[makeLead(1,{$createdAt:now,teamId:'team-alpha',stage:'Converted'}),makeLead(2,{$createdAt:now,teamId:'team-beta',stage:'Converted'})];const report=await reports.cohortConversionReport(team,async()=>team,3);assert.equal(report.scanned,1);assert.equal(report.months[0].converted,1);await assert.rejects(()=>reports.cohortConversionReport({...staff,role:'counselor'},refresh,3),isStatus(403));await assert.rejects(()=>reports.cohortConversionReport(team,async()=>({...team,teamId:'team-beta'}),3),isStatus(403));await assert.rejects(()=>reports.cohortConversionReport(team,async()=>({...team,revocationPending:true}),3),isStatus(403));ignoreTeamFilter=true;await assert.rejects(()=>reports.cohortConversionReport(team,async()=>team,3),isStatus(503));ignoreTeamFilter=false;leads=Array.from({length:10001},(_,i)=>makeLead(i,{$createdAt:now}));assert.equal((await reports.cohortConversionReport(staff,refresh,3)).truncated,true);await assert.rejects(()=>reports.exportCohortConversion(staff,refresh,3),isStatus(413));assert.equal(audits.length,0);}finally{delete process.env.CRM_COHORT_CONVERSION_ENABLED;}});
test('cohort source overflow preserves numerator and denominator totals',async()=>{process.env.CRM_COHORT_CONVERSION_ENABLED='true';try{const now=new Date().toISOString();leads=Array.from({length:25},(_,i)=>makeLead(i,{$createdAt:now,source:'Source '+i,stage:i%2?'New':'Converted'}));const result=await reports.cohortConversionReport(staff,refresh,3),month=result.months[0];assert.equal(month.sources.length,20);assert.equal(month.sources.reduce((sum,row)=>sum+row.total,0)+month.remainder.total,25);assert.equal(month.sources.reduce((sum,row)=>sum+row.converted,0)+month.remainder.converted,13);failAudit=true;await assert.rejects(()=>reports.exportCohortConversion(staff,refresh,3));}finally{delete process.env.CRM_COHORT_CONVERSION_ENABLED;}});
test('cohort export does not release a file if access changes after audit',async()=>{process.env.CRM_COHORT_CONVERSION_ENABLED='true';try{leads=[makeLead(1,{$createdAt:new Date().toISOString(),stage:'Converted'})];let reads=0;await assert.rejects(()=>reports.exportCohortConversion(staff,async()=>++reads===3?{...staff,active:false}:staff,3),isStatus(403));assert.equal(audits.length,1);}finally{delete process.env.CRM_COHORT_CONVERSION_ENABLED;}});
test('cohort campaign labels include only opted-in valid attribution with bounded aggregate export',async()=>{process.env.CRM_COHORT_CONVERSION_ENABLED='true';try{const now=new Date().toISOString();leads=[makeLead(1,{$createdAt:now,stage:'Converted',details:JSON.stringify({campaignConsent:'yes',campaignName:'Autumn'})}),makeLead(2,{$createdAt:now,stage:'New',details:JSON.stringify({campaignConsent:'yes',campaignName:'Autumn'})}),makeLead(3,{$createdAt:now,stage:'Converted',details:JSON.stringify({campaignName:'Unconsented'})}),makeLead(4,{$createdAt:now,stage:'New',details:'invalid'})];const report=await reports.cohortConversionReport(staff,refresh,3),rows=report.months[0].campaigns;assert.deepEqual(rows.find(row=>row.campaign==='Autumn'),{campaign:'Autumn',total:2,converted:1});assert.deepEqual(rows.find(row=>row.campaign===''),{campaign:'',total:2,converted:1});assert.ok(!JSON.stringify(report).includes('Unconsented'));const output=await reports.exportCohortConversion(staff,refresh,3),csv=await output.text();assert.match(csv,/Autumn/);assert.match(csv,/Campaign not provided/);assert.doesNotMatch(csv,/Unconsented|lead@example.invalid/);}finally{delete process.env.CRM_COHORT_CONVERSION_ENABLED;}});
test('lost reason aggregate export requires complete scoped scan, audit and current access',async()=>{process.env.CRM_LEAD_QUALIFICATION_ENABLED='true';process.env.CRM_LOST_REASON_REPORT_ENABLED='true';process.env.CRM_LOST_REASON_EXPORT_ENABLED='true';try{leads=[makeLead(1,{stage:'Lost',teamId:'team-alpha'}),makeLead(2,{stage:'Lost',teamId:'team-beta'})];profiles['00001']={leadId:'00001',version:1,lostReason:'cost',details:'private synthetic note'};const team={...staff,managerScope:'team',teamId:'team-alpha'},response=await reports.exportLostReasons(team,async()=>team),csv=await response.text();assert.match(csv,/"cost","1"/);assert.doesNotMatch(csv,/private synthetic note|lead@example.invalid/);assert.equal(audits.length,1);let calls=0;await assert.rejects(()=>reports.exportLostReasons(team,async()=>++calls===3?{...team,active:false}:team),isStatus(403));leads=Array.from({length:501},(_,i)=>makeLead(i,{stage:'Lost'}));const before=audits.length;await assert.rejects(()=>reports.exportLostReasons(staff,refresh),isStatus(409));assert.equal(audits.length,before);await assert.rejects(()=>reports.exportLostReasons({...staff,role:'counselor'},refresh),isStatus(403));}finally{delete process.env.CRM_LEAD_QUALIFICATION_ENABLED;delete process.env.CRM_LOST_REASON_REPORT_ENABLED;delete process.env.CRM_LOST_REASON_EXPORT_ENABLED;}});

test('deadline detail keeps the summary cutoff through midnight, filters and pages',async()=>{
 const anchor=Date.now()-3600000, stamp=new Date(anchor).toISOString();
 tasks=Array.from({length:26},(_,index)=>({$id:String(index).padStart(3,'0'),owner:'assigned',status:'Open',title:'Synthetic',leadId:'lead',dueAt:new Date(anchor+(index===25?86400000:0)).toISOString()}));
 const first=await reports.taskDeadlineEntries(staff,refresh,'assigned','1','next24',stamp);
 const second=await reports.taskDeadlineEntries(staff,refresh,'assigned','2','next24',stamp);
 assert.equal(first.asOf,stamp);assert.equal(second.asOf,stamp);assert.equal(first.total,26);assert.equal(second.records.length,1);
 assert.equal((await reports.taskDeadlineEntries(staff,refresh,'assigned','1','overdue',stamp)).total,0);
 assert.equal((await reports.taskDeadlineEntries(staff,refresh,'assigned','1','all',stamp)).asOf,stamp);
 for(const bad of ['',stamp.slice(0,-1),'bad',new Date(Date.now()-90000000).toISOString(),new Date(Date.now()+120000).toISOString()]){
  await assert.rejects(()=>reports.taskDeadlineEntries(staff,refresh,'assigned','1','next24',bad),isStatus(400));
 }
});

test('UTC creation windows reconcile older, invalid, future and unknown connection dates',async()=>{
  process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED='true';
  try {
    const date=new Date();
    const then=Date.UTC(date.getUTCFullYear(),date.getUTCMonth()-2,1);
    const start=new Date(then).toISOString();
    const earlier=new Date(then-1).toISOString();
    const event={firstConnectedEvent:'ok',firstConnectedAt:new Date(then+20000).toISOString()};
    leads=[
      makeLead(1,{$createdAt:start,...event}),
      makeLead(2,{$createdAt:earlier,...event}),
      makeLead(3,{$createdAt:'2024-02-30T00:00:00Z',...event}),
      makeLead(4,{$createdAt:'2999-01-01T00:00:00Z'}),
      makeLead(5,{$createdAt:start,...event,firstConnectedAt:'2999-01-01T00:00:00Z'}),
      makeLead(6,{$createdAt:start,...event,firstConnectedAt:'2020-02-31T01:00:00Z'}),
      makeLead(7,{$createdAt:start}),
    ];
    const result=await reports.operationalReport(staff,refresh,3,3);
    assert.deepEqual(result.intake.coverage,{months:3,startMonth:start.slice(0,7),endMonth:date.toISOString().slice(0,7),included:4,earlier:1,invalid:1,future:1});
    assert.deepEqual(result.connectionCoverage,result.intake.coverage);
    assert.equal(result.intake.months[2].total,4);
    assert.deepEqual(result.connection,{recorded:2,unknown:1,invalid:1,timed:1,invalidTiming:1,averageHours:20/3600});
    const all=await reports.operationalReport(staff,refresh);
    assert.equal(all.connectionCoverage.included,7);
    assert.equal(all.connection.invalidTiming,2);
    assert.equal(all.connection.timed,2);
    assert.equal(all.connection.recorded+all.connection.invalid+all.connection.unknown,7);
    await assert.rejects(()=>reports.operationalReport(staff,refresh,12,4),isStatus(400));
    await assert.rejects(()=>reports.operationalReport(staff,async()=>({...staff,revocationPending:true})),isStatus(403));
    await assert.rejects(()=>reports.operationalReport(staff,async()=>({...staff,$id:'other'})),isStatus(403));
  } finally {delete process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED;}
});

test('intake CSV is bound to current scope, months and distribution, even when totals match',async()=>{
  const now=new Date(),date=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-1,1)).toISOString();
  leads=Array.from({length:24},(_,n)=>makeLead(n,{teamId:'team-alpha',$createdAt:date,source:'Fictional '+n}));
  const team={...staff,managerScope:'team',teamId:'team-alpha'},same=async()=>team;
  const report=await reports.operationalReport(team,same,3);
  const {months,snapshot}=report.intake;
  assert.equal(months[1].sources.rows.length,20);
  assert.equal(months[1].sources.remainder,4);
  assert.equal(months[1].total,24);
  const response=await reports.exportIntake(team,same,3,snapshot);
  assert.equal(response.headers.get('X-Report-Snapshot'),snapshot);
  const csv=await response.text();
  assert.match(csv,/"Remaining sources","4","24","0","0","team","3","24","0","24"/);
  assert.equal(csv.split('"No enquiries"').length-1,2);
  await assert.rejects(()=>reports.exportIntake(staff,refresh,3,snapshot),isStatus(409));
  await assert.rejects(()=>reports.exportIntake(team,same,6,snapshot),isStatus(409));
  leads[0].source='Another source';
  await assert.rejects(()=>reports.exportIntake(team,same,3,snapshot),isStatus(409));
  assert.equal(audits.length,1);
  let checks=0;
  await assert.rejects(()=>reports.exportIntake(staff,async()=>++checks===3?{...staff,revocationPending:true}:staff,3),isStatus(403));
});

test('loss snapshot uses creation cohort, filtered before selection, and rejects changed reasons and actor scope', async()=>{
  process.env.CRM_LOST_REASON_REPORT_ENABLED='true';
  process.env.CRM_LEAD_QUALIFICATION_ENABLED='true';
  process.env.CRM_LOST_REASON_EXPORT_ENABLED='true';
  try{
    const now=new Date(),recent=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-1,1)).toISOString();
    const team={...staff,managerScope:'team',teamId:'team-alpha'},same=async()=>team;
    leads=Array.from({length:501},(_,n)=>makeLead(n,{stage:'Lost',teamId:'team-alpha',$createdAt:'2019-02-01T00:00:00Z'}));
    leads.push(makeLead(501,{stage:'Lost',teamId:'team-alpha',$createdAt:recent}),makeLead(502,{stage:'Lost',teamId:'team-alpha',$createdAt:recent}),makeLead(503,{stage:'Lost',teamId:'team-beta',$createdAt:recent}),makeLead(504,{teamId:'team-alpha',$createdAt:recent}),makeLead(505,{stage:'Lost',teamId:'team-alpha',$createdAt:'bad'}));
    profiles['00501']={leadId:'00501',version:1,lostReason:'cost',details:'Fictional note'};
    const report=await reports.lostReasonReport(team,same,3);
    assert.equal(report.lost,2);
    assert.equal(report.selected,2);
    assert.equal(report.coverage.included,3);
    assert.equal(report.coverage.earlier,501);
    assert.equal(report.coverage.invalid,1);
    assert.equal(report.counts.cost,1);
    assert.equal(report.counts.missing,1);
    assert.equal(report.limited,false);
    const csv=await (await reports.exportLostReasons(team,same,3,report.snapshot)).text();
    assert.match(csv,/"cost","1","505","2","team","3"/);
    assert.doesNotMatch(csv,/Fictional note|00501|Synthetic/);
    await assert.rejects(()=>reports.exportLostReasons(team,same,6,report.snapshot),isStatus(409));
    profiles['00501'].lostReason='timing';
    await assert.rejects(()=>reports.exportLostReasons(team,same,3,report.snapshot),isStatus(409));
    reassignDuringProfile='00501';
    await assert.rejects(()=>reports.exportLostReasons(team,same,3),isStatus(409));
    await assert.rejects(()=>reports.lostReasonReport(team,async()=>({...team,revocationPending:true}),3),isStatus(403));
    assert.equal(audits.length,1);
  }finally{delete process.env.CRM_LEAD_QUALIFICATION_ENABLED;delete process.env.CRM_LOST_REASON_REPORT_ENABLED;delete process.env.CRM_LOST_REASON_EXPORT_ENABLED;}
});

test('workload review pages reconcile assigned, unassigned and unavailable records without aliasing the queue',async()=>{
 const list=Array.from({length:42},(_,index)=>makeLead(index,{owner:'staff-'+String(index).padStart(2,'0')}));
 leads=[...list,makeLead(42,{owner:'staff-41'}),makeLead(43,{owner:'-'}),makeLead(44,{owner:'../other'}),makeLead(45)];
 const pages=await Promise.all(['1','2','3'].map(n=>reports.workloadReport(staff,refresh,n)));
 assert.deepEqual(pages.map(p=>[p.page,p.owners,p.rows.length,p.hasMore]),[[1,43,20,true],[2,43,20,true],[3,43,3,false]]);
 const rows=pages.flatMap(p=>p.rows);
 assert.equal(new Set(rows.map(row=>row.id)).size,43);
 assert.equal(rows.filter(row=>row.id===' ').length,1);
 assert.equal(rows.find(row=>row.id===' ').total,2);
 assert.ok(!rows.some(r=>r.id==='-'||r.id==='../other'));
 for(const p of pages)assert.equal(p.rows.reduce((n,r)=>n+r.total,0)+p.remainder+p.unassigned,p.active);
 assert.equal((await reports.workloadEnquiries(staff,refresh,'-','1')).total,1);
 for(const value of ['0','501','01','-1','1.2'])await assert.rejects(()=>reports.workloadReport(staff,refresh,value),isStatus(400));
});
test('owner identity is resolved only for matching work in the current team',async()=>{
 const actor={...staff,managerScope:'team',teamId:'team-alpha'};
 leads=[makeLead(0,{teamId:'team-alpha',owner:'assigned'}),makeLead(1,{teamId:'team-beta',owner:'former'})];
 const page=await reports.workloadEnquiries(actor,async()=>actor,'assigned','1');
 assert.equal(page.ownerName,'Synthetic counselor');assert.equal(page.teamScoped,true);
 for(const [owner,n] of [['former','1'],['assigned','2']]){
  const missing=await reports.workloadEnquiries(actor,async()=>actor,owner,n);
  assert.equal(missing.ownerName,null);assert.deepEqual(missing.records,[]);
 }
 ignoreTeamFilter=true;
 await assert.rejects(()=>reports.workloadEnquiries(actor,async()=>actor,'former','1'),isStatus(503));
 ignoreTeamFilter=false;
 await assert.rejects(()=>reports.workloadEnquiries(actor,async()=>({...actor,revocationPending:true}),'assigned','1'),isStatus(403));
 await assert.rejects(()=>reports.workloadReport(staff,async()=>actor),isStatus(403));
});
test('age cutoff survives filters and page changes and is renewed on the first page only after expiry',async()=>{
 const now=Date.now(),when=days=>new Date(now-days*86400000).toISOString(),asOf=when(0.25);
 leads=Array.from({length:27},(_,i)=>makeLead(i,{$updatedAt:when(i===26?60.24:60.25)}));
 const first=await reports.agedEnquiries(staff,refresh,60,'1',asOf);
 const second=await reports.agedEnquiries(staff,refresh,60,'2',asOf);
 assert.equal(first.total,26);assert.equal(second.records.length,1);assert.equal(second.renewed,false);
 assert.equal(second.cutoff,when(60.25));assert.equal(first.asOf,asOf);
 const renewed=await reports.agedEnquiries(staff,refresh,60,'2',when(2));
 assert.equal(renewed.renewed,true);assert.equal(renewed.page,1);assert.equal(renewed.total,27);
 for(const value of ['invalid',when(-1),'2024-02-31T00:00:00.000Z','2024-01-01'])await assert.rejects(()=>reports.agedEnquiries(staff,refresh,60,'1',value),isStatus(400));
 await assert.rejects(()=>reports.agedEnquiries(staff,refresh,60,'0',when(2)),isStatus(400));
 await assert.rejects(()=>reports.agedEnquiries(staff,async()=>({...staff,revocationPending:true}),60,'1',asOf),isStatus(403));
 leads=[makeLead(3,{$updatedAt:'2020-02-31T00:00:00.000Z'})];
 await assert.rejects(()=>reports.agedEnquiries(staff,refresh,60,'1'),isStatus(503));
});
test('enquiry return accepts canonical selectors only and constructs its own paths',async()=>{
 const nav=await vite.ssrLoadModule('/app/admin/enquiry-report-navigation.ts');
 const scopes=[{kind:'workload',owner:'-',owners:2,page:3},{kind:'updates',days:60,page:2,asOf:'2026-01-01T12:00:00.000Z'},{kind:'stages',page:4}];
 for(const scope of scopes){
  const source=new URL(nav.reportEnquiry('record-1',scope),'https://example.invalid').searchParams;
  const resolve=(q,role='manager',enabled=true)=>nav.reportOrigin(q,'record-1',role,enabled);
  assert.equal(resolve(source).url,nav.reportLink(scope,'record-1'));
  assert.equal(resolve(source,'counselor'),undefined);
  if(scope.kind==='stages')assert.equal(resolve(source,'admin',false),undefined);
  for(const raw of ['//example.invalid','page=0','page=1&next=elsewhere','page=2&page=1',source.get('view')+'&owner=duplicate']){
   const copy=new URLSearchParams(source);copy.set('view',raw);assert.equal(resolve(copy),undefined);
  }
  source.append('report',scope.kind);assert.equal(resolve(source),undefined);
 }
});
test('conversion versions bind the aggregate to the viewer, UTC period and current stage before auditing', async () => {
  process.env.CRM_COHORT_CONVERSION_ENABLED = 'true';
  try {
    leads = [makeLead(1, { $createdAt: new Date().toISOString(), stage: 'Converted' }),
      makeLead(2, { $createdAt: '2001-03-01T00:00:00Z' })];
    const r = await reports.cohortConversionReport(staff, refresh, 3);
    assert.deepEqual([r.included, r.earlier], [1, 1]);
    assert.match(r.snapshot, /^[a-f0-9]{64}$/);
    const file = await reports.exportCohortConversion(staff, refresh, 3, r.snapshot);
    assert.equal(file.headers.get('X-Report-Snapshot'), r.snapshot);
    const other = { ...staff, $id: 'other-manager' }, before = audits.length;
    await assert.rejects(() => reports.exportCohortConversion(other, async () => other, 3, r.snapshot), isStatus(409));
    await assert.rejects(() => reports.exportCohortConversion(staff, refresh, 6, r.snapshot), isStatus(409));
    leads[0].stage = 'New';
    await assert.rejects(() => reports.exportCohortConversion(staff, refresh, 3, r.snapshot), isStatus(409));
    assert.equal(audits.length, before);
  } finally { delete process.env.CRM_COHORT_CONVERSION_ENABLED; }
});
