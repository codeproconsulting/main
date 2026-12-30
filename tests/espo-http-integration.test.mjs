import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {once} from 'node:events';
import {mkdtemp,writeFile,rm,readFile,stat,copyFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {main as catchup} from '../scripts/espo-catchup.mjs';
import {planEspoCsv} from '../scripts/espo-lead-plan.mjs';
import {leadPayload} from '../scripts/espo-lead-import.mjs';
import {espoReview} from '../app/admin/enquiry-profile.ts';
import {main as importMain} from '../scripts/espo-import.mjs';
import {main as reconcileMain} from '../scripts/espo-reconcile.mjs';
import {main as inspectMain} from '../scripts/espo-inspect-journal.mjs';

async function fixture(){
 const collections={leads:new Map(),staff:new Map([['staff',{$id:'staff',active:true,role:'counselor'}]]),locks:new Map()};
 let dropNextLead=false;
 const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost'),parts=url.pathname.split('/'),i=parts.indexOf('collections'),name=parts[i+1],id=parts[i+3],collection=collections[name];
  const send=(status,body)=>{res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify(body));};
  if(!collection)return send(404,{});
  if(req.method==='GET'&&id){const doc=collection.get(id);return send(doc?200:404,doc||{type:'document_not_found'});}
  if(req.method==='GET'){
   let docs=[...collection.values()],limit=100,cursor='';for(const value of url.searchParams.getAll('queries[]')){const q=JSON.parse(value);if(q.method==='equal')docs=docs.filter(doc=>q.values.includes(doc[q.attribute]));else if(q.method==='limit')limit=q.values[0];else if(q.method==='cursorAfter')cursor=q.values[0];}
   docs.sort((a,b)=>a.$id.localeCompare(b.$id));const total=docs.length;if(cursor)docs=docs.filter(doc=>doc.$id>cursor);return send(200,{documents:docs.slice(0,limit),total});
  }
  if(req.method==='PATCH'&&name==='leads'&&collection.has(id)){
   let raw='';for await(const chunk of req)raw+=chunk;
   const {data}=JSON.parse(raw);
   if('owner' in data||'priority' in data||'nextFollowUp' in data)return send(400,{});
   const next={...collection.get(id),...data};
   collection.set(id,next);
   if(dropNextLead){dropNextLead=false;req.socket.destroy();return;}
   return send(200,next);
  }
  if(req.method==='POST'){
   let raw='';for await(const chunk of req)raw+=chunk;const input=JSON.parse(raw);
   if(collection.has(input.documentId))return send(409,{});
   collection.set(input.documentId,{$id:input.documentId,...input.data});
   if(name==='leads'&&dropNextLead){dropNextLead=false;req.socket.destroy();return;}
   return send(201,collection.get(input.documentId));
  }
  if(req.method==='DELETE'&&id){collection.delete(id);res.writeHead(204);return res.end();}
  return send(400,{});
 });
 server.listen(0,'127.0.0.1');await once(server,'listening');
 return {server,collections,endpoint:`http://127.0.0.1:${server.address().port}/v1`,drop:()=>{dropNextLead=true;}};
}
async function files(){
 const dir=await mkdtemp(path.join(tmpdir(),'espo-http-')),file=path.join(dir,'source.csv'),mapping=path.join(dir,'mapping.json');
 await writeFile(file,'id,name,status,owner,email\n1,Synthetic one,Open,Agent,same@example.invalid\n2,Synthetic two,Open,Agent,same@example.invalid\n');
 const latest=path.join(dir,'latest.csv');await copyFile(file,latest);
 await writeFile(mapping,JSON.stringify({sourceSystem:'test',columns:{id:1,name:2,status:3,owner:4,email:5},statusMap:{Open:'New'},ownerMap:{Agent:'staff'}}));
 return {dir,file,mapping,latest};
}
test('HTTP target preserves distinct source leads, reconciles, and leaves edited leads untouched on rerun',async()=>{
 const f=await fixture(),input=await files(),env={APPWRITE_ENDPOINT:f.endpoint,APPWRITE_PROJECT_ID:'test',APPWRITE_API_KEY:'test',APPWRITE_DATABASE_ID:'test',CRM_ESPO_IMPORT_ENABLED:'true'},args=['--file',input.file,'--mapping',input.mapping];
 try{
  assert.equal((await importMain(args,env)).ready,2);assert.equal(f.collections.leads.size,0);
  const result=await importMain([...args,'--latest',input.latest,'--apply','--journal',path.join(input.dir,'first')],env);assert.equal(result.created,2);assert.equal(f.collections.locks.size,0);
  const lead=[...f.collections.leads.values()][0];lead.stage='Contacted';
  const report=await reconcileMain(args,env);assert.equal(report.matched,2);assert.equal(report.stageChanged,1);
  assert.equal((await importMain([...args,'--latest',input.latest,'--apply','--journal',path.join(input.dir,'second')],env)).existing,2);assert.equal(lead.stage,'Contacted');
 }finally{f.server.close();await rm(input.dir,{recursive:true,force:true});}
});
test('lost HTTP acknowledgement leaves durable pending intent and target lock',async()=>{
 const f=await fixture(),input=await files(),env={APPWRITE_ENDPOINT:f.endpoint,APPWRITE_PROJECT_ID:'test',APPWRITE_API_KEY:'test',APPWRITE_DATABASE_ID:'test',CRM_ESPO_IMPORT_ENABLED:'true'},journal=path.join(input.dir,'journal');
 try{
  f.drop();const result=await importMain(['--file',input.file,'--mapping',input.mapping,'--latest',input.latest,'--apply','--journal',journal],env);
  assert.equal(result.uncertain,1);assert.equal(f.collections.leads.size,1);assert.equal(f.collections.locks.size,3);assert.ok([...f.collections.locks.values()].some(lock=>lock.key==="staff:access"));assert.ok([...f.collections.locks.values()].some(lock=>lock.key.startsWith("lead:")));
  assert.match(await readFile(journal,'utf8'),/"event":"intent"/);assert.doesNotMatch(await readFile(journal,'utf8'),/"event":"confirmed"/);await stat(journal+'.lock');
  const report=await inspectMain(['--file',input.file,'--mapping',input.mapping,'--journal',journal],env);assert.equal(report.pendingPhase,'intent');assert.equal(report.pendingMatchesTarget,1);assert.equal(report.importLock,'this-run');assert.equal(report.leadLock,'this-run');assert.equal(report.staffLock,'this-run');
 }finally{f.server.close();await rm(input.dir,{recursive:true,force:true});}
});
test('preflight detects an existing target contact even when the normalized index is empty',async()=>{
 const f=await fixture(),input=await files(),env={APPWRITE_ENDPOINT:f.endpoint,APPWRITE_PROJECT_ID:'test',APPWRITE_API_KEY:'test',APPWRITE_DATABASE_ID:'test'};
 try{
  f.collections.leads.set('existing',{$id:'existing',email:'Same@Example.invalid',phone:'',emailKey:'',phoneKey:'',details:'{}'});
  const result=await importMain(['--file',input.file,'--mapping',input.mapping],env);
  assert.equal(result.conflicts,2);assert.equal(f.collections.leads.size,1);
 }finally{f.server.close();await rm(input.dir,{recursive:true,force:true});}
});

test('Espo API to Appwrite HTTP bridge creates a fresh ID once and leaves scoped edits unchanged',async()=>{
 const {main}=await import('../scripts/espo-sync.mjs'),{espoSource}=await import('../scripts/espo-source.mjs');
 const {realpath,mkdir,chmod}=await import('node:fs/promises');
 const input=await files(), f=await fixture();
 try{
  const dir=await realpath(input.dir), source=await realpath(input.file),mapping=await realpath(input.mapping);
  const state=path.join(dir,'state'),api=path.join(dir,'api.json');
  const env={APPWRITE_ENDPOINT:f.endpoint,APPWRITE_PROJECT_ID:'test',APPWRITE_API_KEY:'test',APPWRITE_DATABASE_ID:'test',CRM_ESPO_IMPORT_ENABLED:'true',CRM_ESPO_SYNC_ENABLED:'true'};
  const originalArgs=['--file',source,'--mapping',mapping];
  await importMain([...originalArgs,'--latest',input.latest,'--apply','--journal',path.join(dir,'baseline')],env);
  await Promise.all([mkdir(state,{mode:0o700}),chmod(source,0o600),chmod(mapping,0o600)]);
  await writeFile(api,JSON.stringify({fields:['id','name','status','assignedUserId','emailAddress','phoneNumber','createdAt','modifiedAt'],
    mapping:{sourceSystem:'test',columns:{id:1,name:2,status:3,owner:4,email:5,phone:6,createdAt:7,updatedAt:8},statusMap:{Open:'New'},ownerMap:{owner:'staff'}}}),{mode:0o600});
  const list=['1','2','3'].map(id=>({id,createdAt:'2024-01-01 12:00:00',modifiedAt:null}));
  const factories={sourceFactory:()=>espoSource({baseUrl:'https://source.invalid/api/v1',key:'test',fetcher:async (url,init)=>{
    assert.equal(init.method,'GET');
    if (url.endsWith('/Lead/3')) return Response.json({...list[2],name:'Synthetic new',status:'Open',assignedUserId:'owner',emailAddress:null,phoneNumber:null});
    assert.equal(new URL(url).pathname,'/api/v1/Lead');
    return Response.json({list,total:3});
  }})};
  const args=[...originalArgs,'--api-map',api,'--state',state];
  assert.equal((await main(args,env,factories)).state,'preview');
  assert.equal(f.collections.leads.size,2);
  assert.equal((await main([...args,'--apply'],env,factories)).counts.created,1);
  const current=[...f.collections.leads.values()].at(-1);current.stage='Counselled';
  assert.equal((await main([...args,'--apply'],env,factories)).state,'current');
  assert.equal(current.stage,'Counselled');assert.equal(f.collections.leads.size,3);assert.equal(f.collections.locks.size,0);
 }finally{f.server.close();await rm(input.dir,{recursive:true,force:true});}
});

test('seven-column intake stages only matching bytes, requires a request, runs through the worker and reconciles',async()=>{
 const {createHash,randomUUID}=await import('node:crypto');
 const {realpath}=await import('node:fs/promises');
 const {stageCsvJob,loadCsvJob,requestCsvJob,csvJobProgress}=await import('../scripts/csv-import-jobs.mjs');
 const {appwriteTarget}=await import('../scripts/espo-target-review.mjs');
 const {runCsvJob}=await import('../scripts/csv-import-worker.mjs');
 const {reconcileEspoPlan}=await import('../scripts/espo-reconcile.mjs');
 const f=await fixture(),dir=await realpath(await mkdtemp(path.join(tmpdir(),'lead-sheet-')));
 try{
  const csv=Buffer.from('Name,Phone,Email,Source,Country,Address,Last Qualification\r\nSynthetic,p:+12025550123,demo@example.invalid,Demo,Destination,"Unit, test",Demo degree\r\n');
  const mapping={preset:'lead-sheet-v1',sourceSystem:'direct-lead-sheet-v1',checksum:createHash('sha256').update(csv).digest('hex'),service:'Education',stage:'New',owner:'staff'};
  const target=appwriteTarget({endpoint:f.endpoint,project:'synthetic',key:'synthetic',database:'synthetic'});
  f.collections.staff.set('operator',{$id:'operator',role:'admin',active:true});
  const input={csv,mapping,delimiter:',',actor:'operator',stageId:randomUUID()};
  await assert.rejects(()=>stageCsvJob(dir,{...input,csv:Buffer.from(csv.toString().replace('Demo degree','Other award'))}),/changed/);
  const staged=await stageCsvJob(dir,input);
  assert.deepEqual(await stageCsvJob(dir,input),staged);
  const {plan}=await loadCsvJob(dir,staged.id);
  assert.equal(plan.summary.ready,1);
  await assert.rejects(()=>runCsvJob(dir,staged.id,{enabled:true,target}));
  assert.equal(f.collections.leads.size,0);
  await requestCsvJob(dir,staged.id,input.actor);
  const result=await runCsvJob(dir,staged.id,{enabled:true,target});
  assert.equal(result.status,'complete');
  assert.equal(result.created,1);
  assert.equal((await csvJobProgress(dir,staged.id)).phase,'complete');
  const [lead]=f.collections.leads.values();
  assert.equal(lead.owner,'staff');
  assert.equal(lead.phone,'+12025550123');
  assert.equal(lead.service,'Education');
  assert.deepEqual(JSON.parse(lead.details).espo.raw.row.slice(-2),['Unit, test','Demo degree']);
  assert.equal((await reconcileEspoPlan(plan,target)).matched,1);
  lead.stage='Contacted';
  const again=await stageCsvJob(dir,{...input,stageId:randomUUID()});
  await requestCsvJob(dir,again.id,input.actor);
  const replay=await runCsvJob(dir,again.id,{enabled:true,target});
  assert.equal(replay.existing,1);
  assert.equal(replay.created,0);
  assert.equal(lead.stage,'Contacted');
  assert.equal(f.collections.leads.size,1);
  assert.equal(f.collections.locks.size,0);
 }finally{f.server.close();await rm(dir,{recursive:true,force:true});}
});

for(const lost of [false,true]) test('HTTP catch-up '+(lost?'retains interrupted PATCH evidence':'reads back revised and new leads across a page boundary'),async t=>{
 const f=await fixture(),input=await files();
 t.after(async()=>{f.server.close();await rm(input.dir,{recursive:true,force:true});});
 const root=await import('node:fs/promises').then(fs=>fs.realpath(input.dir));
 const env={APPWRITE_ENDPOINT:f.endpoint,APPWRITE_PROJECT_ID:'test',APPWRITE_API_KEY:'test',APPWRITE_DATABASE_ID:'test',CRM_ESPO_IMPORT_ENABLED:'true'};
 const header='id,name,emailAddress,phoneNumber,status,assignedUserName,assignedUserId,createdAt,modifiedAt,cFollowUp1,cFollowUp2,cFollowup3\n';
 const row=(n,note)=>[n,'Example','test@example.invalid','', 'New','Test','fake-staff','2026-01-01 00:00:00','2026-01-02 00:00:00',note,'',''].join(',')+'\n';
 const baseline=header+row(1,'Original'),latest=header+row(1,'Revised')+row(2,'Addition');
 const mapping={columns:{id:1,name:2,email:3,phone:4,status:5,owner:6,createdAt:8,updatedAt:9},sourceSystem:'batch',statusMap:{New:'New'},ownerMap:{Test:'staff'}};
 const original=planEspoCsv(baseline,mapping).candidates[0],payload=leadPayload(original);
 const fingerprint=JSON.parse(payload.details).espo.fingerprint;
 const events=[{event:'run',sourceSystem:'batch',owner:randomUUID()},...['begin','intent','confirmed','finished'].map(event=>({event,id:original.id,fingerprint}))];
 const args=[];
 for(const [flag,value] of Object.entries({baseline,latest,mapping:JSON.stringify(mapping),journal:events.map(v=>JSON.stringify(v)+'\n').join('')})){
  const file=path.join(root,'in-'+flag);await writeFile(file,value,{mode:0o600});args.push('--'+flag,file);
 }
 const output=path.join(root,'migration');
 for(let i=0;i<100;i++)f.collections.leads.set('a'+i,{$id:'a'+i,details:'{}'});
 f.collections.leads.set(original.id,{$id:original.id,...payload,priority:'High'});
 const preview=await catchup(args,env);
 assert.equal(preview.create,1);assert.equal(preview.update,1);assert.equal(f.collections.locks.size,0);
 if(lost)f.drop();
 const result=await catchup([...args,'--apply','--exclusive-maintenance','--review',preview.review,'--write-journal',output],env);
 const saved=f.collections.leads.get(original.id);
 assert.equal(saved.priority,'High');assert.equal(espoReview(saved.details).followUps[0].text,'Revised');
 assert.equal(espoReview(saved.details).previous[0].text,'Original');
 if(lost){
   assert.equal(result.uncertain,1);assert.equal(f.collections.leads.size,101);assert.equal(f.collections.locks.size,3);
   const pending=await catchup([...args,'--inspect',output],env);
   assert.equal(pending.pendingPhase,'intent');assert.equal(pending.pendingMatchesTarget,1);assert.equal(pending.staffLock,'this-run');
   assert.equal((await catchup(args,env)).blocked,true);
   assert.equal(pending.outcome,'applied');
   const audit=path.join(root,'decision');
   const release=await catchup([...args,'--inspect',output,'--resolve-audit',audit,'--review',pending.review,
      '--exclusive-maintenance','--confirm-stopped-and-requests-drained'],{...env,CRM_ESPO_RECOVERY_ENABLED:'true'});
   assert.equal(release.leadWrites,0);assert.equal(f.collections.locks.size,0);
   assert.equal(f.collections.leads.size,101);
   const receipt=[...args,'--receipt',output,'--resolution',audit];
   const after=await catchup(receipt,env);
   assert.equal(after.staged,1);assert.equal(after.create,1);assert.equal(after.update,0);
   const remaining=path.join(root,'remaining');
   const next=await catchup([...receipt,'--apply','--exclusive-maintenance','--review',after.review,'--write-journal',remaining],env);
   assert.equal(next.verified,2);assert.equal(next.updated,0);assert.equal(next.created,1);
   assert.equal(f.collections.leads.get(original.id).version,2);
   const current=path.join(root,'newer-source');
   await writeFile(current,header+row(1,'Current')+row(2,'Addition'),{mode:0o600});
   const fresh=[...receipt,'--receipt',remaining,'--checkpoint',args[3]];
   fresh[3]=current;
   const delta=await catchup(fresh,env);
   assert.equal(delta.staged,1);assert.equal(delta.update,1);assert.equal(delta.create,0);
   const third=path.join(root,'third');
   const applied=await catchup([...fresh,'--apply','--exclusive-maintenance','--review',delta.review,'--write-journal',third],env);
   assert.equal(applied.verifiedEarlier,2);
   assert.deepEqual(espoReview(f.collections.leads.get(original.id).details).previous.map(p=>p.text),['Revised','Original']);
   const final=await catchup([...fresh,'--receipt',third],env);
   assert.equal(final.blocked,false);assert.equal(final.staged,0);assert.equal(final.matched,2);
 }else{
   assert.equal(result.verified,2);assert.equal(result.created,1);assert.equal(result.updated,1);
   assert.equal(f.collections.locks.size,0);assert.equal(f.collections.leads.size,102);
   const replay=await catchup([...args,'--receipt',output],env);assert.equal(replay.matched,2);assert.equal(replay.staged,0);
 }
});
