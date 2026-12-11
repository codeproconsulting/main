import test,{before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';
import {documentScanner} from './helpers/document-scanner.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const originalFetch=globalThis.fetch;
const originalEnv={...process.env};
const counselor={$id:'assigned',role:'counselor',active:true};
const other={$id:'other',role:'counselor',active:true};
const manager={$id:'manager',role:'manager',active:true};
const pdf=Buffer.from('%PDF-1.4\n% synthetic fixture\n%%EOF\n');
const sample=()=>new File([pdf],'synthetic.pdf',{type:'application/pdf'});
const reject=status=>error=>error instanceof Response&&error.status===status;
const json=(value,status=200)=>Response.json(value,{status});
const leadId='synthetic-lead';
let vite,workflow,domain,storage,scanner,stores,files,ranges,behavior,scanned,mobile,duplicateReview,auth,documentsPage;

before(async()=>{
 scanner=await documentScanner(bytes=>{scanned=bytes.length;return behavior.verdict;});
 Object.assign(process.env,{NODE_ENV:'test',APPWRITE_ENDPOINT:'http://127.0.0.1/v1',APPWRITE_PROJECT_ID:'synthetic',APPWRITE_API_KEY:'synthetic',APPWRITE_DATABASE_ID:'synthetic',CRM_CLAMD_SOCKET:scanner.path,SESSION_SECRET:'synthetic-document-upload-session-key-for-test',DASHBOARD_URL:'https://crm.example.invalid'});
 vite=await createServer({configFile:false,root,resolve:{alias:{'~':root+'app'}},server:{middlewareMode:true,hmr:false,ws:false},logLevel:'error'});
 workflow=await vite.ssrLoadModule('/app/admin/documents.server.ts');
 domain=await vite.ssrLoadModule('/app/admin/document-domain.ts');
 storage=await vite.ssrLoadModule('/app/admin/storage.server.ts');
 mobile=await vite.ssrLoadModule('/app/admin/mobile-api.ts');
 duplicateReview=await vite.ssrLoadModule('/app/admin/duplicate-review.tsx');
 documentsPage=await vite.ssrLoadModule('/app/admin/documents.tsx');
 auth=await vite.ssrLoadModule('/app/admin/auth.server.ts');
 globalThis.fetch=async(input,options={})=>{
  const url=new URL(input);
  const method=options.method??'GET';
  if(url.pathname.endsWith('/account/sessions/email'))return json({secret:'synthetic-doc-session',expire:new Date(Date.now()+3600000).toISOString()});
  if(url.pathname.endsWith('/account'))return json({$id:behavior.accountId??counselor.$id});
  const doc=url.pathname.match(/\/collections\/(leads|documents|activities|crm_teams|staff|document_version_chains)\/documents(?:\/([^/]+))?$/);
  if(doc){
   const [,collection,id]=doc;
   const store=collection==='crm_teams'?new Map([['alpha',{status:'active'}]]):stores[collection];
   const body=options.body&&JSON.parse(options.body);
   if(method==='GET'){
    if(id){
     if(collection==='documents'&&behavior.uncertain)return json({},503);
     if(collection==='documents'&&behavior.onDocumentRead){const notify=behavior.onDocumentRead;behavior.onDocumentRead=null;notify();}
     return store.has(id)?json(store.get(id)):json({},404);
    }
    const queries=url.searchParams.getAll('queries[]').map(JSON.parse);
    const filters=queries.filter(q=>q.method==='equal');
    const records=[...store.values()].filter(item=>filters.every(q=>q.values.includes(item[q.attribute])));
    const cursor=queries.find(q=>q.method==='cursorAfter')?.values[0];
    const start=cursor?records.findIndex(item=>item.$id===cursor)+1:0;
    return json({documents:records.slice(start,start+100),total:records.length});
   }
   if(method==='POST'){
    if(collection==='activities'&&behavior.failAudit)return json({},503);
    if(collection==='documents'&&behavior.failMetadata)return json({},behavior.failMetadata);
    assert.deepEqual(body.permissions,[]);
    const record={...body.data,$id:body.documentId};
    store.set(record.$id,record);
    if(collection==='documents'&&behavior.loseMetadataAck)throw new Error('Lost acknowledgement');
    if(behavior.transferOnDownload&&record.event==='Document download requested')stores.leads.get(leadId).owner=other.$id;
    return json(record,201);
   }
   if(method==='PATCH'){
    if(collection==='documents'&&behavior.pauseDocumentPatch){const pause=behavior.pauseDocumentPatch;behavior.pauseDocumentPatch=null;pause.enter();await pause.wait;}
    const record={...store.get(id),...body.data};
    store.set(id,record);
    if(collection==='documents'&&behavior.loseReviewAck)throw new Error('Lost acknowledgement');
    return json(record);
   }
  }
  const file=url.pathname.match(/\/storage\/buckets\/crm-documents\/files(?:\/([^/]+))?(?:\/(download))?$/);
  if(file){
   const [,id,download]=file;
   if(method==='POST'){
    const form=options.body;
    const key=form.get('fileId');
    assert.deepEqual(form.getAll('permissions[]'),[]);
    assert.match(form.get('file').name,/^[a-f0-9-]+\.pdf$/);
    const buffer=Buffer.from(await form.get('file').arrayBuffer());
    const range=options.headers['Content-Range'];
    if(range){
     const [,start,end,total]=range.match(/^bytes (\d+)-(\d+)\/(\d+)$/).map(Number);
     assert.equal(start,files.get(key)?.length??0);
     assert.equal(buffer.length,end-start+1);
     if(start)assert.equal(options.headers['X-Appwrite-ID'],key);
     ranges.push(range);
     files.set(key,Buffer.concat([files.get(key)??Buffer.alloc(0),buffer]));
     return json({$id:key,sizeOriginal:total,chunksTotal:Math.ceil(total/(5*1024*1024)),chunksUploaded:ranges.length},201);
    }
    files.set(key,buffer);
    if(behavior.loseStorageAck)throw new Error('Lost acknowledgement');
    return json({$id:key},201);
   }
   if(method==='DELETE'){
    if(behavior.failCleanup)return json({},503);
    return files.delete(id)?new Response(null,{status:204}):json({},404);
   }
   if(method==='GET'&&download){
    behavior.downloads++;
    return files.has(id)?new Response(files.get(id),{headers:{'Content-Type':'text/html'}}):json({},404);
   }
  }
  throw new Error(`Unexpected synthetic request ${method} ${url.pathname}`);
 };
});
beforeEach(()=>{
 stores={staff:new Map([[counselor.$id,counselor]]),leads:new Map([[leadId,{$id:leadId,owner:counselor.$id}]]),documents:new Map(),activities:new Map(),document_version_chains:new Map()};
 files=new Map();
 ranges=[];
 behavior={verdict:'stream: OK\0',downloads:0};
 scanned=0;
 process.env.CRM_CLAMD_SOCKET=scanner.path;
});
after(async()=>{
 globalThis.fetch=originalFetch;
 await vite?.close();
 await scanner?.close();
 for(const key of Object.keys(process.env))if(!(key in originalEnv))delete process.env[key];
 Object.assign(process.env,originalEnv);
});
const upload=(file=sample(),category='Passport',expiry='')=>workflow.uploadClientDocument(counselor,leadId,file,category,expiry);
const saved=()=>[...stores.documents.values()][0];
const event=()=>[...stores.activities.values()][0];

test('requires current lead access, size, matching extension/signature and valid calendar date',async()=>{
 for(const file of [
  new File([],'empty.pdf',{type:'application/pdf'}),
  new File([pdf],'wrong.jpg',{type:'application/pdf'}),
  new File(['spoof'],'spoof.pdf',{type:'application/pdf'}),
  new File([new Uint8Array(domain.documentLimit+1)],'large.pdf',{type:'application/pdf'}),
 ])await assert.rejects(()=>upload(file),reject(400));
 await assert.rejects(()=>upload(sample(),'Unknown'),reject(400));
 await assert.rejects(()=>upload(sample(),'Passport','2027-02-29'),reject(400));
 await assert.rejects(()=>workflow.uploadClientDocument(other,leadId,sample(),'Passport',''),reject(403));
 assert.equal(scanned,0);
 assert.equal(stores.activities.size,0);
 assert.equal(files.size,0);
});

test('scanner rejects detected content, scanner errors and absent socket before any storage or audit write',async()=>{
 behavior.verdict='stream: Synthetic.Test FOUND\0';
 await assert.rejects(()=>upload(),reject(422));
 assert.equal(scanned,pdf.length);
 for(const verdict of ['stream: scan limit ERROR\0','stream: OK','stream: OK\0extra']){
  behavior.verdict=verdict;
  await assert.rejects(()=>upload(),reject(503));
 }
 delete process.env.CRM_CLAMD_SOCKET;
 await assert.rejects(()=>upload(),reject(503));
 process.env.CRM_CLAMD_SOCKET='/tmp/nonexistent-proconsulting-test.sock';
 await assert.rejects(()=>upload(),reject(503));
 assert.equal(stores.activities.size,0);
 assert.equal(files.size,0);
});

test('uploads at the maximum size in Appwrite chunks after a complete scan',async()=>{
 const bytes=Buffer.alloc(domain.documentLimit);
 pdf.copy(bytes);
 await upload(new File([bytes],'large.pdf',{type:'application/pdf'}));
 assert.equal(scanned,bytes.length);
 assert.equal(ranges.length,4);
 assert.deepEqual(files.get(saved().fileId),bytes);
 assert.equal(saved().fileId,saved().$id);
 assert.ok(saved().scannedAt);
 assert.equal(event().event,'Document uploaded');
});

test('download returns a private attachment only after audit and current lead access',async()=>{
 await upload();
 const { $id }=saved();
 await assert.rejects(()=>workflow.downloadClientDocument(other,$id),reject(403));
 await assert.rejects(()=>workflow.downloadClientDocument({$id:'editor',role:'editor'},$id),reject(403));
 behavior.failAudit=true;
 await assert.rejects(()=>workflow.downloadClientDocument(counselor,$id));
 behavior.failAudit=false;
 assert.equal(behavior.downloads,0);
 const response=await workflow.downloadClientDocument(counselor,$id);
 assert.equal(response.headers.get('Content-Type'),'application/octet-stream');
 assert.equal(response.headers.get('Content-Disposition'),'attachment; filename="synthetic.pdf"');
 assert.equal(response.headers.get('Cache-Control'),'private, no-store');
 assert.equal(response.headers.get('X-Content-Type-Options'),'nosniff');
 assert.deepEqual(Buffer.from(await response.arrayBuffer()),pdf);
 behavior.transferOnDownload=true;
 await assert.rejects(()=>workflow.downloadClientDocument(counselor,$id),reject(403));
 assert.equal(behavior.downloads,1);
 assert.equal((await workflow.downloadClientDocument(other,$id)).status,200);
 delete saved().scannedAt;
 await assert.rejects(()=>workflow.downloadClientDocument(manager,$id),reject(409));
});

test('review checks version, lead, audit, expiry and lost acknowledgment',async()=>{
 await upload();
 const id=saved().$id;
 const review=(staff=counselor,expected='0')=>workflow.reviewClientDocument(staff,leadId,id,'Accepted','2028-02-29','Synthetic review',expected);
 await assert.rejects(()=>review(other),reject(403));
 stores.leads.set('another',{$id:'another',owner:counselor.$id});
 await assert.rejects(()=>workflow.reviewClientDocument(counselor,'another',id,'Accepted','','','0'),reject(403));
 behavior.failAudit=true;
 await assert.rejects(()=>review());
 assert.equal(saved().status,'Pending review');
 behavior.failAudit=false;
 behavior.loseReviewAck=true;
 await review();
 assert.equal(saved().expiresAt,'2028-02-29T18:59:59.999Z');
 assert.equal(domain.expiryDay(saved().expiresAt),'2028-02-29');
 assert.equal(domain.documentState(saved(),Date.parse('2028-02-29T12:00:00Z')),'Accepted');
 assert.equal(domain.documentState(saved(),Date.parse('2028-02-29T19:00:00Z')),'Expired');
 await assert.rejects(()=>review(),reject(409));
 assert.equal([...stores.activities.values()].at(-1).event,'Document reviewed');
});

test('rolls back absent metadata, preserves committed metadata and records uncertain orphans',async()=>{
 behavior.failAudit=true;
 await assert.rejects(()=>upload());
 assert.equal(files.size,0);
 behavior.failAudit=false;
 behavior.failMetadata=400;
 await assert.rejects(()=>upload(),reject(503));
 assert.equal(files.size,0);
 assert.equal(event().event,'Document upload rolled back');
 behavior.failMetadata=503;
 await assert.rejects(()=>upload(),reject(503));
 assert.equal(files.size,1);
 assert.equal(JSON.parse([...stores.activities.values()].at(-1).details).state,'pending');
 files.clear();
 behavior.uncertain=true;
 await assert.rejects(()=>upload(),reject(503));
 assert.equal(files.size,1);
 assert.equal(JSON.parse([...stores.activities.values()].at(-1).details).state,'pending');
 behavior.uncertain=behavior.failMetadata=false;
 behavior.loseMetadataAck=true;
 await upload();
 assert.ok(files.has(saved().fileId));
 assert.equal([...stores.activities.values()].at(-1).event,'Document uploaded');
 behavior.loseStorageAck=true;
 await assert.rejects(()=>upload(),reject(503));
 assert.equal(stores.documents.size,1);
 assert.ok(files.has(JSON.parse([...stores.activities.values()].at(-1).details).fileId));
});

test('document listing paginates and body limits apply to measured bytes',async()=>{
 for(let index=0;index<105;index++){
  const id='synthetic-'+index;
  stores.documents.set(id,{$id:id,leadId,category:'Passport'});
 }
 stores.documents.set('different',{$id:'different',leadId:'another'});
 assert.equal((await workflow.documentsFor(counselor,leadId)).documents.length,105);
 const request=new Request('https://example.invalid',{method:'POST',headers:{'Content-Type':'multipart/form-data; boundary=x','Content-Length':'1'},body:new Uint8Array(1025)});
 await assert.rejects(()=>storage.boundedUploadForm(request,1024,'Document'),reject(413));
});


test('team downloads recheck current manager and parent, redact filenames and deny unscanned files',async()=>{
 await upload();
 const doc=saved();
 const scoped={...manager,managerScope:'team',teamId:'alpha'};
 const parent=stores.leads.get(leadId);
 parent.teamId='beta';
 await assert.rejects(()=>workflow.downloadClientDocument(scoped,doc.$id,async()=>scoped),reject(404));
 parent.teamId='alpha';
 await assert.rejects(()=>workflow.downloadClientDocument(scoped,doc.$id,async()=>({...scoped,teamId:'beta'})),reject(403));
 await assert.rejects(()=>workflow.downloadClientDocument(scoped,doc.$id,async()=>{
  parent.teamId='beta';
  return scoped;
 }),reject(404));
 assert.equal(behavior.downloads,0);
 parent.teamId='alpha';
 const response=await workflow.downloadClientDocument(scoped,doc.$id,async()=>scoped);
 assert.equal(response.headers.get('Content-Disposition'),'attachment; filename="document.pdf"');
 assert.deepEqual(Buffer.from(await response.arrayBuffer()),pdf);
 doc.scannedAt='';
 await assert.rejects(()=>workflow.downloadClientDocument(scoped,doc.$id,async()=>scoped),reject(409));
 assert.equal(behavior.downloads,1);
});


test('team document uploads require opt-in and current scope and still use the scanner',async()=>{
 const previous=process.env.ENABLE_TEAM_DOCUMENT_UPLOADS;
 const scoped={...manager,managerScope:'team',teamId:'alpha'};
 const parent=stores.leads.get(leadId);
 parent.teamId='alpha';
 stores.staff=new Map([[scoped.$id,scoped]]);
 const uploadTeam=()=>workflow.uploadClientDocument(scoped,leadId,new File([pdf],'synthetic.pdf',{type:'application/pdf'}),'Passport','');
 try {
  delete process.env.ENABLE_TEAM_DOCUMENT_UPLOADS;
  await assert.rejects(uploadTeam,reject(403));
  process.env.ENABLE_TEAM_DOCUMENT_UPLOADS='true';
  parent.teamId='beta';
  await assert.rejects(uploadTeam,reject(404));
  parent.teamId='alpha';
  stores.staff.set(scoped.$id,{...scoped,teamId:'beta'});
  await assert.rejects(uploadTeam,reject(403));
  assert.equal(files.size,0);
  stores.staff.set(scoped.$id,scoped);
  await uploadTeam();
  assert.equal(saved().uploadedBy,scoped.$id);
  assert.ok(saved().scannedAt);
  assert.equal(files.size,1);
 }finally{
  if(previous===undefined)delete process.env.ENABLE_TEAM_DOCUMENT_UPLOADS;
  else process.env.ENABLE_TEAM_DOCUMENT_UPLOADS=previous;
 }
});

test('stable upload submissions confirm completed retries and reject changed content without another private file',async()=>{
 const nonce='d21265d0-363f-4a4c-b777-000000000001';
 await workflow.uploadClientDocument(counselor,leadId,sample(),'Passport','2030-01-01',nonce);
 const first=saved(),initialFiles=files.size,initialEvents=stores.activities.size;
 assert.equal(initialFiles,1);assert.equal(initialEvents,1);
 await workflow.uploadClientDocument(counselor,leadId,sample(),'Passport','2030-01-01',nonce);
 assert.equal(files.size,initialFiles);assert.equal(stores.documents.size,1);assert.equal(stores.activities.size,initialEvents);
 first.status='Accepted';first.reviewVersion=1;first.expiresAt='2031-01-01T00:00:00Z';
 await workflow.uploadClientDocument(counselor,leadId,sample(),'Passport','2030-01-01',nonce);
 assert.equal(saved().status,'Accepted');assert.equal(saved().reviewVersion,1);
 for(const [file,category,expiry] of [[sample(),'Transcript','2030-01-01'],[sample(),'Passport','2032-01-01'],[new File([pdf],'different.pdf',{type:'application/pdf'}),'Passport','2030-01-01'],[new File([Buffer.concat([pdf,Buffer.from('changed')])],'synthetic.pdf',{type:'application/pdf'}),'Passport','2030-01-01']])await assert.rejects(workflow.uploadClientDocument(counselor,leadId,file,category,expiry,nonce),reject(409));
 assert.equal(files.size,1);assert.equal(stores.documents.size,1);
 stores.leads.get(leadId).owner='other';await assert.rejects(workflow.uploadClientDocument(counselor,leadId,sample(),'Passport','2030-01-01',nonce),reject(403));
});
test('unresolved stable upload intents never retry storage or erase uncertain files',async()=>{
 const nonce='d21265d0-363f-4a4c-b777-000000000002';behavior.loseStorageAck=true;
 await assert.rejects(workflow.uploadClientDocument(counselor,leadId,sample(),'Passport','',nonce),reject(503));assert.equal(files.size,1);assert.equal(stores.documents.size,0);assert.equal(stores.activities.size,1);
 behavior.loseStorageAck=false;const originalFile=[...files.keys()][0];
 await assert.rejects(workflow.uploadClientDocument(counselor,leadId,sample(),'Passport','',nonce),reject(503));assert.equal(files.size,1);assert.equal([...files.keys()][0],originalFile);assert.equal(stores.activities.size,1);
 await assert.rejects(workflow.uploadClientDocument(counselor,leadId,sample(),'Transcript','',nonce),reject(409));
 await assert.rejects(workflow.uploadClientDocument(counselor,leadId,sample(),'Passport','','invalid'),reject(400));
});
test('native multipart upload authenticates before buffering, scans, deduplicates retries and rejects unsafe payloads',async()=>{
 const send=async(resource,options={})=>{
  const request=new Request('https://crm.example.invalid/admin/mobile/v1/'+resource,options),params={resource:resource.split('?')[0]};
  return (request.method==='GET'?mobile.loader:mobile.action)({request,params,context:{}});
 };
 const login=await send('session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'synthetic@example.invalid',password:'synthetic'})});assert.equal(login.status,200);
 const {token}=await login.json(),headers={Authorization:`Bearer ${token}`};
 const capability=await(await send('lead-documents?id='+leadId,{headers})).json();assert.ok(capability.upload.maxBytes===20000000);assert.match(capability.upload.submissionId,/^[a-f0-9-]{36}$/);
 const form=(category='Passport')=>{const value=new FormData();value.set('submissionId',capability.upload.submissionId);value.set('category',category);value.set('expiryDay','');value.set('file',sample());return value;};
 assert.equal((await send('document-upload?id='+leadId,{method:'POST',body:form()})).status,401);assert.equal(scanned,0);
 assert.equal((await send('document-upload?id='+leadId,{method:'POST',headers,body:form()})).status,200);assert.equal(scanned,pdf.length);assert.equal(files.size,1);
 assert.equal((await send('document-upload?id='+leadId,{method:'POST',headers,body:form()})).status,200);assert.equal(files.size,1);assert.equal(stores.documents.size,1);
 assert.equal((await send('document-upload?id='+leadId,{method:'POST',headers,body:form('Transcript')})).status,409);
 assert.equal((await send('document-upload?id='+leadId,{method:'POST',headers:{...headers,'Content-Length':'21000000'},body:form()})).status,413);
 stores.leads.get(leadId).owner='other';scanned=0;assert.equal((await send('document-upload?id='+leadId,{method:'POST',headers,body:form()})).status,403);assert.equal(scanned,0);
});

test('native binary download preserves private bytes and denies missing scans, roles, audit failure and ownership changes',async()=>{
 const send=async(resource,options={})=>{const request=new Request('https://crm.example.invalid/admin/mobile/v1/'+resource,options);return (request.method==='GET'?mobile.loader:mobile.action)({request,params:{resource:resource.split('?')[0]},context:{}});};
 const login=await send('session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'synthetic@example.invalid',password:'synthetic'})});
 const {token}=await login.json(),headers={Authorization:`Bearer ${token}`};
 await upload();const record=saved(),resource='document-download?id='+record.$id;
 assert.equal((await send(resource)).status,401);assert.equal(behavior.downloads,0);
 const metadata=await(await send('lead-documents?id='+leadId,{headers})).json();assert.equal(metadata.documents[0].mime,'application/pdf');assert.equal(metadata.documents[0].canDownload,true);assert.equal(metadata.documents[0].fileId,undefined);assert.equal(metadata.documents[0].checksum,undefined);
 const response=await send(resource,{headers});assert.equal(response.status,200);assert.match(response.headers.get('Cache-Control'),/private, no-store/);assert.match(response.headers.get('X-Robots-Tag'),/noindex/);assert.equal(response.headers.get('X-Content-Type-Options'),'nosniff');assert.deepEqual(Buffer.from(await response.arrayBuffer()),pdf);
 behavior.failAudit=true;assert.equal((await send(resource,{headers})).status,503);assert.equal(behavior.downloads,1);behavior.failAudit=false;
 const scan=record.scannedAt;for(const value of ['', 'invalid-scan-marker']){record.scannedAt=value;assert.equal((await send(resource,{headers})).status,409);assert.equal((await(await send('lead-documents?id='+leadId,{headers})).json()).documents[0].canDownload,false);}record.scannedAt=scan;
 const mime=record.mime;record.mime='text/html';assert.equal((await send(resource,{headers})).status,409);record.mime=mime;
 stores.staff.set(counselor.$id,{...counselor,role:'editor'});assert.equal((await send(resource,{headers})).status,403);stores.staff.set(counselor.$id,counselor);
 behavior.transferOnDownload=true;assert.equal((await send(resource,{headers})).status,403);assert.equal(behavior.downloads,1);
 assert.equal((await send('document-upload?id='+leadId,{headers})).status,405);assert.equal((await send('document-review?id='+leadId,{headers})).status,405);
});


test('authenticated duplicate document move preserves file and current scoped download checks',async()=>{
 const pair={contactGroup:'synthetic-contact',service:'Education',country:'Italy',stage:'New',version:1,owner:counselor.$id};Object.assign(stores.leads.get(leadId),pair);stores.leads.set('retained',{$id:'retained',...pair});stores.staff.set(manager.$id,manager);
 await upload();const document=saved(),fileId=document.fileId,scannedAt=document.scannedAt;const legacy={$id:'legacy',leadId, fileId:'legacy-file',name:'legacy.pdf',mime:'application/pdf',category:'Passport',status:'Pending review'};stores.documents.set(legacy.$id,legacy);files.set('legacy-file',pdf);
 behavior.accountId=manager.$id;const login=await auth.signIn(new Request('https://crm.example.invalid/admin/login',{headers:{Origin:'https://crm.example.invalid'}}),'manager@example.invalid','synthetic');const cookie=login.headers.get('Set-Cookie').split(';')[0];process.env.CRM_DUPLICATE_DOCUMENT_MOVE_ENABLED='true';
 const move=async(id,version)=>{const body=new FormData();for(const [key,value] of Object.entries({intent:'move-document',document:`${id}:${version}`,retainedEnquiry:'retained',version:'1',targetVersion:'1',reason:'Synthetic duplicate'}))body.set(key,value);return duplicateReview.action({params:{id:leadId},request:new Request('https://crm.example.invalid/admin/duplicate',{method:'POST',headers:{Cookie:cookie,Origin:'https://crm.example.invalid'},body})});};
 try {const result=await move(document.$id,0);assert.equal(result.success,true);assert.equal(result.document,true);const current=stores.documents.get(document.$id);assert.equal(current.leadId,'retained');assert.equal(current.reviewVersion,1);assert.equal(current.fileId,fileId);assert.equal(current.scannedAt,scannedAt);assert.deepEqual(Buffer.from(await(await workflow.downloadClientDocument(counselor,document.$id)).arrayBuffer()),pdf);await assert.rejects(()=>workflow.downloadClientDocument(other,document.$id),reject(403));await assert.rejects(()=>workflow.reviewClientDocument(counselor,leadId,document.$id,'Accepted','','','0'),reject(403));stores.leads.get('retained').owner=other.$id;await assert.rejects(()=>workflow.downloadClientDocument(counselor,document.$id),reject(403));assert.equal((await workflow.downloadClientDocument(other,document.$id)).status,200);stores.leads.get('retained').owner=counselor.$id;assert.equal((await move(legacy.$id,0)).success,true);await assert.rejects(()=>workflow.downloadClientDocument(counselor,legacy.$id),reject(409));assert.equal(behavior.downloads,2);
  stores.documents.set('racing',{$id:'racing',leadId,fileId:'legacy-file',name:'synthetic.pdf',mime:'application/pdf',category:'Passport',status:'Accepted',scannedAt:'2030-01-01T00:00:00Z',reviewVersion:0});
  let release,entered,read;const wait=new Promise(r=>release=r),hit=new Promise(r=>entered=r),initialRead=new Promise(r=>read=r);behavior.pauseDocumentPatch={enter:entered,wait};const moving=move('racing',0);await hit;behavior.onDocumentRead=read;const downloading=workflow.downloadClientDocument(counselor,'racing');await initialRead;release();assert.equal((await moving).success,true);await assert.rejects(()=>downloading,reject(409));assert.equal(behavior.downloads,2);
 } finally{delete process.env.CRM_DUPLICATE_DOCUMENT_MOVE_ENABLED;}
});

test('web and native link reviewed document versions without deleting files',async()=>{process.env.CRM_DOCUMENT_VERSIONING_ENABLED='true';process.env.CRM_MOBILE_DOCUMENT_VERSIONING_ENABLED='true';try{stores.leads.get(leadId).version=1;const base={leadId,category:'Passport',expiresAt:'',scannedAt:'2030-01-01T00:00:00Z',reviewVersion:1,mime:'application/pdf',reviewNotes:''};stores.documents.set('old',{$id:'old',name:'Old synthetic',...base,status:'Accepted'});stores.documents.set('new',{$id:'new',name:'New synthetic',...base,status:'Pending review'});const send=async(resource,options={})=>{const request=new Request('https://crm.example.invalid/admin/mobile/v1/'+resource,options);return (request.method==='GET'?mobile.loader:mobile.action)({request,params:{resource:resource.split('?')[0]},context:{}});};const login=await send('session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'synthetic@example.invalid',password:'synthetic'})}),{token}=await login.json(),headers={Authorization:`Bearer ${token}`};const before=await(await send('lead-documents?id='+leadId,{headers})).json();assert.equal(before.documentVersioning.linkVersion,0);const payload={leadVersion:1,linkVersion:0,previous:'old',previousVersion:1,next:'new',nextVersion:1,reason:'Synthetic'},linked=await send('document-versions?id='+leadId,{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(payload)});assert.equal(linked.status,200);const after=await(await send('lead-documents?id='+leadId,{headers})).json();assert.equal(after.documents.find(row=>row.id==='old').superseded,true);assert.equal(after.documents.find(row=>row.id==='new').replaces,'old');const webLogin=await auth.signIn(new Request('https://crm.example.invalid/admin/login',{headers:{Origin:'https://crm.example.invalid'}}),'synthetic@example.invalid','synthetic'),cookie=webLogin.headers.get('Set-Cookie').split(';')[0],url='https://crm.example.invalid/admin/leads/'+leadId+'/documents',web=await documentsPage.loader({request:new Request(url,{headers:{Cookie:cookie}}),params:{id:leadId}});assert.equal(web.data.versionLinksVersion,1);const form=new URLSearchParams({intent:'link-version',leadVersion:'1',linkVersion:'0',previous:'old:1',next:'new:1',reason:'Synthetic'}),action=await documentsPage.action({request:new Request(url,{method:'POST',headers:{Cookie:cookie,Origin:'https://crm.example.invalid'},body:form}),params:{id:leadId}});assert.equal(action.success,true);assert.equal(stores.documents.size,2);}finally{delete process.env.CRM_DOCUMENT_VERSIONING_ENABLED;delete process.env.CRM_MOBILE_DOCUMENT_VERSIONING_ENABLED;}});

test('team expiry preview is gated, scoped, scanned and excludes replaced or no-longer-due documents',async()=>{
 await upload();const doc=saved(),scoped={...manager,active:true,managerScope:'team',teamId:'alpha'},parent=stores.leads.get(leadId);parent.teamId='alpha';doc.expiresAt=new Date(Date.now()+86400000).toISOString();
 const flags=['CRM_MOBILE_TEAM_DOCUMENT_EXPIRY_PREVIEW_ENABLED','CRM_DOCUMENT_EXPIRY_REVIEW_ENABLED','CRM_DOCUMENT_VERSIONING_ENABLED','CRM_TEAM_DOCUMENT_EXPIRY_REVIEW_ENABLED','CRM_MOBILE_DOCUMENT_EXPIRY_REVIEW_ENABLED','CRM_MOBILE_TEAM_DOCUMENT_EXPIRY_REVIEW_ENABLED'];for(const flag of flags)process.env[flag]='true';
 try{const get=()=>workflow.downloadClientDocument(scoped,doc.$id,async()=>scoped,true);const response=await get();assert.equal(response.headers.get('Content-Disposition'),'attachment; filename="document.pdf"');assert.deepEqual(Buffer.from(await response.arrayBuffer()),pdf);doc.expiresAt=new Date(Date.now()+60*86400000).toISOString();await assert.rejects(get,reject(409));doc.expiresAt=new Date(Date.now()+86400000).toISOString();stores.documents.set('replacement',{$id:'replacement',leadId,category:doc.category});stores.document_version_chains.set(leadId,{$id:leadId,leadId,version:1,links:JSON.stringify([{previous:doc.$id,next:'replacement'}])});await assert.rejects(get,reject(409));stores.document_version_chains.clear();doc.scannedAt='';await assert.rejects(get,reject(409));doc.scannedAt=new Date().toISOString();parent.teamId='beta';await assert.rejects(get,reject(404));parent.teamId='alpha';delete process.env.CRM_MOBILE_TEAM_DOCUMENT_EXPIRY_PREVIEW_ENABLED;await assert.rejects(get,reject(403));}finally{for(const flag of flags)delete process.env[flag];}
});

test('mobile team expiry preview requires its capability and returns private scoped bytes',async()=>{
 await upload();const doc=saved();doc.expiresAt=new Date(Date.now()+86400000).toISOString();stores.leads.get(leadId).teamId='alpha';stores.staff.set('manager',{$id:'manager',name:'Synthetic manager',role:'manager',managerScope:'team',teamId:'alpha',active:true});behavior.accountId='manager';
 const flags=['CRM_APPOINTMENT_WEEK_ENABLED','CRM_MOBILE_APPOINTMENT_WEEK_ENABLED','CRM_MOBILE_TEAM_CALENDAR_ENABLED','CRM_DOCUMENT_EXPIRY_REVIEW_ENABLED','CRM_DOCUMENT_VERSIONING_ENABLED','CRM_TEAM_DOCUMENT_EXPIRY_REVIEW_ENABLED','CRM_MOBILE_DOCUMENT_EXPIRY_REVIEW_ENABLED','CRM_MOBILE_TEAM_DOCUMENT_EXPIRY_REVIEW_ENABLED'];for(const flag of flags)process.env[flag]='true';
 const send=async(resource,options={})=>{const request=new Request('https://crm.example.invalid/admin/mobile/v1/'+resource,options);return (request.method==='GET'?mobile.loader:mobile.action)({request,params:{resource:resource.split('?')[0]},context:{}});};
 try{const login=await send('session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'synthetic@example.invalid',password:'synthetic'})}),session=await login.json(),headers={Authorization:`Bearer ${session.token}`},resource='team-document-expiry-download?id='+doc.$id;assert.notEqual(session.teamDocumentExpiryPreviewAvailable,true);assert.equal((await send(resource,{headers})).status,404);process.env.CRM_MOBILE_TEAM_DOCUMENT_EXPIRY_PREVIEW_ENABLED='true';const refreshed=await(await send('session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'synthetic@example.invalid',password:'synthetic'})})).json();assert.equal(refreshed.teamDocumentExpiryPreviewAvailable,true);const response=await send(resource,{headers});assert.equal(response.status,200);assert.match(response.headers.get('Cache-Control'),/private, no-store/);assert.deepEqual(Buffer.from(await response.arrayBuffer()),pdf);stores.leads.get(leadId).teamId='beta';assert.equal((await send(resource,{headers})).status,404);}finally{delete process.env.CRM_MOBILE_TEAM_DOCUMENT_EXPIRY_PREVIEW_ENABLED;for(const flag of flags)delete process.env[flag];}
});
