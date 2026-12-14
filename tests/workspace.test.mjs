import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';
import {createCookie} from 'react-router';
const root=fileURLToPath(new URL('../',import.meta.url));
let server,auth,crm,intake,content,domain,transport;
const originalFetch=globalThis.fetch;
const originalEnv={...process.env};
const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
const staff={$id:'counselor-a',name:'Test Counselor',role:'counselor',active:true};
const lead={$id:'lead-one',owner:'counselor-a',stage:'New',priority:'Normal',nextFollowUp:'',version:1};
const request=(path='/admin/leads',options={})=>new Request(`http://localhost:5173${path}`,options);
const failStatus=(status)=>e=>e instanceof Response&&e.status===status;
before(async()=>{
 Object.assign(process.env,{APPWRITE_ENDPOINT:'http://127.0.0.1/v1',APPWRITE_PROJECT_ID:'test-project',APPWRITE_DATABASE_ID:'test-db',APPWRITE_API_KEY:'test-key',SESSION_SECRET:'test-only-signing-secret-at-least-thirty-two-characters',NODE_ENV:'test',APP_SURFACE:'website'});delete process.env.DASHBOARD_URL;
 server=await createServer({configFile:false,root,resolve:{alias:{'~':`${root}app`}},server:{middlewareMode:true,hmr:false,ws:false},logLevel:'error'});
 [auth,crm,intake,content,domain,transport]=await Promise.all(['auth.server','crm.server','../lib/intake.server','content.server','domain','../lib/appwrite.server'].map(n=>server.ssrLoadModule(`/app/admin/${n}.ts`)));
 globalThis.fetch=async()=>{throw new Error('Unexpected network request in test');};
});
after(async()=>{globalThis.fetch=originalFetch;await server?.close();for(const key of Object.keys(process.env))if(!(key in originalEnv))delete process.env[key];Object.assign(process.env,originalEnv);});
test('anonymous users are redirected before any record fetch',async()=>{
 let calls=0;globalThis.fetch=async()=>{calls++;throw new Error('Must not fetch');};
 await assert.rejects(()=>auth.requireStaff(request()),e=>e instanceof Response&&e.status===302&&e.headers.get('Location')==='/admin/login');assert.equal(calls,0);
});
test('dashboard origin prevents reads through the public hostname',async()=>{
 process.env.DASHBOARD_URL='https://crm.proconsulting.uk';let calls=0;globalThis.fetch=async()=>{calls++;throw new Error('Must not fetch');};
 await assert.rejects(()=>auth.requireStaff(new Request('https://proconsulting.uk/admin/leads')),e=>e instanceof Response&&e.status===302&&e.headers.get('Location')==='https://crm.proconsulting.uk/admin/leads');assert.equal(calls,0);delete process.env.DASHBOARD_URL;
});
test('cross-origin and missing-origin mutations are rejected',()=>{
 assert.throws(()=>auth.sameOrigin(request('/admin/leads',{method:'POST',headers:{Origin:'https://attacker.example'}})),failStatus(403));
 assert.throws(()=>auth.sameOrigin(request('/admin/leads',{method:'POST'})),failStatus(403));
 assert.doesNotThrow(()=>auth.sameOrigin(request('/admin/leads',{method:'POST',headers:{Origin:'http://localhost:5173'}})));
});
test('sign out is POST-only, clears the local cookie, and reports unconfirmed server revocation',async()=>{
 const logout=await server.ssrLoadModule('/app/admin/logout.tsx');
 const get=logout.loader();assert.equal(get.status,405);assert.equal(get.headers.get('Allow'),'POST');
 const cookie=createCookie('pc_staff',{httpOnly:true,secure:false,sameSite:'strict',path:'/',secrets:[process.env.SESSION_SECRET]});
 const header=await cookie.serialize('synthetic-session');let calls=0,fail=false;
 globalThis.fetch=async(_url,options)=>{calls++;assert.equal(options.method,'DELETE');if(fail)throw new Error('Synthetic network failure');return reply({});};
 const run=()=>logout.action({request:request('/admin/logout',{method:'POST',headers:{Origin:'http://localhost:5173',Cookie:header}})});
 const success=await run();assert.equal(success.headers.get('Location'),'/admin/login');assert.match(success.headers.get('Set-Cookie'),/Max-Age=0/);assert.equal(success.headers.get('Cache-Control'),'no-store');
 fail=true;const uncertain=await run();assert.equal(uncertain.headers.get('Location'),'/admin/login?signout=unconfirmed');assert.match(uncertain.headers.get('Set-Cookie'),/Max-Age=0/);assert.equal(calls,2);
 await assert.rejects(()=>logout.action({request:request('/admin/logout',{method:'POST',headers:{Origin:'https://attacker.invalid',Cookie:header}})}),failStatus(403));assert.equal(calls,2);
});
test('payment audit events are private to the owner in recent and paged activity',async()=>{
 const events=['Payment reference creation requested','Payment reference recorded','Payment status change requested','Payment status changed','Payment reconciliation requested','Payment reconciliation recorded','Payment reconciliation reviewed'].map((event,i)=>({$id:`audit${i}`,$createdAt:'2030-01-01T00:00:00Z',entityId:'lead-one',entityType:'lead',actor:'owner',event,details:'{}'}));
 const ordinary={$id:'note',$createdAt:'2030-01-01T00:00:00Z',entityId:'lead-one',entityType:'lead',actor:'counselor-a',event:'Note added',details:'{}'};
 let current=staff;globalThis.fetch=async input=>{const url=new URL(input);if(url.pathname.includes('/collections/staff/'))return reply(current);if(url.pathname.includes('/collections/leads/'))return reply(lead);if(url.pathname.includes('/collections/activities/'))return reply({documents:[...events,ordinary],total:8});throw Error('Unexpected synthetic request');};
 for(const role of ['counselor','admin','manager']){current={...staff,role};const rows=await crm.activityFor(current,lead);assert.deepEqual(rows.map(x=>x.event),['Note added']);process.env.CRM_ACTIVITY_HISTORY_ENABLED='true';const page=await crm.activityHistoryPage(current,'lead-one','');assert.deepEqual(page.activities.map(x=>x.event),['Note added']);}
 current={...staff,role:'owner'};assert.equal((await crm.activityFor(current,lead)).length,8);assert.equal((await crm.activityHistoryPage(current,'lead-one','')).activities.length,8);current={...staff,role:'counselor'};const privatePage=Array.from({length:26},(_,i)=>({...events[0],$id:`private${i}`}));globalThis.fetch=async input=>{const u=new URL(input);if(u.pathname.includes('/collections/staff/'))return reply(current);if(u.pathname.includes('/collections/leads/'))return reply(lead);if(u.pathname.includes('/collections/activities/'))return reply({documents:privatePage,total:26});throw Error('Unexpected synthetic request');};const hidden=await crm.activityHistoryPage(current,'lead-one','');assert.deepEqual(hidden.activities,[]);assert.equal(hidden.next,'private24');delete process.env.CRM_ACTIVITY_HISTORY_ENABLED;
});
test('counselors cannot open a different counselor’s lead',async()=>{
 globalThis.fetch=async()=>reply({...lead,owner:'counselor-b'});
 await assert.rejects(()=>crm.leadFor(staff,'lead-one'),failStatus(403));
 assert.equal(domain.canUseCRM({...staff,role:'editor'}),false);
});
test('lead list scopes counselor queries at the backend',async()=>{
 let url;globalThis.fetch=async(input)=>{url=new URL(input);return reply({documents:[],total:0});};
 await crm.leadsFor(staff);const queries=url.searchParams.getAll('queries[]').map(JSON.parse);
 assert.ok(queries.some(q=>q.method==='equal'&&q.attribute==='owner'&&q.values[0]==='counselor-a'));
});
test('stale lead changes fail before a mutation',async()=>{
 let writes=0;globalThis.fetch=async(_url,options)=>{if(options.method!=='GET')writes++;return reply({...lead,version:2});};
 const form=new FormData();form.set('version','1');await assert.rejects(()=>crm.updateLead(staff,'lead-one',form),failStatus(409));assert.equal(writes,0);
});
test('parallel lead edits serialize and the second stale write is rejected',async()=>{
 let current={...lead};const writes=[];
 globalThis.fetch=async(url,options)=>{
  if(url.includes('/collections/leads/')&&options.method==='GET')return reply(current);
  if(url.includes('/collections/activities/')&&options.method==='POST')return reply({$id:'audit-one'});
  if(url.includes('/collections/activities/')&&options.method==='PATCH')return reply({$id:'audit-one'});
  if(url.includes('/collections/staff/'))return reply(staff);
  if(url.includes('/collections/leads/')&&options.method==='PATCH'){current={...current,...JSON.parse(options.body).data};writes.push(current);return reply(current);}
  throw new Error('Unexpected request');
 };
 const form=()=>{const f=new FormData();for(const [k,v]of Object.entries({version:'1',stage:'Contacted',priority:'Normal',owner:staff.$id,nextFollowUp:''}))f.set(k,v);return f;};
 const result=await Promise.allSettled([crm.updateLead(staff,'lead-one',form()),crm.updateLead(staff,'lead-one',form())]);
 assert.equal(result.filter(r=>r.status==='fulfilled').length,1);assert.equal(writes.length,1);assert.equal(current.version,2);assert.ok(result.some(r=>r.status==='rejected'&&r.reason.status===409));
});
test('intake validates contact fields before saving',async()=>{
 let calls=0;globalThis.fetch=async()=>{calls++;throw new Error('Must not fetch');};
 const req=request('/api/leads',{method:'POST',headers:{Origin:'http://localhost:5173'}});
 await assert.rejects(()=>intake.captureLead(req,{name:'Test',email:'bad',phone:'123'}),failStatus(400));assert.equal(calls,0);
});
test('public intake rejects oversized streamed JSON before a write',async()=>{
 const {action}=await server.ssrLoadModule('/app/routes/api.leads.ts');
 let cancelled=false;
 const bytes=new TextEncoder().encode('é'.repeat(9000));
 const body=new ReadableStream({
  pull(controller){controller.enqueue(bytes);},
  cancel(){cancelled=true;},
 });
 const request=new Request('https://example.invalid/api/leads',{method:'POST',body,duplex:'half'});
 const result=await action({request});
 assert.equal(result.init.status,413);
 assert.equal(cancelled,true);
});

test('intake reports Appwrite failures instead of false success',async()=>{
 globalThis.fetch=async()=>reply({},503);
 const req=request('/api/leads',{method:'POST',headers:{Origin:'http://localhost:5173'}});
 await assert.rejects(()=>intake.captureLead(req,{name:'Synthetic Contact',email:'synthetic@example.invalid',phone:'+441234567890',submissionId:'11111111-1111-4111-8111-111111111111',source:'main-contact'}),e=>e instanceof Error&&e.status===503);
});
test('retried intake uses one stable document ID',async()=>{
 let postId,original;globalThis.fetch=async(_url,options)=>{if(options.method==='POST'){const body=JSON.parse(options.body);postId=body.documentId;original=body.data;return reply({},409);}return reply({$id:postId,...original,stage:'Contacted',owner:'synthetic-staff',version:2});};
 const req=request('/api/leads',{method:'POST',headers:{Origin:'http://localhost:5173'}});
 const result=await intake.captureLead(req,{name:'Synthetic Contact',email:'synthetic@example.invalid',phone:'+441234567890',submissionId:'22222222-2222-4222-8222-222222222222',source:'main-contact'});assert.equal(result.$id,'22222222-2222-4222-8222-222222222222');
});
test('intake language is optional, bounded and preserved across retries',async()=>{
 let original;globalThis.fetch=async(_url,options)=>{if(options.method==='POST'){const body=JSON.parse(options.body);original??=body.data;return reply({},409);}return reply({$id:'44444444-4444-4444-8444-444444444444',...original});};
 const req=request('/api/leads',{method:'POST',headers:{Origin:'http://localhost:5173','X-Real-IP':'synthetic-language-test'}}),input={name:'Synthetic Contact',email:'synthetic@example.invalid',phone:'+441234567890',submissionId:'44444444-4444-4444-8444-444444444444',source:'main-contact',preferredLanguage:' Urdu '};
 const previousEnv=process.env.NODE_ENV;process.env.NODE_ENV='production';try{await intake.captureLead(req,input);assert.equal(JSON.parse(original.details).preferredLanguage,'Urdu');await intake.captureLead(req,input);await assert.rejects(()=>intake.captureLead(req,{...input,preferredLanguage:'English'}),failStatus(409));await assert.rejects(()=>intake.captureLead(req,{...input,preferredLanguage:'x'.repeat(101)}),failStatus(400));await assert.rejects(()=>intake.captureLead(req,{...input,preferredLanguage:'English\nOther'}),failStatus(400));}finally{process.env.NODE_ENV=previousEnv;}
});
test('article sanitizer removes executable content and unsafe links',()=>{
 const html=content.safeArticle('<h2 id="safe">Hello</h2><script>alert(1)</script><img src="https://example.invalid/photo.jpg" onerror="alert(2)"><a href="javascript:alert(3)">link</a><iframe src="https://example.invalid"></iframe>');
 assert.ok(html.includes('<h2 id="safe">Hello</h2>'));assert.ok(html.includes('https://example.invalid/photo.jpg'));assert.ok(!html.includes('<script'));assert.ok(!html.includes('onerror'));assert.ok(!html.includes('javascript:'));assert.ok(!html.includes('<iframe'));
});
test('content roles cannot publish without a publishing capability',async()=>{
 const form=new FormData();for(const[k,v]of Object.entries({title:'Test',slug:'test',section:'education',status:'published',body:'<p>Article</p>'}))form.set(k,v);
 await assert.rejects(()=>content.savePost({...staff,role:'editor'},'new',form),failStatus(403));
});
test('staff sessions use host-only HttpOnly cookies and inactive profiles are rejected',async()=>{
 let active=true;
 globalThis.fetch=async(url)=>{
  if(url.endsWith('/account/sessions/email'))return reply({secret:'synthetic-session-secret',expire:'2030-01-01T00:00:00.000Z'});
  if(url.endsWith('/account'))return reply({$id:staff.$id});
  if(url.includes('/collections/staff/'))return reply({...staff,active});
  throw new Error('Unexpected request');
 };
 const req=request('/admin/login',{method:'POST',headers:{Origin:'http://localhost:5173'}});
 const result=await auth.signIn(req,'synthetic@example.invalid','synthetic-only-password');
 const cookie=result.headers.get('Set-Cookie');assert.ok(cookie.includes('HttpOnly'));assert.ok(cookie.includes('SameSite=Strict'));assert.ok(!cookie.includes('Domain='));
 const authenticated=request('/admin/leads',{headers:{Cookie:cookie.split(';')[0]}});
 assert.equal((await auth.requireStaff(authenticated)).$id,staff.$id);
 active=false;await assert.rejects(()=>auth.requireStaff(authenticated),failStatus(403));
});
test('reassigned lead tasks are hidden from the former counselor even if task metadata is stale',async()=>{
 globalThis.fetch=async(url)=>{
  if(url.includes('/collections/tasks/'))return reply({documents:[{$id:'task-one',leadId:'lead-one',owner:staff.$id,status:'Open'}],total:1});
  if(url.includes('/collections/leads/'))return reply({...lead,owner:'counselor-b'});
  throw new Error('Unexpected request');
 };
 assert.deepEqual(await crm.tasksFor(staff),[]);
});
test('public Appwrite content queries exclude drafts and future content and whitelist returned fields',async()=>{
 const previous=process.env.BLOG_PROVIDER,oldFeatured=process.env.BLOG_FEATURED_DISPLAY_ENABLED;process.env.BLOG_PROVIDER='appwrite';delete process.env.BLOG_FEATURED_DISPLAY_ENABLED;
 try{const publicContent=await server.ssrLoadModule('/app/lib/public-content.server.ts');let captured;
 globalThis.fetch=async(url)=>{captured=new URL(url);return reply({documents:[{$id:'article-one',title:'Synthetic article',slug:'synthetic-article',section:'education',status:'published',body:'<p>Safe</p><script>bad()</script>',excerpt:'Summary',image:'',publishedAt:'2026-01-01T00:00:00.000Z',author:'Author',metaTitle:'Title',metaDescription:'Description',metadata:JSON.stringify({feature_image_alt:'Alt',featured:true,private_notes:'must not escape'}),legacyId:'legacy',version:1}],total:1});};
 const result=await publicContent.readPublicContent('education','synthetic-article',1,12),queries=captured.searchParams.getAll('queries[]').map(JSON.parse);
 assert.ok(queries.some(q=>q.attribute==='status'&&q.values[0]==='published'));assert.ok(queries.some(q=>q.attribute==='publishedAt'&&q.method==='lessThanEqual'));assert.ok(queries.some(q=>q.attribute==='section'&&q.values[0]==='education'));
 assert.equal(result.docs[0].featureImageAlt,'Alt');assert.equal(result.docs[0].html,'<p>Safe</p>');assert.equal('metadata' in result.docs[0],false);assert.equal('private_notes' in result.docs[0],false);assert.equal(result.docs[0].featured,undefined);process.env.BLOG_FEATURED_DISPLAY_ENABLED='true';assert.equal((await publicContent.readPublicContent('education','synthetic-article',1,12)).docs[0].featured,true);
 }finally{if(previous===undefined)delete process.env.BLOG_PROVIDER;else process.env.BLOG_PROVIDER=previous;if(oldFeatured===undefined)delete process.env.BLOG_FEATURED_DISPLAY_ENABLED;else process.env.BLOG_FEATURED_DISPLAY_ENABLED=oldFeatured;}
});
test('private file uploads reject spoofed MIME content',async()=>{
 const storage=await server.ssrLoadModule('/app/admin/storage.server.ts');
 assert.equal(storage.fileSignature(new TextEncoder().encode('<script>bad</script>'),'application/pdf'),false);
 assert.equal(storage.fileSignature(new TextEncoder().encode('%PDF-1.7 synthetic'),'application/pdf'),true);
 assert.equal(storage.fileSignature(new Uint8Array([0xff,0xd8,0xff,0x00]),'image/png'),false);
});
test('CSV exports neutralize spreadsheet formulas and quote embedded text',async()=>{
 const reports=await server.ssrLoadModule('/app/admin/reports.server.ts');
 assert.equal(reports.csvCell('=HYPERLINK("https://example.invalid")'),'"\'=HYPERLINK(""https://example.invalid"")"');
 assert.equal(reports.csvCell('normal,"value"'),'"normal,""value"""');
});

test('upstream assessment attribution survives unified CRM intake',async()=>{
 let saved;globalThis.fetch=async(_url,options)=>{saved=JSON.parse(options.body).data;return reply({...saved,$id:'33333333-3333-4333-8333-333333333333'});};
 const req=request('/education/contact',{method:'POST',headers:{Origin:'http://localhost:5173'}});
 await intake.captureLead(req,{fullName:'Synthetic Contact',email:'synthetic@example.invalid',phone:'+441234567890',submissionId:'33333333-3333-4333-8333-333333333333',source:'/education/contact',service:'Education',enquiringAs:'Parent',destination:'denmark',originPath:'/education/destinations/study-in-denmark',serviceContext:'Denmark study assessment'});
 const details=JSON.parse(saved.details);assert.equal(details.enquiringAs,'Parent');assert.equal(details.destination,'denmark');assert.equal(details.originPath,'/education/destinations/study-in-denmark');assert.equal(details.serviceContext,'Denmark study assessment');
});


test('intake queues only when enabled and falls back on a definitive schema rejection',async()=>{
 const original=process.env.ENABLE_INTAKE_ROUTING;
 const marker=[];
 try{
  process.env.ENABLE_INTAKE_ROUTING='true';
  globalThis.fetch=async(_url,options)=>{
   const {data,documentId}=JSON.parse(options.body);
   marker.push(data.intakeRouting);
   return data.intakeRouting?reply({},400):reply({...data,$id:documentId},201);
  };
  const req=request('/api/leads',{headers:{Origin:'http://localhost:5173'}});
  const input={name:'Synthetic Contact',email:'insert-test@example.invalid',phone:'+441234567890',submissionId:'33333333-3333-4333-8333-333333333334'};
  await intake.captureLead(req,input);
  process.env.ENABLE_INTAKE_ROUTING='false';
  await intake.captureLead(req,input);
  process.env.ENABLE_INTAKE_ROUTING='true';
  globalThis.fetch=async(_url,options)=>{
   marker.push(JSON.parse(options.body).data.intakeRouting);
   return reply({},503);
  };
  await assert.rejects(()=>intake.captureLead(req,input),error=>error.status===503);
  assert.deepEqual(marker,['pending',undefined,undefined,'pending']);
 }finally{
  if(original===undefined)delete process.env.ENABLE_INTAKE_ROUTING;
  else process.env.ENABLE_INTAKE_ROUTING=original;
 }
});

test('intake collision rejects changed submitted content while preserving exact retries after staff updates',async()=>{
 let stored,creates=0;const previous=process.env.ENABLE_INTAKE_ROUTING;process.env.ENABLE_INTAKE_ROUTING='false';
 globalThis.fetch=async(_url,options)=>{if(options.method==='POST'){creates++;const body=JSON.parse(options.body);if(stored)return reply({},409);stored={$id:body.documentId,...body.data};return reply(stored,201);}return reply(stored);};
 const req=request('/api/leads',{method:'POST',headers:{Origin:'http://localhost:5173'}}),input={name:'Synthetic Contact',email:'synthetic@example.invalid',phone:'+441234567890',submissionId:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',source:'main-contact',service:'Education',targetCountry:'Italy',message:'Synthetic enquiry'};
 try {await intake.captureLead(req,input);Object.assign(stored,{owner:'synthetic-staff',stage:'Contacted',priority:'Urgent',version:3,intakeRouting:''});assert.equal((await intake.captureLead(req,input)).$id,input.submissionId);for(const change of [{name:'Other synthetic'},{email:'other@example.invalid'},{phone:'+441234567891'},{service:'Immigration'},{source:'different-source'},{targetCountry:'Germany'},{message:'Changed synthetic enquiry'}])await assert.rejects(()=>intake.captureLead(req,{...input,...change}),failStatus(409));assert.equal(stored.service,'Education');assert.equal(stored.country,'Italy');assert.equal(JSON.parse(stored.details).message,'Synthetic enquiry');assert.equal(creates,9);}
 finally{if(previous===undefined)delete process.env.ENABLE_INTAKE_ROUTING;else process.env.ENABLE_INTAKE_ROUTING=previous;}
});

test('lost intake acknowledgement can be retried without creating another record',async()=>{
 let stored,lose=true,created=0;const previous=process.env.ENABLE_INTAKE_ROUTING;process.env.ENABLE_INTAKE_ROUTING='false';
 globalThis.fetch=async(_url,options)=>{if(options.method==='POST'){const body=JSON.parse(options.body);if(stored)return reply({},409);stored={$id:body.documentId,...body.data};created++;if(lose){lose=false;throw new Error('Synthetic lost acknowledgement');}return reply(stored,201);}return reply(stored);};
 const req=request('/api/leads',{method:'POST',headers:{Origin:'http://localhost:5173'}}),input={name:'Synthetic Contact',email:'synthetic@example.invalid',phone:'+441234567890',submissionId:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',source:'main-contact',service:'Education',targetCountry:'Italy'};
 try {await assert.rejects(()=>intake.captureLead(req,input));assert.equal((await intake.captureLead(req,input)).$id,input.submissionId);assert.equal(created,1);}
 finally{if(previous===undefined)delete process.env.ENABLE_INTAKE_ROUTING;else process.env.ENABLE_INTAKE_ROUTING=previous;}
});

test('both public intake callers report changed-content collisions instead of a false success',async()=>{
 const api=await server.ssrLoadModule('/app/routes/api.leads.ts'),education=await server.ssrLoadModule('/app/education/routes/contact.tsx');let stored;const previous=process.env.ENABLE_INTAKE_ROUTING,previousNodeEnv=process.env.NODE_ENV;process.env.ENABLE_INTAKE_ROUTING='false';process.env.NODE_ENV='production';
 globalThis.fetch=async(_url,options)=>{if(options.method==='POST'){const body=JSON.parse(options.body);if(stored)return reply({},409);stored={$id:body.documentId,...body.data};return reply(stored,201);}return reply(stored);};
 const jsonInput={name:'Synthetic Contact',email:'synthetic@example.invalid',phone:'+441234567890',submissionId:'cccccccc-cccc-4ccc-8ccc-cccccccccccc',source:'main-contact',service:'Education',targetCountry:'Italy'};
 const jsonRequest=body=>request('/api/leads',{method:'POST',headers:{Origin:'http://localhost:5173','Content-Type':'application/json','X-Real-IP':'synthetic-caller-test'},body:JSON.stringify(body)});
 try {assert.equal((await api.action({request:jsonRequest(jsonInput)})).data.success,true);const conflict=await api.action({request:jsonRequest({...jsonInput,targetCountry:'Germany'})});assert.equal(conflict.init.status,409);assert.equal(conflict.data.success,false);
  stored=undefined;const formRequest=country=>{const body=new FormData();for(const [key,value] of Object.entries({fullName:'Synthetic Contact',email:'synthetic@example.invalid',phone:'+441234567890',submissionId:'dddddddd-dddd-4ddd-8ddd-dddddddddddd',targetCountry:country}))body.set(key,value);return request('/education/contact',{method:'POST',headers:{Origin:'http://localhost:5173','X-Real-IP':'synthetic-caller-test'},body});};
  assert.equal((await education.action({request:formRequest('Italy')})).success,true);const assessmentConflict=await education.action({request:formRequest('Germany')});assert.equal(assessmentConflict.success,false);assert.match(assessmentConflict.error,/different details/);
 }finally{process.env.NODE_ENV=previousNodeEnv;if(previous===undefined)delete process.env.ENABLE_INTAKE_ROUTING;else process.env.ENABLE_INTAKE_ROUTING=previous;}
});

test('simultaneous different enquiries with the same reference cannot both succeed',async()=>{
 let stored,created=0;const previous=process.env.ENABLE_INTAKE_ROUTING,previousNodeEnv=process.env.NODE_ENV;process.env.ENABLE_INTAKE_ROUTING='false';process.env.NODE_ENV='production';
 globalThis.fetch=async(_url,options)=>{if(options.method==='POST'){const body=JSON.parse(options.body);if(stored)return reply({},409);stored={$id:body.documentId,...body.data};created++;return reply(stored,201);}return reply(stored);};
 const req=request('/api/leads',{method:'POST',headers:{Origin:'http://localhost:5173','X-Real-IP':'synthetic-parallel-test'}}),input={name:'Synthetic Contact',email:'synthetic@example.invalid',phone:'+441234567890',submissionId:'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',source:'main-contact',service:'Education',targetCountry:'Italy'};
 try {const results=await Promise.allSettled([intake.captureLead(req,input),intake.captureLead(req,{...input,targetCountry:'Germany'})]);assert.equal(results.filter(item=>item.status==='fulfilled').length,1);assert.equal(results.find(item=>item.status==='rejected').reason.status,409);assert.equal(created,1);assert.equal(stored.country,'Italy');}
 finally{process.env.NODE_ENV=previousNodeEnv;if(previous===undefined)delete process.env.ENABLE_INTAKE_ROUTING;else process.env.ENABLE_INTAKE_ROUTING=previous;}
});

test('first-contact intake marker is default-off and never silently dropped on schema rejection',async()=>{
 const previous=process.env.ENABLE_FIRST_CONTACT_TASKS,routing=process.env.ENABLE_INTAKE_ROUTING;let saved;const req=request('/api/leads',{method:'POST',headers:{Origin:'http://localhost:5173','X-Real-IP':'synthetic-marker-test'}}),input={name:'Synthetic Contact',email:'synthetic@example.invalid',phone:'+441234567890',submissionId:'ffffffff-ffff-4fff-8fff-ffffffffffff'};
 try{process.env.NODE_ENV='production';delete process.env.ENABLE_FIRST_CONTACT_TASKS;process.env.ENABLE_INTAKE_ROUTING='false';globalThis.fetch=async(_url,options)=>{saved=JSON.parse(options.body).data;return reply({...saved,$id:input.submissionId},201);};await intake.captureLead(req,input);assert.equal(saved.firstContactState,undefined);process.env.ENABLE_FIRST_CONTACT_TASKS='true';await intake.captureLead(req,input);assert.equal(saved.firstContactState,'pending');globalThis.fetch=async()=>reply({},400);await assert.rejects(()=>intake.captureLead(req,input),e=>e.status===400);}
 finally{process.env.NODE_ENV='test';if(previous===undefined)delete process.env.ENABLE_FIRST_CONTACT_TASKS;else process.env.ENABLE_FIRST_CONTACT_TASKS=previous;if(routing===undefined)delete process.env.ENABLE_INTAKE_ROUTING;else process.env.ENABLE_INTAKE_ROUTING=routing;}
});

test('campaign attribution requires opt-in, validates labels and remains stable across retries',async()=>{
 const {intakeAttribution}=await server.ssrLoadModule('/app/lib/intake-attribution.ts');
 const {enquiryFields}=await server.ssrLoadModule('/app/admin/enquiry-profile.ts');
 const choice=new FormData(),query='?utm_source=search&utm_medium=paid&utm_campaign=Autumn-2030&utm_content=ignored';
 assert.deepEqual(intakeAttribution(choice,query),{});
 choice.set('shareCampaign','yes');const campaign=intakeAttribution(choice,query);
 assert.deepEqual(campaign,{shareCampaign:'yes',campaignSource:'search',campaignMedium:'paid',campaignName:'Autumn-2030'});
 assert.deepEqual(intakeAttribution(choice,'?utm_source=person%40example.invalid&utm_campaign='+('x'.repeat(101))),{});
 let stored;globalThis.fetch=async(_url,options)=>{if(options.method==='POST'){stored??=JSON.parse(options.body).data;return reply({},409);}return reply({$id:'55555555-5555-4555-8555-555555555555',...stored});};
 process.env.NODE_ENV='production';
 const req=request('/api/leads',{method:'POST',headers:{Origin:'http://localhost:5173','X-Real-IP':'synthetic-campaign-test'}}),input={name:'Synthetic Contact',email:'synthetic@example.invalid',phone:'+441234567890',submissionId:'55555555-5555-4555-8555-555555555555',source:'main-contact',...campaign};
 await intake.captureLead(req,input);await intake.captureLead(req,input);assert.equal(JSON.parse(stored.details).campaignName,'Autumn-2030');assert.ok(enquiryFields(stored.details).some(field=>field.key==='campaignName'));await assert.rejects(()=>intake.captureLead(req,{...input,campaignName:'Different'}),failStatus(409));await assert.rejects(()=>intake.captureLead(req,{...input,campaignName:'bad\nlabel'}),failStatus(400));
 stored=undefined;await intake.captureLead(req,{...input,shareCampaign:'no'});assert.equal(JSON.parse(stored.details).campaignName,undefined);
 process.env.NODE_ENV='test';
});
