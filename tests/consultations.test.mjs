import test, { after, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const originalFetch=globalThis.fetch;
const originalEnv={...process.env};
const manager={$id:'manager',role:'manager',active:true,name:'Synthetic manager'};
const counselor={$id:'counselor',role:'counselor',active:true,name:'Synthetic counselor'};
const foreign={$id:'foreign',role:'counselor',active:true,name:'Synthetic other counselor'};
const token='d21265d0-363f-4a4c-b777-0e67b36930da';
const status=code=>error=>error instanceof Response&&error.status===code;
let vite, service, records, loseAcknowledgment, afterReceiptRead;

function form(values={}){
 const data=new FormData();
 for(const [key,value] of Object.entries({
  submissionId:token,counselor:counselor.$id,destination:'Germany',heldOn:'2026-01-01',...values,
 }))data.set(key,value);
 return data;
}

before(async()=>{
 Object.assign(process.env,{NODE_ENV:'test',APPWRITE_ENDPOINT:'http://127.0.0.1/v1',APPWRITE_PROJECT_ID:'synthetic',APPWRITE_DATABASE_ID:'synthetic',APPWRITE_API_KEY:'synthetic'});
 vite=await createServer({configFile:false,root,resolve:{alias:{'~':root+'app'}},server:{middlewareMode:true,hmr:false,ws:false},logLevel:'error'});
 service=await vite.ssrLoadModule('/app/admin/consultations.server.ts');
 globalThis.fetch=async(input,options)=>{
  const url=new URL(input);
  const [,collection,id]=url.pathname.match(/\/collections\/(\w+)\/documents(?:\/([^/]+))?$/)??[];
  const store=records[collection];
  assert.ok(store);
  if(options.method==='POST'){
   const {data,documentId,permissions}=JSON.parse(options.body);
   assert.deepEqual(permissions,[]);
   if(store.has(documentId))return Response.json({}, {status:409});
   const saved={...data,$id:documentId};
   store.set(documentId,saved);
   if(loseAcknowledgment)throw new Error('Synthetic lost acknowledgment');
   return Response.json(saved);
  }
  if(collection==='consultations'&&id&&afterReceiptRead)afterReceiptRead();
  if(id)return store.has(id)?Response.json(store.get(id)):Response.json({}, {status:404});
  const queries=url.searchParams.getAll('queries[]').map(JSON.parse);
  const rows=[...store.values()].filter(row=>queries.every(q=>q.method!=='equal'||q.values.includes(row[q.attribute])));
  const offset=queries.find(q=>q.method==='offset')?.values[0]??0;
  const limit=queries.find(q=>q.method==='limit')?.values[0]??100;
  return Response.json({documents:rows.slice(offset,offset+limit),total:rows.length});
 };
});
beforeEach(()=>{
 records={
  staff:new Map([manager,counselor,foreign].map(person=>[person.$id,person])),
  leads:new Map([['lead-one',{$id:'lead-one',name:'Synthetic customer',owner:counselor.$id,country:'Germany'}]]),
  consultations:new Map(),
 };
 loseAcknowledgment=false;afterReceiptRead=undefined;
});
after(async()=>{
 globalThis.fetch=originalFetch;
 await vite.close();
 for(const key of Object.keys(process.env))if(!(key in originalEnv))delete process.env[key];
 Object.assign(process.env,originalEnv);
});

test('records the actual counselor separately from the actor and retains credit after handoff',async()=>{
 const saved=await service.recordConsultation(manager,'lead-one',form({counselor:foreign.$id}));
 assert.equal(saved.counselor,foreign.$id);
 assert.equal(saved.recordedBy,manager.$id);
 records.leads.get('lead-one').owner=foreign.$id;
 await assert.rejects(()=>service.leadConsultations(counselor,'lead-one',1),status(403));
 const history=await service.leadConsultations(foreign,'lead-one',1);
 assert.equal(history.history.documents[0].counselorName,foreign.name);
});

test('counselors can only log their assigned leads and cannot credit someone else',async()=>{
 await assert.rejects(()=>service.recordConsultation(foreign,'lead-one',form()),status(403));
 await assert.rejects(()=>service.recordConsultation({...manager,role:'editor'},'lead-one',form()),status(403));
 const saved=await service.recordConsultation(counselor,'lead-one',form({counselor:foreign.$id}));
 assert.equal(saved.counselor,counselor.$id);
 records.staff.set(foreign.$id,{...foreign,active:false});
 await assert.rejects(()=>service.recordConsultation(manager,'lead-one',form({counselor:foreign.$id})),status(400));
});

test('validates dates and resolves repeated submissions and lost acknowledgments',async()=>{
 for(const heldOn of ['2026-02-30','9999-01-01','invalid']){
  await assert.rejects(()=>service.recordConsultation(manager,'lead-one',form({heldOn})),status(400));
 }
 loseAcknowledgment=true;
 const one=await service.recordConsultation(manager,'lead-one',form());
 const two=await service.recordConsultation(manager,'lead-one',form());
 assert.equal(one.$id,two.$id);
 assert.equal(records.consultations.size,1);
 await assert.rejects(()=>service.recordConsultation(manager,'lead-one',form({destination:'Italy'})),status(409));
});

test('management report combines normalized destination and counselor filters and pages matches',async()=>{
 const saved=await service.recordConsultation(manager,'lead-one',form());
 for(let i=0;i<25;i++)records.consultations.set('another-'+i,{...saved,$id:'another-'+i});
 records.consultations.set('italy',{...saved,$id:'italy',destination:'Italy',destinationKey:'italy'});
 records.consultations.set('other',{...saved,$id:'other',counselor:foreign.$id});
 const params=new URLSearchParams({destination:' GERMANY ',counselor:counselor.$id,page:'2'});
 await assert.rejects(()=>service.consultationReport(counselor,params),status(403));
 const report=await service.consultationReport(manager,params);
 assert.equal(report.total,26);
 assert.equal(report.history.length,1);
 assert.equal(report.history[0].leadName,'Synthetic customer');
 assert.equal(report.history[0].destination,'Germany');
});


test('receipt checks bind the original recorder, preserve historical credit and recheck enquiry access',async()=>{
 const saved=await service.recordConsultation(counselor,'lead-one',form());
 const outcome=await service.checkConsultation(counselor,'lead-one',token);
 assert.deepEqual(outcome,{status:'recorded',record:{id:saved.$id,destination:'Germany',heldOn:'2026-01-01',counselorName:counselor.name}});
 assert.deepEqual(await service.checkConsultation(manager,'lead-one',token),{status:'unconfirmed'});
 await assert.rejects(()=>service.checkConsultation(counselor,'lead-one','bad'),status(400));
 afterReceiptRead=()=>{records.leads.get('lead-one').owner=foreign.$id;};
 await assert.rejects(()=>service.checkConsultation(counselor,'lead-one',token),status(403));
 const history=await service.leadConsultations(foreign,'lead-one',1);
 assert.equal(history.history.documents[0].counselorName,counselor.name);
 assert.equal(records.consultations.size,1);
});
test('revocation, changed role, moved record and storage failures cannot be reported as success or an empty receipt',async()=>{
 const saved=await service.recordConsultation(manager,'lead-one',form());
 for(const state of [{active:false},{role:'counselor'},{revocationPending:'yes'}]){
   records.staff.set(manager.$id,{...manager,...state});
   await assert.rejects(()=>service.checkConsultation(manager,'lead-one',token),status(403));
   await assert.rejects(()=>service.recordConsultation(manager,'lead-one',form()),status(403));
 }
 records.staff.set(manager.$id,manager);
 records.consultations.get(saved.$id).leadId='moved';
 await assert.rejects(()=>service.checkConsultation(manager,'lead-one',token),status(409));
 afterReceiptRead=()=>{throw new Error('Synthetic outage');};
 await assert.rejects(()=>service.checkConsultation(manager,'lead-one',token));
 assert.equal(records.consultations.size,1);
});
test('recorded country totals and filtered session list agree after the enquiry owner changes',async()=>{
 const previous=process.env.CRM_CONSULTATION_SUMMARY_ENABLED;
 process.env.CRM_CONSULTATION_SUMMARY_ENABLED='true';
 try{
   for(let i=0;i<8;i++) {
     await service.recordConsultation(manager,'lead-one',form({destination:i<5?'Germany':'Italy',submissionId:token.slice(0,-1)+i}));
   }
   records.leads.get('lead-one').owner=foreign.$id;
   records.consultations=new Map([...records.consultations].sort(([a],[b])=>a.localeCompare(b)));
   const summary=await service.consultationSummary(manager,new URLSearchParams(),async()=>manager);
   assert.equal(summary.matched,8);assert.equal(summary.truncated,false);
   assert.deepEqual(summary.rows.map(row=>[row.counselorId,row.destination,row.count]),[[counselor.$id,'Germany',5],[counselor.$id,'Italy',3]]);
   const item=summary.rows[1];
   const rows=await service.consultationReport(manager,new URLSearchParams({counselor:item.counselorId,destination:item.destination}));
   assert.equal(rows.total,3);
   assert.ok(rows.history.every(row=>row.counselorName===counselor.name && row.destination==='Italy'));
 }finally{
   if(previous===undefined)delete process.env.CRM_CONSULTATION_SUMMARY_ENABLED;
   else process.env.CRM_CONSULTATION_SUMMARY_ENABLED=previous;
 }
});

test('a selected session is tied to its enquiry, eligible credit and current access regardless of history page',async()=>{
 const row=await service.recordConsultation(manager,'lead-one',form());
 const page=await service.leadConsultations(counselor,'lead-one',2,row.$id);
 assert.equal(page.history.documents.length,0);
 assert.deepEqual(page.pinned,{id:row.$id,destination:'Germany',counselorName:counselor.name,heldOn:'2026-01-01'});
 records.leads.set('unrelated',{$id:'unrelated',owner:counselor.$id,name:'Sample'});
 assert.equal((await service.leadConsultations(manager,'unrelated',1,row.$id)).pinned,undefined);
 await assert.rejects(()=>service.leadConsultations(counselor,'lead-one',1,'../invalid'),status(400));
 records.leads.get('lead-one').owner=foreign.$id;
 await assert.rejects(()=>service.leadConsultations(counselor,'lead-one',1,row.$id),status(403));
 assert.equal((await service.leadConsultations(foreign,'lead-one',1,row.$id)).pinned,undefined);
 assert.equal((await service.leadConsultations(manager,'lead-one',1,row.$id)).pinned.counselorName,counselor.name);
});

test('duplicate, overlong and ambiguous consultation filters fail instead of silently broadening the search',async()=>{
 for(const filter of ['destination='+('a'.repeat(101)),'from=2026-02-29','from=2026-05-01&through=2026-01-01','destination=Germany&destination=Italy','counselor=a&counselor=b','after=abc&after=def','summary=1&summary=0']){
   await assert.rejects(()=>service.consultationReport(manager,new URLSearchParams(filter)),status(400));
 }
});
