import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {once} from 'node:events';
import {mkdtemp,writeFile,rm,readFile,stat,copyFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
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
  if(req.method==='GET'&&id){const doc=collection.get(id);return send(doc?200:404,doc||{});}
  if(req.method==='GET'){
   let docs=[...collection.values()],limit=100,cursor='';for(const value of url.searchParams.getAll('queries[]')){const q=JSON.parse(value);if(q.method==='equal')docs=docs.filter(doc=>q.values.includes(doc[q.attribute]));else if(q.method==='limit')limit=q.values[0];else if(q.method==='cursorAfter')cursor=q.values[0];}
   docs.sort((a,b)=>a.$id.localeCompare(b.$id));const total=docs.length;if(cursor)docs=docs.filter(doc=>doc.$id>cursor);return send(200,{documents:docs.slice(0,limit),total});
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
