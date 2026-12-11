import test,{before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';
const env={...process.env},fetchOriginal=globalThis.fetch,root=fileURLToPath(new URL('../',import.meta.url));
const actor={$id:'manager',name:'Synthetic manager',role:'manager',active:true},lead={$id:'anchor',name:'Original enquiry',email:'original@example.invalid',phone:'+441234567890',owner:'counselor',version:3,contactGroup:'synthetic-group'};
let vite,api,mobile,web,auth,stores,behavior,writes;
const rejected=status=>error=>error instanceof Response&&error.status===status;
const form=(extra={})=>{const f=new FormData();for(const [key,value] of Object.entries({group:'synthetic-group',version:'0',anchorVersion:'3',name:'Corrected contact',email:'UPDATED@EXAMPLE.INVALID',phone:'+44 1234 567890',reason:'Synthetic correction',...extra}))f.set(key,value);return f;};
before(async()=>{
 Object.assign(process.env,{NODE_ENV:'test',CRM_CONTACT_MASTER_ENABLED:'true',APPWRITE_ENDPOINT:'http://127.0.0.1/v1',APPWRITE_PROJECT_ID:'synthetic',APPWRITE_API_KEY:'synthetic',APPWRITE_DATABASE_ID:'synthetic',SESSION_SECRET:'synthetic-contact-session-secret-for-test',DASHBOARD_URL:'https://crm.example.invalid'});
 vite=await createServer({root,configFile:false,resolve:{alias:{'~':root+'app'}},server:{middlewareMode:true,hmr:false,ws:false},logLevel:'error'});api=await vite.ssrLoadModule('/app/admin/contact-master.server.ts');mobile=await vite.ssrLoadModule('/app/admin/mobile-api.ts');web=await vite.ssrLoadModule('/app/admin/contact-profile.tsx');auth=await vite.ssrLoadModule('/app/admin/auth.server.ts');
 globalThis.fetch=async(input,options={})=>{
  const url=new URL(input),m=url.pathname.match(/\/collections\/([^/]+)\/documents(?:\/([^/]+))?$/),method=options.method||'GET';if(url.pathname.endsWith('/account/sessions/email'))return Response.json({secret:'synthetic-contact-session',expire:new Date(Date.now()+3600000).toISOString()});if(url.pathname.endsWith('/account'))return Response.json({$id:actor.$id});assert.ok(m,'Unexpected synthetic request');const [,collection,id]=m,store=stores[collection];assert.ok(store,'Unexpected collection');
  if(method==='GET'&&!id){let rows=[...store.values()];for(const query of url.searchParams.getAll('queries[]').map(JSON.parse)){if(query.method==='equal')rows=rows.filter(row=>query.values.includes(row[query.attribute]));if(query.method==='notEqual')rows=rows.filter(row=>!query.values.includes(row[query.attribute]));}return Response.json({documents:rows,total:rows.length});}
  if(method==='GET'){if(collection==='contact_profiles'&&behavior.relink){stores.leads.get('anchor').contactGroup='changed-group';}return store.has(id)?Response.json(store.get(id)):Response.json({}, {status:404});}
  const body=options.body?JSON.parse(options.body):{};writes.push(collection);
  if(collection==='activities'&&behavior.audit) return Response.json({}, {status:503});
  if(method==='POST'){if(store.has(body.documentId))return Response.json({}, {status:409});const item={$id:body.documentId||'activity',...body.data};store.set(item.$id,item);if(collection==='contact_profiles'&&behavior.uncertain)return Response.json({}, {status:503});return Response.json(item);}
  if(method==='PATCH'){if(behavior.reject)return Response.json({}, {status:400});const item={...store.get(id),...body.data};store.set(id,item);if(behavior.uncertain)return Response.json({}, {status:503});return Response.json(item);}
  if(method==='DELETE'){store.delete(id);return new Response(null,{status:204});}
  throw Error('Unexpected synthetic method');
 };
});
beforeEach(()=>{process.env.NODE_ENV='test';process.env.CRM_CONTACT_MASTER_ENABLED='true';stores={staff:new Map([[actor.$id,{...actor}]]),leads:new Map([[lead.$id,{...lead}]]),contact_profiles:new Map(),activities:new Map(),locks:new Map(),tasks:new Map(),cases:new Map(),appointments:new Map(),documents:new Map(),consultations:new Map()};behavior={};writes=[];});
after(async()=>{globalThis.fetch=fetchOriginal;process.env={...env};await vite.close();});
test('shared master correction is versioned/audited without rewriting original enquiries',async()=>{
 const absent=await api.contactMasterFor(actor,'anchor');assert.equal(absent.profile,null);assert.equal(absent.anchorVersion,3);
 const result=await api.saveContactMaster(actor,'anchor',form());assert.equal(result.version,1);assert.equal(result.email,'updated@example.invalid');assert.deepEqual(stores.leads.get('anchor'),lead);assert.deepEqual(writes,['activities','contact_profiles']);
 const current=await api.contactMasterFor(actor,'anchor');assert.equal(current.profile.name,'Corrected contact');assert.equal(current.group,'synthetic-group');assert.equal('updatedBy' in current.profile,false);
 await assert.rejects(api.saveContactMaster(actor,'anchor',form()),rejected(409));
 await api.saveContactMaster(actor,'anchor',form({version:'1',name:'Second correction'}));assert.equal(stores.contact_profiles.get('synthetic-group').version,2);
});
test('authorization refresh, disabled mode, stale group/anchor and duplicate reject before writing',async()=>{
 for(const role of ['counselor','editor','publisher'])await assert.rejects(api.saveContactMaster({...actor,role},'anchor',form()),rejected(403));
 await assert.rejects(api.saveContactMaster({...actor,managerScope:'team',teamId:'team'},'anchor',form()),rejected(403));
 stores.staff.set(actor.$id,{...actor,active:false});await assert.rejects(api.saveContactMaster(actor,'anchor',form()),rejected(403));stores.staff.set(actor.$id,{...actor,revocationPending:'pending'});await assert.rejects(api.contactMasterFor(actor,'anchor'),rejected(403));stores.staff.set(actor.$id,{...actor});
 await assert.rejects(api.saveContactMaster(actor,'anchor',form({group:'other-group'})),rejected(409));await assert.rejects(api.saveContactMaster(actor,'anchor',form({anchorVersion:'2'})),rejected(409));
 stores.leads.get('anchor').duplicateOf='retained';await assert.rejects(api.saveContactMaster(actor,'anchor',form()),rejected(409));delete stores.leads.get('anchor').duplicateOf;
 behavior.relink=true;await assert.rejects(api.contactMasterFor(actor,'anchor'),rejected(409));behavior.relink=false;
 process.env.CRM_CONTACT_MASTER_ENABLED='false';assert.equal(await api.contactMasterFor(actor,'anchor'),null);await assert.rejects(api.saveContactMaster(actor,'anchor',form()),rejected(409));assert.equal(writes.length,0);
});
test('strict input validation rejects invalid fields without writes; optional channel remains supported',async()=>{
 for(const extra of [{name:''},{name:'x'.repeat(201)},{email:'bad'},{phone:'invalid'},{email:'',phone:''},{reason:''},{name:'line\nbreak'},{version:'1e0'},{version:'9007199254740992'},{anchorVersion:'0'},{group:'../escape'}])await assert.rejects(api.saveContactMaster(actor,'anchor',form(extra)),rejected(400));
 assert.equal(writes.length,0);await api.saveContactMaster(actor,'anchor',form({phone:''}));assert.equal(stores.contact_profiles.get('synthetic-group').phone,'');
});
test('concurrent version0 creation has exactly one winner',async()=>{
 const results=await Promise.allSettled([api.saveContactMaster(actor,'anchor',form()),api.saveContactMaster(actor,'anchor',form({name:'Concurrent correction'}))]);assert.equal(results.filter(x=>x.status==='fulfilled').length,1);assert.equal(results.find(x=>x.status==='rejected').reason.status,409);assert.equal(stores.contact_profiles.size,1);
});
test('uncertain audit/write retain production locks; deterministic rejection releases locks',async()=>{
 process.env.NODE_ENV='production';behavior.audit=true;await assert.rejects(api.saveContactMaster(actor,'anchor',form()),rejected(503));assert.equal(stores.contact_profiles.size,0);assert.equal(stores.locks.size,3);
 stores.locks.clear();behavior={uncertain:true};await assert.rejects(api.saveContactMaster(actor,'anchor',form()),rejected(503));assert.equal(stores.contact_profiles.size,1);assert.equal(stores.locks.size,3);
 stores.locks.clear();behavior={reject:true};await assert.rejects(api.saveContactMaster(actor,'anchor',form({version:'1'})),rejected(400));assert.equal(stores.locks.size,0);
});

test('native contact endpoint authenticates, bounds fields and uses the same versioned service',async()=>{
 const send=(resource,options={})=>{const request=new Request('https://crm.example.invalid/admin/mobile/v1/'+resource+'?id=anchor',options);return (request.method==='GET'?mobile.loader:mobile.action)({request,params:{resource}});};
 assert.equal((await send('contact-master')).status,401);
 const login=await send('session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'synthetic@example.invalid',password:'synthetic'})});assert.equal(login.status,200);const {token}=await login.json(),headers={Authorization:`Bearer ${token}`,'Content-Type':'application/json'};
 const read=await send('contact-master',{headers});assert.equal(read.status,200);assert.equal((await read.json()).master.profile,null);
 const payload=Object.fromEntries(form());payload.version=0;payload.anchorVersion=3;const saved=await send('contact-master',{method:'POST',headers,body:JSON.stringify(payload)});assert.equal(saved.status,200);assert.equal((await saved.json()).profile.version,1);
 assert.equal((await send('contact-master',{method:'POST',headers,body:JSON.stringify({...payload,version:'1'})})).status,400);
 assert.equal((await send('contact-master',{method:'PUT',headers,body:'{}'})).status,405);
 stores.staff.set(actor.$id,{...actor,role:'counselor'});assert.equal((await send('contact-master',{headers})).status,403);
});

test('web correction requires same-origin session and returns conflict/uncertain reload state',async()=>{
 const base='https://crm.example.invalid/admin/leads/anchor/contact';const login=await auth.signIn(new Request(base,{method:'POST',headers:{Origin:'https://crm.example.invalid'}}),'synthetic@example.invalid','synthetic');const cookie=login.headers.get('Set-Cookie').split(';')[0];
 const send=(values={},origin='https://crm.example.invalid')=>web.action({request:new Request(base,{method:'POST',headers:{Cookie:cookie,Origin:origin},body:form(values)}),params:{id:'anchor'}});
 await assert.rejects(send({},'https://other.example.invalid'),rejected(403));const saved=await send();assert.equal(saved.success,true);const conflict=await send();assert.equal(conflict.init.status,409);assert.equal(conflict.data.reload,true);const invalid=await send({version:'1',reason:''});assert.equal(invalid.init.status,400);assert.equal(invalid.data.reload,false);behavior.uncertain=true;const uncertain=await send({version:'1'});assert.equal(uncertain.init.status,503);assert.equal(uncertain.data.reload,true);
});
test('web duplicate field choices prepare a scoped shared contact draft without a write',async()=>{
 process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED='true';process.env.CRM_DUPLICATE_CONTACT_GUARD_ENABLED='true';Object.assign(stores.leads.get('anchor'),{service:'Education',country:'Italy',stage:'New',priority:'Normal',source:'Synthetic'});stores.leads.set('retained',{$id:'retained',name:'Other synthetic',email:'other@example.invalid',phone:'+44111222333',owner:'counselor',version:4,contactGroup:'synthetic-group',service:'Education',country:'Italy',stage:'New',priority:'Normal',source:'Synthetic'});
 const base='https://crm.example.invalid/admin/leads/anchor/contact';const login=await auth.signIn(new Request(base,{method:'POST',headers:{Origin:'https://crm.example.invalid'}}),'synthetic@example.invalid','synthetic');const cookie=login.headers.get('Set-Cookie').split(';')[0];const load=query=>web.loader({request:new Request(base+query,{headers:{Cookie:cookie}}),params:{id:'anchor'}});
 try{const data=await load('?compare=retained&sourceVersion=3&targetVersion=4&name=source&email=retained&phone=source');assert.deepEqual(data.data.suggestion,{name:lead.name,email:'other@example.invalid',phone:lead.phone,target:'retained',targetVersion:4});assert.match(data.init.headers['Cache-Control'],/no-store/);assert.equal(writes.length,0);await assert.rejects(()=>load('?compare=retained&sourceVersion=3&targetVersion=9&name=source&email=retained&phone=source'),rejected(409));await assert.rejects(()=>load('?compare=retained&sourceVersion=3&targetVersion=4&name=invalid&email=retained&phone=source'),rejected(400));stores.staff.set(actor.$id,{...actor,role:'counselor'});await assert.rejects(()=>load('?compare=retained&sourceVersion=3&targetVersion=4&name=source&email=retained&phone=source'),rejected(403));assert.equal(writes.length,0);}finally{delete process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED;delete process.env.CRM_DUPLICATE_CONTACT_GUARD_ENABLED;}
});
test('duplicate-derived contact save locks and checks both current enquiry versions',async()=>{
 process.env.CRM_DUPLICATE_CONTACT_GUARD_ENABLED='true';Object.assign(stores.leads.get('anchor'),{service:'Education',country:'Italy',stage:'New'});stores.leads.set('retained',{$id:'retained',service:'Education',country:'Italy',stage:'New',contactGroup:'synthetic-group',owner:'counselor',version:4});const values={comparisonTarget:'retained',comparisonTargetVersion:'4'};
 try{await assert.rejects(()=>api.saveContactMaster(actor,'anchor',form({...values,comparisonTargetVersion:'3'})),rejected(409));assert.equal(writes.length,0);stores.leads.get('retained').contactGroup='other';await assert.rejects(()=>api.saveContactMaster(actor,'anchor',form(values)),rejected(409));stores.leads.get('retained').contactGroup='synthetic-group';await api.saveContactMaster(actor,'anchor',form(values));assert.equal(stores.contact_profiles.get('synthetic-group').version,1);assert.equal(stores.leads.get('retained').version,4);delete process.env.CRM_DUPLICATE_CONTACT_GUARD_ENABLED;await assert.rejects(()=>api.saveContactMaster(actor,'anchor',form({...values,version:'1'})),rejected(404));}finally{delete process.env.CRM_DUPLICATE_CONTACT_GUARD_ENABLED;}
});
test('native contact save rejects a stale duplicate-derived draft',async()=>{
 process.env.CRM_DUPLICATE_CONTACT_GUARD_ENABLED='true';Object.assign(stores.leads.get('anchor'),{service:'Education',country:'Italy',stage:'New'});stores.leads.set('retained',{$id:'retained',service:'Education',country:'Italy',stage:'New',contactGroup:'synthetic-group',owner:'counselor',version:4});const send=(resource,options={})=>{const request=new Request('https://crm.example.invalid/admin/mobile/v1/'+resource+'?id=anchor',options);return (request.method==='GET'?mobile.loader:mobile.action)({request,params:{resource}});};
 try{const login=await send('session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'synthetic@example.invalid',password:'synthetic'})}),{token}=await login.json(),headers={Authorization:`Bearer ${token}`,'Content-Type':'application/json'},payload={...Object.fromEntries(form()),version:0,anchorVersion:3,comparisonTarget:'retained',comparisonTargetVersion:4};stores.leads.get('retained').version=5;assert.equal((await send('contact-master',{method:'POST',headers,body:JSON.stringify(payload)})).status,409);assert.equal(stores.contact_profiles.size,0);stores.leads.get('retained').version=4;assert.equal((await send('contact-master',{method:'POST',headers,body:JSON.stringify(payload)})).status,200);}finally{delete process.env.CRM_DUPLICATE_CONTACT_GUARD_ENABLED;}
});
