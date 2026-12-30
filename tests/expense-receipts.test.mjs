import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';
import {documentScanner} from './helpers/document-scanner.mjs';

test('expense receipts require scanned files and current owner access, preserve private metadata and audit downloads',async()=>{
 const root=fileURLToPath(new URL('../',import.meta.url));
 const vite=await createServer({configFile:false,root,resolve:{alias:{'~':root+'app'}},server:{middlewareMode:true,hmr:false,ws:false},logLevel:'error'});
 const originalFetch=globalThis.fetch,originalEnv={...process.env};
 const id='a'.repeat(32),owner={$id:'owner',active:true,role:'owner'};
 const expense={$id:id,description:'Synthetic office expense'};
 let role='owner',verdict='stream: OK\0',failUpload=false;
 const files=new Map(),events=[];
 const scanner=await documentScanner(()=>verdict);
 try{
 Object.assign(process.env,{NODE_ENV:'test',APPWRITE_ENDPOINT:'http://127.0.0.1/v1',APPWRITE_PROJECT_ID:'synthetic',APPWRITE_DATABASE_ID:'synthetic',APPWRITE_API_KEY:'synthetic',CRM_CLAMD_SOCKET:scanner.path});
 globalThis.fetch=async(input,options={})=>{
  const url=new URL(input);
  if(url.pathname.endsWith('/staff/documents/owner'))return Response.json({...owner,role});
  if(url.pathname.includes('/storage/')){
   if(options.method==='POST'){
    if(failUpload)throw Error('Synthetic upload interruption');
    const fileId=options.body.get('fileId'),file=options.body.get('file');
    files.set(fileId,new Uint8Array(await file.arrayBuffer()));
    return Response.json({$id:fileId});
   }
   const fileId=url.pathname.split('/').at(-2);
   assert.ok(files.has(fileId));
   return new Response(files.get(fileId));
  }
  if(url.pathname.endsWith('/expenses/documents/'+id)){
   if(options.method==='PATCH')Object.assign(expense,JSON.parse(options.body).data);
   return Response.json(expense);
  }
  if(url.pathname.includes('/activities/documents')){
   if(options.method==='POST'){events.push(JSON.parse(options.body).data);return Response.json({$id:'event'});}
   return Response.json({});
  }
  assert.fail('Unexpected request');
 };
 const service=await vite.ssrLoadModule('/app/admin/expense-receipts.server.ts');
 const pdf=()=>new File(['%PDF-synthetic receipt'],'receipt.pdf',{type:'application/pdf'});
 for(const role of ['admin','manager','counselor']){
  await assert.rejects(service.attachExpenseReceipt({...owner,role},id,pdf()),e=>e.status===403);
  await assert.rejects(service.downloadExpenseReceipt({...owner,role},id),e=>e.status===403);
 }
 await assert.rejects(service.attachExpenseReceipt(owner,id,new File(['bad'],'bad.pdf',{type:'application/pdf'})),e=>e.status===400);
 verdict='stream: synthetic FOUND\0';
 await assert.rejects(service.attachExpenseReceipt(owner,id,pdf()),e=>e.status===422);
 assert.equal(files.size,0);
 verdict='stream: OK\0';role='admin';
 await assert.rejects(service.attachExpenseReceipt(owner,id,pdf()),e=>e.status===403);
 role='owner';failUpload=true;
 await assert.rejects(service.attachExpenseReceipt(owner,id,pdf()),e=>e.status===503);
 assert.equal(expense.receiptFileId,undefined);
 failUpload=false;
 await service.attachExpenseReceipt(owner,id,pdf());
 assert.equal(files.size,1);
 assert.match(expense.receiptChecksum,/^[a-f0-9]{64}$/);
 const view=await service.expenseReceipt(owner,id);
 assert.deepEqual(view,{id,description:expense.description,receiptName:'receipt.pdf'});
 assert.ok(!JSON.stringify(view).includes('receiptFileId'));
 await assert.rejects(service.attachExpenseReceipt(owner,id,pdf()),e=>e.status===409);
 const download=await service.downloadExpenseReceipt(owner,id);
 assert.equal(download.headers.get('Cache-Control'),'private, no-store');
 assert.match(download.headers.get('Content-Disposition'),/attachment/);
 assert.equal(await download.text(),'%PDF-synthetic receipt');
 assert.ok(events.some(event=>event.event==='Receipt download requested'));
 expense.receiptScannedAt='';
 await assert.rejects(service.downloadExpenseReceipt(owner,id),e=>e.status===404);
 }finally{
 globalThis.fetch=originalFetch;
 for(const key of Object.keys(process.env))if(!(key in originalEnv))delete process.env[key];
 Object.assign(process.env,originalEnv);await scanner.close();await vite.close();
 }
});

test('native receipt retries bind immutable content, never duplicate uncertain storage, and retain owner-only binary scope',async()=>{
 const root=fileURLToPath(new URL('../',import.meta.url)),vite=await createServer({configFile:false,root,resolve:{alias:{'~':root+'app'}},server:{middlewareMode:true,hmr:false,ws:false},logLevel:'error'}),originalFetch=globalThis.fetch,env={...process.env};
 const scanner=await documentScanner(()=> 'stream: OK\0'),id='a'.repeat(32),owner={$id:'owner',role:'owner',active:true};
 let row={$id:id,description:'Synthetic receipt expense'},role='owner',uploadCount=0,uncertain=false,metadataLost=false,roleAfterAudit=false,auditLost=false;const activities=new Map(),files=new Map();
 try{
 Object.assign(process.env,{NODE_ENV:'test',APPWRITE_ENDPOINT:'http://127.0.0.1/v1',APPWRITE_PROJECT_ID:'synthetic',APPWRITE_DATABASE_ID:'synthetic',APPWRITE_API_KEY:'synthetic',CRM_CLAMD_SOCKET:scanner.path,SESSION_SECRET:'synthetic-receipt-session-secret-for-test',DASHBOARD_URL:'https://crm.example.invalid'});
 globalThis.fetch=async(input,options={})=>{
  const u=new URL(input),method=options.method||'GET',body=typeof options.body==='string'?JSON.parse(options.body):null;
  if(u.pathname.endsWith('/account/sessions/email'))return Response.json({secret:'synthetic-receipt-session',expire:new Date(Date.now()+3600000).toISOString()});if(u.pathname.endsWith('/account'))return Response.json({$id:owner.$id});
  if(u.pathname.endsWith('/staff/documents/owner'))return Response.json({...owner,role});
  if(u.pathname.endsWith('/expenses/documents/'+id)){if(method==='PATCH'){Object.assign(row,body.data);if(metadataLost)return Response.json({}, {status:503});}return Response.json(row);}
  if(u.pathname.includes('/activities/documents')){const key=u.pathname.split('/').at(-1);if(method==='GET')return activities.has(key)?Response.json(activities.get(key)):Response.json({}, {status:404});if(method==='POST'){const item={$id:body.documentId,...body.data};activities.set(item.$id,item);if(auditLost)return Response.json({}, {status:503});if(roleAfterAudit)role='admin';return Response.json(item);}if(method==='PATCH'){Object.assign(activities.get(key),body.data);return Response.json(activities.get(key));}}
  if(u.pathname.includes('/storage/')){if(method==='POST'){uploadCount++;if(uncertain)throw Error('Synthetic uncertain storage');const fileId=options.body.get('fileId');files.set(fileId,new Uint8Array(await options.body.get('file').arrayBuffer()));return Response.json({$id:fileId});}const fileId=u.pathname.split('/').at(-2);return new Response(files.get(fileId));}
  assert.fail('Unexpected synthetic receipt request');
 };
 const service=await vite.ssrLoadModule('/app/admin/expense-receipts.server.ts'),mobile=await vite.ssrLoadModule('/app/admin/mobile-api.ts');const token='11111111-1111-4111-8111-111111111111',pdf=(name='synthetic.pdf',text='%PDF-synthetic receipt')=>new File([text],name,{type:'application/pdf'});
 const initial=await service.nativeExpenseReceipt(owner,id);assert.equal(initial.canAttach,true);assert.equal(initial.maxBytes,5*1024*1024);assert.ok(initial.submissionId);assert.equal('receiptFileId' in initial,false);
 await service.attachExpenseReceipt(owner,id,pdf(),token);await service.attachExpenseReceipt(owner,id,pdf(),token);assert.equal(uploadCount,1);
 await assert.rejects(service.attachExpenseReceipt(owner,id,pdf('changed.pdf'),token),e=>e.status===409);assert.equal(uploadCount,1);
 const attached=await service.nativeExpenseReceipt(owner,id);assert.equal(attached.canAttach,false);assert.equal(attached.canDownload,true);assert.equal(attached.mime,'application/pdf');assert.equal('receiptChecksum' in attached,false);
 row.receiptScannedAt='invalid';assert.equal((await service.nativeExpenseReceipt(owner,id)).canDownload,false);row.receiptScannedAt=new Date().toISOString();
 const send=(resource,options={})=>{const request=new Request('https://crm.example.invalid/admin/mobile/v1/'+resource+'?id='+id,options);return(request.method==='GET'?mobile.loader:mobile.action)({request,params:{resource}});};
 const login=await send('session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'synthetic@example.invalid',password:'synthetic'})});const {token:session}=await login.json(),headers={Authorization:`Bearer ${session}`,'X-CRM-Finance-Client':'currency-aware-v1'};
 const binary=await send('expense-receipt-download',{headers});assert.equal(binary.status,200);assert.equal(await binary.text(),'%PDF-synthetic receipt');assert.equal(binary.headers.get('Cache-Control'),'private, no-store');assert.equal(binary.headers.get('X-Robots-Tag'),'noindex, nofollow');assert.equal((await send('expense-receipt-upload',{headers})).status,405);
 roleAfterAudit=true;await assert.rejects(service.downloadExpenseReceipt(owner,id),e=>e.status===403);roleAfterAudit=false;role='owner';
 row={$id:id,description:'Synthetic receipt expense'};activities.clear();auditLost=true;const prior=uploadCount;await assert.rejects(service.attachExpenseReceipt(owner,id,pdf(),token),e=>e.status===503);auditLost=false;await assert.rejects(service.attachExpenseReceipt(owner,id,pdf(),token),e=>e.status===503);assert.equal(uploadCount,prior);
 row={$id:id,description:'Synthetic receipt expense'};activities.clear();uncertain=true;await assert.rejects(service.attachExpenseReceipt(owner,id,pdf(),token),e=>e.status===503);const count=uploadCount;uncertain=false;await assert.rejects(service.attachExpenseReceipt(owner,id,pdf(),token),e=>e.status===503);assert.equal(uploadCount,count);
 row={$id:id,description:'Synthetic receipt expense'};activities.clear();metadataLost=true;await assert.rejects(service.attachExpenseReceipt(owner,id,pdf(),token),e=>e.status===503);metadataLost=false;await service.attachExpenseReceipt(owner,id,pdf(),token);assert.equal(uploadCount,count+1);
 row={$id:id,description:'Synthetic receipt expense'};activities.clear();
 const multipart=new FormData();multipart.set('submissionId',token);multipart.set('receipt',pdf());const beforeUpload=uploadCount;
 const post=()=>send('expense-receipt-upload',{method:'POST',headers,body:multipart});assert.equal((await post()).status,200);assert.equal((await post()).status,200);assert.equal(uploadCount,beforeUpload+1);
 const malformed=new FormData();malformed.set('receipt',pdf());assert.equal((await send('expense-receipt-upload',{method:'POST',headers,body:malformed})).status,400);
 role='admin';assert.equal((await send('expense-receipt',{headers})).status,403);assert.equal((await send('expense-receipt-download',{headers})).status,403);
 }finally{globalThis.fetch=originalFetch;process.env={...env};await scanner.close();await vite.close();}
});
