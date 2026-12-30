import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const originalFetch=globalThis.fetch,originalEnv={...process.env};let vite,content,bulk,posts,revisions,activities,locks,media,failWrite=false,failAudit=false,failCreate=false,writes;
const user=role=>({$id:role+'-test',name:'Synthetic '+role,role,active:true});
const basePost=()=>({$id:'article-one',$createdAt:'2026-01-01T00:00:00.000Z',title:'Original title',slug:'original-title',section:'education',status:'draft',body:'<p>Original body</p>',excerpt:'Original excerpt',image:'',publishedAt:'',metaTitle:'Original SEO',metaDescription:'Description',author:'Original author',legacyId:'legacy-one',metadata:'{"tags":["education"]}',version:1});
const reply=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json'}});
function form(changes={}){const result=new FormData();for(const[k,v]of Object.entries({...basePost(),...changes}))if(!k.startsWith('$'))result.set(k,String(v));return result;}
function reset(post=basePost()){posts=new Map([[post.$id,structuredClone(post)]]);revisions=new Map();activities=new Map();locks=new Map();media=new Map();failWrite=false;failAudit=false;failCreate=false;writes=0;}
const reject=status=>e=>e instanceof Response&&e.status===status;
before(async()=>{
 Object.assign(process.env,{NODE_ENV:'test',APPWRITE_ENDPOINT:'http://127.0.0.1/v1',APPWRITE_PROJECT_ID:'synthetic',APPWRITE_API_KEY:'synthetic',APPWRITE_DATABASE_ID:'synthetic'});
 vite=await createServer({configFile:false,root,resolve:{alias:{'~':`${root}app`}},server:{middlewareMode:true,hmr:false,ws:false},logLevel:'error'});content=await vite.ssrLoadModule('/app/admin/content.server.ts');bulk=await vite.ssrLoadModule('/app/admin/article-bulk-archive.server.ts');
 globalThis.fetch=async(input,options={})=>{const url=new URL(input),match=url.pathname.match(/\/collections\/(posts|revisions|activities|locks|media)\/documents(?:\/([^/]+))?$/);if(!match)throw new Error('Unexpected test request');const[,collection,id]=match,method=options.method||'GET',payload=options.body?JSON.parse(options.body):null;const store=collection==='posts'?posts:collection==='revisions'?revisions:collection==='locks'?locks:collection==='media'?media:activities;
  if(method==='GET'){if(id)return store.has(id)?reply(store.get(id)):reply({},404);let docs=[...store.values()];for(const q of url.searchParams.getAll('queries[]').map(JSON.parse))if(q.method==='equal')docs=docs.filter(d=>q.values.includes(d[q.attribute]));return reply({documents:docs,total:docs.length});}
  if(method==='POST'){if(collection==='activities'&&failAudit)return reply({},503);const key=payload.documentId;if(store.has(key))return reply({},409);const record={...payload.data,$id:key,$createdAt:'2026-01-01T00:00:00.000Z'};store.set(key,record);if(collection==='posts'&&failCreate){failCreate=false;return reply({},503);}return reply(record);}
  if(method==='PATCH'){if(collection==='posts'&&failWrite===true){failWrite=false;return reply({},503);}writes++;const record={...store.get(id),...payload.data};store.set(id,record);if(collection==='posts'&&failWrite==='after'){failWrite=false;return reply({},503);}return reply(record);}
  if(method==='DELETE'&&collection==='locks'){store.delete(id);return new Response(null,{status:204});}
  throw new Error('Unexpected method');
 };
});
after(async()=>{globalThis.fetch=originalFetch;await vite.close();for(const key of Object.keys(process.env))if(!(key in originalEnv))delete process.env[key];Object.assign(process.env,originalEnv);});
test('editor can draft/review sanitized content but cannot publish or schedule',async()=>{reset();const saved=await content.savePost(user('editor'),'article-one',form({status:'review',body:'<p>Review</p><script>unsafe()</script>'}));assert.equal(saved.body,'<p>Review</p>');assert.equal(saved.status,'review');for(const status of ['published','scheduled']){reset();await assert.rejects(()=>content.savePost(user('editor'),'article-one',form({status,publishedAt:'2099-01-01T00:00:00.000Z'})),reject(403));}});
test('editor cannot unschedule or edit a live/scheduled article through a draft transition',async()=>{for(const status of ['published','scheduled']){reset({...basePost(),status,publishedAt:'2099-01-01T00:00:00.000Z'});await assert.rejects(()=>content.savePost(user('editor'),'article-one',form({status:'draft'})),reject(403));assert.equal(writes,0);}});
test('publisher rejects empty content, invalid dates and past schedules',async()=>{for(const body of ['','<p> &nbsp; </p>','<script>unsafe()</script>'])for(const status of ['published','scheduled']){reset();await assert.rejects(()=>content.savePost(user('publisher'),'article-one',form({body,status,publishedAt:'2099-01-01T00:00:00.000Z'})),reject(400));}for(const publishedAt of ['','not-a-date','2020-01-01T00:00:00.000Z','2099-01-01T09:00']){reset();await assert.rejects(()=>content.savePost(user('publisher'),'article-one',form({status:'scheduled',publishedAt})),reject(400));}});
test('scheduling normalizes timezone; publishing now replaces a future schedule with the current time',async()=>{reset();let post=await content.savePost(user('publisher'),'article-one',form({status:'scheduled',publishedAt:'2099-01-01T09:00:00+05:00'}));assert.equal(post.publishedAt,'2099-01-01T04:00:00.000Z');const before=Date.now();post=await content.savePost(user('publisher'),'article-one',form({...post,status:'published'}));assert.equal(post.status,'published');assert.ok(Date.parse(post.publishedAt)>=before);assert.ok(Date.parse(post.publishedAt)<=Date.now());});
test('updates retain original publication dates and reject stale edits and URL collisions',async()=>{reset({...basePost(),status:'published',publishedAt:'2026-01-01T00:00:00.000Z'});const post=await content.savePost(user('publisher'),'article-one',form({status:'published'}));assert.equal(post.publishedAt,'2026-01-01T00:00:00.000Z');await assert.rejects(()=>content.savePost(user('publisher'),'article-one',form()),reject(409));reset();await assert.rejects(()=>content.savePost(user('publisher'),'article-one',form({slug:'changed'})),reject(400));posts.set('other',{...basePost(),$id:'other'});await assert.rejects(()=>content.savePost(user('publisher'),'new',form()),reject(409));});
test('revision snapshot is retry-safe after a failed write',async()=>{reset();failWrite=true;await assert.rejects(()=>content.savePost(user('publisher'),'article-one',form({title:'Changed'})));assert.equal(revisions.size,1);assert.equal(posts.get('article-one').version,1);assert.equal(JSON.parse([...activities.values()][0].details).state,'pending');await content.savePost(user('publisher'),'article-one',form({title:'Changed'}));assert.equal(revisions.size,1);assert.equal(posts.get('article-one').version,2);assert.equal(JSON.parse([...revisions.values()][0].payload).title,'Original title');});
test('restoration preserves current URL/state and creates a fresh revision',async()=>{reset();let post=await content.savePost(user('publisher'),'article-one',form({title:'Changed',body:'<p>Changed body</p>',status:'review'}));const revision=[...revisions.values()][0];post=await content.restorePost(user('publisher'),'article-one',revision.$id,String(post.version));assert.equal(post.title,'Original title');assert.equal(post.body,'<p>Original body</p>');assert.equal(post.status,'review');assert.equal(post.slug,'original-title');assert.equal(post.version,3);assert.equal(revisions.size,2);assert.equal(post.legacyId,'legacy-one');assert.equal(post.metadata,'{"tags":["education"]}');});
test('restoration rejects a foreign revision, stale state, and editor access to scheduled content',async()=>{reset();revisions.set('foreign',{$id:'foreign',postId:'another',payload:JSON.stringify(basePost())});await assert.rejects(()=>content.restorePost(user('publisher'),'article-one','foreign','1'),reject(403));await content.savePost(user('publisher'),'article-one',form({title:'Changed'}));const revision=[...revisions.values()].find(r=>r.postId==='article-one');await assert.rejects(()=>content.restorePost(user('publisher'),'article-one',revision.$id,'1'),reject(409));posts.set('article-one',{...posts.get('article-one'),status:'scheduled',publishedAt:'2099-01-01T00:00:00.000Z'});await assert.rejects(()=>content.restorePost(user('editor'),'article-one',revision.$id,'2'),reject(403));});

test('audit intent failure prevents an unaudited content mutation',async()=>{reset();failAudit=true;await assert.rejects(()=>content.savePost(user('publisher'),'article-one',form({title:'Changed'})));assert.equal(posts.get('article-one').version,1);assert.equal(posts.get('article-one').title,'Original title');});

test('studio blocks and cover description survive save and restore with imported metadata intact',async()=>{
 reset();
 const body='<h3>Section</h3><blockquote>Quote</blockquote><figure><img src="https://example.invalid/photo" alt="Campus" /><figcaption>Campus walk</figcaption></figure><table><thead><tr><th>Course</th></tr></thead><tbody><tr><td>Example</td></tr></tbody></table><p><a href="https://example.invalid/course">Course page</a></p>';
 const post=await content.savePost(user('editor'),'article-one',form({body,imageAlt:'Campus entrance'}));
 assert.equal(content.featureImageAlt(post),'Campus entrance');
 assert.deepEqual(JSON.parse(post.metadata),{tags:['education'],feature_image_alt:'Campus entrance'});
 for(const marker of ['<blockquote>','<figure>','<figcaption>','<table>','alt="Campus"','href="https://example.invalid/course"'])assert.ok(post.body.includes(marker));
 const restored=await content.restorePost(user('editor'),'article-one',[...revisions.keys()][0],'2');
 assert.equal(content.featureImageAlt(restored),'');
 assert.deepEqual(JSON.parse(restored.metadata).tags,['education']);
 reset({...basePost(),metadata:'malformed'});
 await assert.rejects(()=>content.savePost(user('editor'),'article-one',form({imageAlt:'New description'})),reject(409));
 assert.equal(posts.get('article-one').metadata,'malformed');
});

const metadataInput=(changes={})=>({version:1,title:'Updated title',excerpt:'Updated excerpt',metaTitle:'Updated SEO',metaDescription:'Updated description',author:'Updated author',...changes});
test('mobile metadata editing preserves rich body and publication settings with revisions',async()=>{
 const original={...basePost(),body:'<figure><img src="https://example.invalid/a.png"><figcaption>Synthetic</figcaption></figure>',status:'draft',metadata:'{"private":"preserved"}'};reset(original);const actor=user('editor');const result=await content.updateMobileMetadata(actor,original.$id,metadataInput(),async()=>actor);assert.deepEqual(result,{version:2,unchanged:false});const saved=posts.get(original.$id);for(const field of ['body','metadata','image','status','slug','section','publishedAt','legacyId'])assert.equal(saved[field],original[field]);assert.equal(saved.title,'Updated title');assert.equal(revisions.size,1);assert.ok([...activities.values()].some(item=>item.event==='Post updated'));
});
test('mobile metadata editing enforces current actor, publication and version boundaries',async()=>{
 for(const status of ['published','scheduled']){reset({...basePost(),status});const editor=user('editor');await assert.rejects(()=>content.updateMobileMetadata(editor,'article-one',metadataInput(),async()=>editor),reject(403));assert.equal(revisions.size,0);}
 reset();const editor=user('editor');await assert.rejects(()=>content.updateMobileMetadata(editor,'article-one',metadataInput(),async()=>({...editor,active:false})),reject(403));await assert.rejects(()=>content.updateMobileMetadata(editor,'article-one',metadataInput({version:2}),async()=>editor),reject(409));await assert.rejects(()=>content.updateMobileMetadata(editor,'article-one',metadataInput({title:' '}),async()=>editor),reject(400));assert.equal(activities.size,0);
});
test('concurrent mobile metadata writes serialize and reject stale version',async()=>{
 reset();const actor=user('editor'),outcomes=await Promise.allSettled([content.updateMobileMetadata(actor,'article-one',metadataInput(),async()=>actor),content.updateMobileMetadata(actor,'article-one',metadataInput({title:'Another title'}),async()=>actor)]);assert.equal(outcomes[0].status,'fulfilled');assert.equal(outcomes[1].status,'rejected');assert.equal(outcomes[1].reason.status,409);assert.equal(posts.get('article-one').version,2);
});
test('uncertain mobile metadata writes retain article and staff locks until reconciliation',async()=>{
 const actor=user('editor');process.env.NODE_ENV='production';try{for(const failure of ['before','after','audit']){reset();if(failure==='audit')failAudit=true;else failWrite=failure==='after'?'after':true;await assert.rejects(()=>content.updateMobileMetadata(actor,'article-one',metadataInput(),async()=>actor),e=>e.status===503);assert.equal(locks.size,2);assert.equal(posts.get('article-one').version,failure==='after'?2:1);assert.equal(posts.get('article-one').body,basePost().body);await assert.rejects(()=>content.updateMobileMetadata(actor,'article-one',metadataInput(),async()=>actor),reject(409));if(failure==='after'){locks.clear();await assert.rejects(()=>content.updateMobileMetadata(actor,'article-one',metadataInput(),async()=>actor),reject(409));assert.equal(revisions.size,1);}}}
 finally{process.env.NODE_ENV='test';}
});

test('mobile publication changes preserve article content and apply publishing rules',async()=>{
 const actor=user('publisher'),original={...basePost(),body:'<figure><p>Rich content</p></figure>',metadata:'{"preserve":true}'};reset(original);
 const input={version:1,status:'scheduled',publishedAt:'2099-01-01T09:00:00+05:00'};
 assert.deepEqual(await content.updateMobilePublication(actor,'article-one',input,async()=>actor),{version:2,unchanged:false});
 const saved=posts.get('article-one');assert.equal(saved.publishedAt,'2099-01-01T04:00:00.000Z');for(const key of ['body','metadata','title','slug','image','section'])assert.equal(saved[key],original[key]);assert.equal(revisions.size,1);assert.ok([...activities.values()].some(row=>row.event==='Post publication changed'));
 await assert.rejects(()=>content.updateMobilePublication(actor,'article-one',input,async()=>actor),reject(409));
 await content.updateMobilePublication(actor,'article-one',{version:2,status:'published',publishedAt:''},async()=>actor);assert.ok(Date.parse(posts.get('article-one').publishedAt)<=Date.now());
});
test('mobile publication rejects unauthorized, empty, invalid and ambiguous changes',async()=>{
 const publisher=user('publisher'),editor=user('editor'),input={version:1,status:'published',publishedAt:''};reset();await assert.rejects(()=>content.updateMobilePublication(editor,'article-one',input,async()=>editor),reject(403));await assert.rejects(()=>content.updateMobilePublication(publisher,'article-one',input,async()=>({...publisher,active:false})),reject(403));
 reset({...basePost(),body:'<script>unsafe()</script>'});await assert.rejects(()=>content.updateMobilePublication(publisher,'article-one',input,async()=>publisher),reject(400));
 reset();await assert.rejects(()=>content.updateMobilePublication(publisher,'article-one',{...input,status:'scheduled',publishedAt:'2099-01-01T09:00'},async()=>publisher),reject(400));
 process.env.NODE_ENV='production';try{reset();failWrite='after';await assert.rejects(()=>content.updateMobilePublication(publisher,'article-one',input,async()=>publisher),reject(503));assert.equal(locks.size,2);assert.equal(posts.get('article-one').status,'published');await assert.rejects(()=>content.updateMobilePublication(publisher,'article-one',input,async()=>publisher),reject(409));}finally{process.env.NODE_ENV='test';}
});

test('native text additions retain rich content and escape untrusted markup',async()=>{
 const actor=user('editor'),original={...basePost(),body:'<figure><img src="https://example.invalid/img"><figcaption>Caption</figcaption></figure>',metadata:'{"tags":["example"]}'};reset(original);
 const result=await content.appendMobileContent(actor,'article-one',{version:1,heading:'<Unsafe>',text:'First & second\nline\n\n<script>alert(1)</script>'},async()=>actor);assert.equal(result.version,2);
 const saved=posts.get('article-one');assert.ok(saved.body.startsWith(original.body));assert.ok(saved.body.includes('<h2>&lt;Unsafe&gt;</h2><p>First &amp; second<br>line</p><p>&lt;script&gt;alert(1)&lt;/script&gt;</p>'));for(const key of ['metadata','status','slug','section','image'])assert.equal(saved[key],original[key]);assert.equal(revisions.size,1);assert.ok([...activities.values()].some(row=>row.event==='Post content added'));
});
test('native additions enforce role, version, length and ambiguous write recovery',async()=>{
 const editor=user('editor'),input={version:1,heading:'',text:'Synthetic addition'};reset({...basePost(),status:'published'});await assert.rejects(()=>content.appendMobileContent(editor,'article-one',input,async()=>editor),reject(403));
 reset();await assert.rejects(()=>content.appendMobileContent(editor,'article-one',{...input,version:2},async()=>editor),reject(409));await assert.rejects(()=>content.appendMobileContent(editor,'article-one',{...input,text:' '},async()=>editor),reject(400));await assert.rejects(()=>content.appendMobileContent(editor,'article-one',input,async()=>({...editor,active:false})),reject(403));
 reset({...basePost(),body:'a'.repeat(500000)});await assert.rejects(()=>content.appendMobileContent(editor,'article-one',input,async()=>editor),reject(400));
 process.env.NODE_ENV='production';try{reset();failWrite='after';await assert.rejects(()=>content.appendMobileContent(editor,'article-one',input,async()=>editor),reject(503));assert.equal(locks.size,2);assert.equal(posts.get('article-one').version,2);await assert.rejects(()=>content.appendMobileContent(editor,'article-one',input,async()=>editor),reject(409));}finally{process.env.NODE_ENV='test';}
});

test('mobile article creation stores escaped draft and rejects duplicate URLs',async()=>{
 const editor=user('editor'),input={submissionId:'123e4567-e89b-42d3-a456-426614174000',title:' Synthetic draft ',slug:'synthetic-draft',section:'education',text:'First & second\n\n<script>unsafe</script>'};reset();
 const {id}=await content.createMobilePost(editor,input,async()=>editor),post=posts.get(id);assert.equal(post.title,'Synthetic draft');assert.equal(post.status,'draft');assert.equal(post.body,'<p>First &amp; second</p><p>&lt;script&gt;unsafe&lt;/script&gt;</p>');assert.equal(post.author,editor.name);assert.ok([...activities.values()].some(row=>row.event==='Post created'));
 await assert.rejects(()=>content.createMobilePost(editor,input,async()=>editor),reject(422));assert.equal(posts.size,2);
});
test('mobile creation validates input and retains locks after an ambiguous create',async()=>{
 const editor=user('editor'),input={submissionId:'123e4567-e89b-42d3-a456-426614174000',title:'Draft',slug:'valid-draft',section:'general',text:''};reset();await assert.rejects(()=>content.createMobilePost(editor,{...input,slug:'Bad URL'},async()=>editor),reject(400));await assert.rejects(()=>content.createMobilePost(editor,input,async()=>({...editor,active:false})),reject(403));
 process.env.NODE_ENV='production';try{reset();failAudit=true;await assert.rejects(()=>content.createMobilePost(editor,input,async()=>editor),reject(503));assert.equal(locks.size,2);await assert.rejects(()=>content.createMobilePost(editor,input,async()=>editor),reject(409));reset();failCreate=true;await assert.rejects(()=>content.createMobilePost(editor,input,async()=>editor),reject(503));assert.equal(locks.size,2);assert.equal(posts.size,2);await assert.rejects(()=>content.createMobilePost(editor,input,async()=>editor),reject(409));}finally{process.env.NODE_ENV='test';}
});

test('native revision restore keeps current URL and publication while restoring content',async()=>{
 const actor=user('publisher'),old={...basePost(),title:'Earlier title',body:'<p>Earlier text</p><script>unsafe()</script>',metadata:'{"feature_image_alt":"Earlier image","private":"old"}'},current={...basePost(),status:'published',publishedAt:'2026-01-01T00:00:00.000Z',metadata:'{"private":"current"}',version:2};reset(current);revisions.set('old',{$id:'old',postId:'article-one',payload:JSON.stringify(old),version:1});
 assert.equal((await content.restoreMobilePost(actor,'article-one','old',2,async()=>actor)).version,3);const saved=posts.get('article-one');assert.equal(saved.title,'Earlier title');assert.equal(saved.body,'<p>Earlier text</p>');for(const key of ['slug','section','status','publishedAt'])assert.equal(saved[key],current[key]);assert.deepEqual(JSON.parse(saved.metadata),{private:'current',feature_image_alt:'Earlier image'});assert.equal(revisions.size,2);assert.ok([...activities.values()].some(row=>row.event==='Post revision restored'));
});
test('native restore rejects foreign, stale, unauthorized, malformed and uncertain revisions',async()=>{
 const editor=user('editor'),publisher=user('publisher'),old=basePost();reset({...basePost(),status:'published'});revisions.set('old',{$id:'old',postId:'article-one',payload:JSON.stringify(old),version:1});await assert.rejects(()=>content.restoreMobilePost(editor,'article-one','old',1,async()=>editor),reject(403));await assert.rejects(()=>content.restoreMobilePost(publisher,'article-one','old',2,async()=>publisher),reject(409));
 reset();revisions.set('foreign',{$id:'foreign',postId:'other',payload:JSON.stringify(old)});await assert.rejects(()=>content.restoreMobilePost(editor,'article-one','foreign',1,async()=>editor),reject(403));revisions.set('broken',{$id:'broken',postId:'article-one',payload:'not json'});await assert.rejects(()=>content.restoreMobilePost(editor,'article-one','broken',1,async()=>editor),reject(409));
 process.env.NODE_ENV='production';try{reset({...old,version:2});revisions.set('old',{$id:'old',version:1,postId:'article-one',payload:JSON.stringify({...old,title:'Earlier'})});failWrite='after';await assert.rejects(()=>content.restoreMobilePost(editor,'article-one','old',2,async()=>editor),reject(503));assert.equal(locks.size,2);assert.equal(posts.get('article-one').version,3);await assert.rejects(()=>content.restoreMobilePost(editor,'article-one','old',2,async()=>editor),reject(409));}finally{process.env.NODE_ENV='test';}
});

test('mobile cover selection uses published image and preserves other article fields',async()=>{
 const actor=user('editor'),original={...basePost(),metadata:'{"tags":["synthetic"]}'};reset(original);media.set('image-one',{$id:'image-one',published:true,mime:'image/png',alt:'Synthetic image',caption:'',fileId:'private-file',checksum:'private'});
 const result=await content.setMobileCover(actor,'article-one','image-one',1,async()=>actor),saved=posts.get('article-one');assert.equal(result.version,2);assert.equal(saved.image,'https://proconsulting.uk/media/image-one');assert.deepEqual(JSON.parse(saved.metadata),{tags:['synthetic'],feature_image_alt:'Synthetic image'});for(const key of ['body','title','status','slug','section'])assert.equal(saved[key],original[key]);assert.ok([...activities.values()].some(row=>row.event==='Post cover changed'));
});
test('mobile cover rejects private images, lost access, stale articles and uncertain writes',async()=>{
 const actor=user('editor'),item={$id:'image-one',published:false,mime:'image/png',alt:'Synthetic',fileId:'private'};reset();media.set('image-one',item);await assert.rejects(()=>content.setMobileCover(actor,'article-one','image-one',1,async()=>actor),reject(409));item.published=true;await assert.rejects(()=>content.setMobileCover(actor,'article-one','image-one',2,async()=>actor),reject(409));await assert.rejects(()=>content.setMobileCover(actor,'article-one','image-one',1,async()=>({...actor,active:false})),reject(403));
 reset({...basePost(),status:'published'});media.set('image-one',item);await assert.rejects(()=>content.setMobileCover(actor,'article-one','image-one',1,async()=>actor),reject(403));
 process.env.NODE_ENV='production';try{reset();media.set('image-one',item);failWrite='after';await assert.rejects(()=>content.setMobileCover(actor,'article-one','image-one',1,async()=>actor),reject(503));assert.equal(locks.size,3);assert.equal(posts.get('article-one').version,2);await assert.rejects(()=>content.setMobileCover(actor,'article-one','image-one',1,async()=>actor),reject(409));}finally{process.env.NODE_ENV='test';}
});

test('native body edits preserve other article fields and require explicit sanitization acceptance',async()=>{
 const actor=user('editor'),original={...basePost(),body:'<p>Original</p><script>unsafe()</script>',metadata:'{"private":"kept"}'};reset(original);
 assert.deepEqual(await content.updateMobileBody(actor,'article-one',{version:1,body:'<p>Original</p>',acceptSanitization:false},async()=>actor),{version:1,unchanged:true});assert.equal(posts.get('article-one').body,original.body);
 await assert.rejects(()=>content.updateMobileBody(actor,'article-one',{version:1,body:'<p>Updated</p><script>bad()</script>',acceptSanitization:false},async()=>actor),reject(422));
 const result=await content.updateMobileBody(actor,'article-one',{version:1,body:'<p>Updated <strong>text</strong></p><script>bad()</script>',acceptSanitization:true},async()=>actor);assert.equal(result.version,2);const saved=posts.get('article-one');assert.equal(saved.body,'<p>Updated <strong>text</strong></p>');for(const key of ['metadata','title','slug','section','status','image','publishedAt'])assert.equal(saved[key],original[key]);assert.equal(JSON.parse([...revisions.values()][0].payload).body,original.body);
});
test('native body editing enforces version, current access, published content and uncertain-write locks',async()=>{
 const editor=user('editor'),publisher=user('publisher'),input={version:1,body:'<p>New</p>',acceptSanitization:true};reset({...basePost(),status:'published'});await assert.rejects(()=>content.updateMobileBody(editor,'article-one',input,async()=>editor),reject(403));await assert.rejects(()=>content.updateMobileBody(publisher,'article-one',{...input,body:''},async()=>publisher),reject(400));
 reset();await assert.rejects(()=>content.updateMobileBody(editor,'article-one',{...input,version:2},async()=>editor),reject(409));await assert.rejects(()=>content.updateMobileBody(editor,'article-one',input,async()=>({...editor,active:false})),reject(403));
 process.env.NODE_ENV='production';try{reset();failWrite='after';await assert.rejects(()=>content.updateMobileBody(editor,'article-one',input,async()=>editor),reject(503));assert.equal(locks.size,2);assert.equal(posts.get('article-one').version,2);await assert.rejects(()=>content.updateMobileBody(editor,'article-one',input,async()=>editor),reject(409));}finally{process.env.NODE_ENV='test';}
});

test('visual block edits change plain text while preserving complex imported markup byte for byte',async()=>{
 const actor=user('editor'),body='<p>First &amp; second</p>\n<figure><img src="https://example.invalid/p.png" alt="Synthetic"><figcaption>Caption</figcaption></figure><p><strong>Rich text</strong></p><h2>Old heading</h2>',original={...basePost(),body};reset(original);
 const {version}=await content.updateMobileVisualBlocks(actor,'article-one',1,[{index:0,text:'Changed <text>'},{index:4,text:'New heading'}],async()=>actor);assert.equal(version,2);assert.equal(posts.get('article-one').body,'<p>Changed &lt;text&gt;</p>\n<figure><img src="https://example.invalid/p.png" alt="Synthetic"><figcaption>Caption</figcaption></figure><p><strong>Rich text</strong></p><h2>New heading</h2>');assert.equal(JSON.parse([...revisions.values()][0].payload).body,body);
});
test('visual block edits reject protected markup, duplicate indices, stale and unauthorized changes',async()=>{
 const actor=user('editor'),body='<p>Editable</p><p><strong>Protected</strong></p>';reset({...basePost(),body});for(const changes of [[{index:1,text:'bad'}],[{index:0,text:'a'},{index:0,text:'b'}],[{index:0,text:'a',extra:true}]])await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,changes,async()=>actor),reject(400));await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',2,[{index:0,text:'x'}],async()=>actor),reject(409));await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[{index:0,text:'x'}],async()=>({...actor,active:false})),reject(403));
 process.env.NODE_ENV='production';try{reset({...basePost(),body});failWrite='after';await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[{index:0,text:'x'}],async()=>actor),reject(503));assert.equal(locks.size,2);assert.equal(posts.get('article-one').version,2);}finally{process.env.NODE_ENV='test';}
});

test('visual formatted runs preserve inline marks, links and unrelated imported markup',async()=>{
 const actor=user('editor'),body='<p>Before <strong>bold</strong> and <em>italic</em> <a href="https://example.invalid" rel="noopener noreferrer">link</a>.</p><figure><img src="https://example.invalid/a.png"></figure>';reset({...basePost(),body});
 await content.updateMobileVisualBlocks(actor,'article-one',1,[{index:0,runs:[{index:1,text:'new <bold>'},{index:5,text:'new link'}]}],async()=>actor);
 assert.equal(posts.get('article-one').body,'<p>Before <strong>new &lt;bold&gt;</strong> and <em>italic</em> <a href="https://example.invalid" rel="noopener noreferrer">new link</a>.</p><figure><img src="https://example.invalid/a.png"></figure>');assert.equal(JSON.parse([...revisions.values()][0].payload).body,body);
});
test('visual formatted runs reject malformed and duplicate run changes without altering content',async()=>{
 const actor=user('editor'),body='<p>Before <strong>bold</strong> after</p>';reset({...basePost(),body});
 for(const runs of [[{index:1,text:'a'},{index:1,text:'b'}],[{index:8,text:'a'}],[{index:1,text:'a',bold:false}],[]])await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[{index:0,runs}],async()=>actor),reject(400));assert.equal(posts.get('article-one').body,body);assert.equal(revisions.size,0);
});

test('visual formatting adds safe marks to selected text while preserving adjacent markup',async()=>{
 const actor=user('editor'),body='<p>Hello brave world</p><p>Keep <em>this</em> intact</p>';reset({...basePost(),body});
 await content.updateMobileVisualBlocks(actor,'article-one',1,[{index:0,text:'Hello brave world',marks:[{start:6,end:11,kind:'bold'},{start:12,end:17,kind:'link',url:'https://example.invalid/course?a=1&b=2'}]},{index:1,runs:[{index:1,text:'this',marks:[{start:0,end:4,kind:'bold'}]}]}],async()=>actor);
 assert.equal(posts.get('article-one').body,'<p>Hello <strong>brave</strong> <a href="https://example.invalid/course?a=1&amp;b=2" rel="noopener noreferrer">world</a></p><p>Keep <em><strong>this</strong></em> intact</p>');
});
test('visual formatting rejects unsafe links, overlapping or invalid ranges and surrogate splits',async()=>{
 const actor=user('editor'),body='<p>Hi 😀 there</p><p><a href="https://example.invalid/" rel="noopener noreferrer">linked</a></p>';reset({...basePost(),body});
 const bad=[[{start:0,end:2,kind:'link',url:'javascript:alert(1)'}],[{start:0,end:3,kind:'bold'},{start:2,end:4,kind:'italic'}],[{start:3,end:4,kind:'bold'}],[null]];
 for(const marks of bad)await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[{index:0,text:'Hi 😀 there',marks}],async()=>actor),reject(400));
 await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[{index:1,runs:[{index:0,text:'linked',marks:[{start:0,end:6,kind:'link',url:'https://example.invalid/'}]}]}],async()=>actor),reject(400));assert.equal(posts.get('article-one').body,body);
});

test('visual formatting can remove a simple mark and update a link without changing other markup',async()=>{
 const actor=user('editor'),body='<p>Before <strong>bold</strong>, <em>italic</em> and <a href="https://old.example/" rel="noopener noreferrer">link</a>.</p><figure><img src="https://example.invalid/a.png"></figure>';reset({...basePost(),body});
 await content.updateMobileVisualBlocks(actor,'article-one',1,[{index:0,runs:[{index:1,text:'bold',removeFormat:true},{index:5,text:'link',linkUrl:'https://new.example/path?a=1&b=2'}]}],async()=>actor);
 assert.equal(posts.get('article-one').body,'<p>Before bold, <em>italic</em> and <a href="https://new.example/path?a=1&amp;b=2" rel="noopener noreferrer">link</a>.</p><figure><img src="https://example.invalid/a.png"></figure>');
});
test('visual formatting rejects unsafe target and non-simple wrapper edits',async()=>{
 const actor=user('editor'),body='<p><strong>one <em>two</em></strong> <a href="https://old.example/" rel="noopener noreferrer">link</a></p>';reset({...basePost(),body});
 await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[{index:0,runs:[{index:0,text:'one ',removeFormat:true}]}],async()=>actor),reject(400));
 await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[{index:0,runs:[{index:3,text:'link',linkUrl:'javascript:alert(1)'}]}],async()=>actor),reject(400));
 await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[{index:0,runs:[{index:3,text:'link',linkUrl:'https://new.example/',removeFormat:true}]}],async()=>actor),reject(400));assert.equal(posts.get('article-one').body,body);
});

test('visual structure inserts, swaps and deletes text blocks while preserving protected fragments',async()=>{
 const actor=user('editor'),body='<p>First</p>\n<figure><img src="https://example.invalid/a.png"></figure><h2>Second</h2>';reset({...basePost(),body});
 await content.updateMobileVisualBlocks(actor,'article-one',1,[],async()=>actor,{type:'insert',after:1,kind:'quote',text:'New <quote>'});assert.equal(posts.get('article-one').body,'<p>First</p>\n<blockquote>New &lt;quote&gt;</blockquote><figure><img src="https://example.invalid/a.png"></figure><h2>Second</h2>');
 await content.updateMobileVisualBlocks(actor,'article-one',2,[],async()=>actor,{type:'move',index:0,direction:'down'});assert.equal(posts.get('article-one').body,'<blockquote>New &lt;quote&gt;</blockquote>\n<p>First</p><figure><img src="https://example.invalid/a.png"></figure><h2>Second</h2>');
 await content.updateMobileVisualBlocks(actor,'article-one',3,[],async()=>actor,{type:'delete',index:0});assert.equal(posts.get('article-one').body,'\n<p>First</p><figure><img src="https://example.invalid/a.png"></figure><h2>Second</h2>');assert.equal(revisions.size,3);
});
test('visual structure rejects protected deletions, invalid operations and stale writes',async()=>{
 const actor=user('editor'),body='<p>Text</p><figure><img src="https://example.invalid/a.png"></figure>';reset({...basePost(),body});
 for(const operation of [{type:'delete',index:1},{type:'move',index:1,direction:'up'},{type:'insert',after:0,kind:'script',text:'bad'},{type:'insert',after:20,kind:'paragraph',text:'x'},{type:'move',index:0,direction:'up'}])await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[],async()=>actor,operation),reject(400));await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',2,[],async()=>actor,{type:'delete',index:0}),reject(409));assert.equal(posts.get('article-one').body,body);
});
test('uncertain visual block structural writes retain locks and prevent replay',async()=>{
 const actor=user('editor');process.env.NODE_ENV='production';try{reset();failWrite='after';const operation={type:'insert',after:0,kind:'paragraph',text:'Synthetic'};await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[],async()=>actor,operation),reject(503));assert.equal(posts.get('article-one').version,2);assert.equal(locks.size,2);await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[],async()=>actor,operation),reject(409));}finally{process.env.NODE_ENV='test';}
});

test('visual image insertion uses currently public media and escapes its description',async()=>{
 const actor=user('editor'),body='<p>First</p><figure><img src="https://example.invalid/existing.png"></figure>';reset({...basePost(),body});media.set('image-one',{$id:'image-one',published:true,mime:'image/png',alt:'Synthetic "alt" & more',caption:'Caption <safe>',fileId:'private'});
 await content.updateMobileVisualBlocks(actor,'article-one',1,[],async()=>actor,{type:'image',after:0,mediaId:'image-one'});assert.equal(posts.get('article-one').body,'<p>First</p><figure><img src="https://proconsulting.uk/media/image-one" alt="Synthetic &quot;alt&quot; &amp; more"><figcaption>Caption &lt;safe&gt;</figcaption></figure><figure><img src="https://example.invalid/existing.png"></figure>');assert.equal(JSON.parse([...revisions.values()][0].payload).body,body);
});
test('visual image insertion rejects withdrawn images and retains all locks on uncertain save',async()=>{
 const actor=user('editor'),item={$id:'image-one',published:false,mime:'image/png',alt:'Synthetic',caption:'',fileId:'private'},operation={type:'image',after:0,mediaId:'image-one'};reset();media.set('image-one',item);await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[],async()=>actor,operation),reject(409));assert.equal(revisions.size,0);
 process.env.NODE_ENV='production';try{reset();media.set('image-one',{...item,published:true});failWrite='after';await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[],async()=>actor,operation),reject(503));assert.equal(locks.size,3);assert.equal(posts.get('article-one').version,2);await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[],async()=>actor,operation),reject(409));}finally{process.env.NODE_ENV='test';}
});

test('visual figure edits update descriptions, replace media and remove only supported figures',async()=>{
 const actor=user('editor'),body='<p>First</p><figure><img src="https://proconsulting.uk/media/old" alt="Old"><figcaption>Old caption</figcaption></figure><figure><img src="https://external.invalid/a.png" alt="External"></figure>';reset({...basePost(),body});media.set('new',{$id:'new',published:true,mime:'image/png',alt:'New alt',caption:'New caption',fileId:'private'});
 await content.updateMobileVisualBlocks(actor,'article-one',1,[],async()=>actor,{type:'image-edit',index:1,alt:'Updated "alt"',caption:'Updated <caption>'});assert.ok(posts.get('article-one').body.includes('alt="Updated &quot;alt&quot;"><figcaption>Updated &lt;caption&gt;</figcaption>'));assert.ok(posts.get('article-one').body.endsWith('<figure><img src="https://external.invalid/a.png" alt="External"></figure>'));
 await content.updateMobileVisualBlocks(actor,'article-one',2,[],async()=>actor,{type:'image-replace',index:1,mediaId:'new'});assert.ok(posts.get('article-one').body.includes('src="https://proconsulting.uk/media/new" alt="New alt"'));
 await content.updateMobileVisualBlocks(actor,'article-one',3,[],async()=>actor,{type:'delete',index:1});assert.equal(posts.get('article-one').body,'<p>First</p><figure><img src="https://external.invalid/a.png" alt="External"></figure>');
});
test('visual image controls reject protected figures, bad descriptions, withdrawn replacements and stale writes',async()=>{
 const actor=user('editor'),body='<figure><img src="https://external.invalid/a.png" alt="External"></figure><figure><img src="https://proconsulting.uk/media/old" alt="Old"></figure>';reset({...basePost(),body});media.set('private',{$id:'private',published:false,mime:'image/png',alt:'Private',caption:''});
 for(const operation of [{type:'delete',index:0},{type:'image-edit',index:0,alt:'x',caption:''},{type:'image-edit',index:1,alt:' ',caption:''}])await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[],async()=>actor,operation),reject(400));await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[],async()=>actor,{type:'image-replace',index:1,mediaId:'private'}),reject(409));await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',2,[],async()=>actor,{type:'delete',index:1}),reject(409));await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[{index:1,text:'bad'}],async()=>actor),reject(400));assert.equal(posts.get('article-one').body,body);
});

test('visual lists can be created, edited and removed without changing imported content',async()=>{
 const actor=user('editor'),body='<p>First</p><ul><li><strong>Protected</strong></li></ul><figure><img src="https://external.invalid/image.png" alt="External"></figure>';reset({...basePost(),body});
 await content.updateMobileVisualBlocks(actor,'article-one',1,[],async()=>actor,{type:'list',after:0,ordered:false,items:['One & two','<Three>']});assert.ok(posts.get('article-one').body.includes('<ul><li>One &amp; two</li><li>&lt;Three&gt;</li></ul>'));
 await content.updateMobileVisualBlocks(actor,'article-one',2,[],async()=>actor,{type:'list-edit',index:1,ordered:true,items:['Updated','Second']});assert.equal(posts.get('article-one').body,'<p>First</p><ol><li>Updated</li><li>Second</li></ol><ul><li><strong>Protected</strong></li></ul><figure><img src="https://external.invalid/image.png" alt="External"></figure>');
 await content.updateMobileVisualBlocks(actor,'article-one',3,[],async()=>actor,{type:'delete',index:1});assert.equal(posts.get('article-one').body,body);
});
test('visual lists reject nested or malformed items and stale or uncertain writes',async()=>{
 const actor=user('editor'),body='<ul><li>Simple</li></ul><ul><li><strong>Protected</strong></li></ul>';reset({...basePost(),body});
 for(const operation of [{type:'list-edit',index:1,ordered:false,items:['bad']},{type:'list',after:0,ordered:false,items:[]},{type:'list',after:0,ordered:false,items:[' ']},{type:'list',after:0,ordered:false,items:['x'.repeat(1001)]}])await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[],async()=>actor,operation),reject(400));await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',2,[],async()=>actor,{type:'list-edit',index:0,ordered:false,items:['x']}),reject(409));
 process.env.NODE_ENV='production';try{reset({...basePost(),body});failWrite='after';await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[],async()=>actor,{type:'list-edit',index:0,ordered:true,items:['Changed']}),reject(503));assert.equal(locks.size,2);assert.equal(posts.get('article-one').version,2);}finally{process.env.NODE_ENV='test';}
});

test('visual tables can be created, edited and removed while preserving protected content',async()=>{
 const actor=user('editor'),body='<p>First</p><table><tr><td colspan="2">Protected</td></tr></table>';reset({...basePost(),body});
 await content.updateMobileVisualBlocks(actor,'article-one',1,[],async()=>actor,{type:'table',after:0,headers:['Course','Cost'],rows:[['A & B','<100>'],['C','']]});assert.ok(posts.get('article-one').body.includes('<table><thead><tr><th>Course</th><th>Cost</th></tr></thead><tbody><tr><td>A &amp; B</td><td>&lt;100&gt;</td></tr><tr><td>C</td><td></td></tr></tbody></table>'));
 await content.updateMobileVisualBlocks(actor,'article-one',2,[],async()=>actor,{type:'table-edit',index:1,headers:['Name'],rows:[['Updated']]});assert.equal(posts.get('article-one').body,'<p>First</p><table><thead><tr><th>Name</th></tr></thead><tbody><tr><td>Updated</td></tr></tbody></table><table><tr><td colspan="2">Protected</td></tr></table>');
 await content.updateMobileVisualBlocks(actor,'article-one',3,[],async()=>actor,{type:'delete',index:1});assert.equal(posts.get('article-one').body,body);
});
test('visual tables reject irregular cells, protected tables and stale or uncertain saves',async()=>{
 const actor=user('editor'),body='<table><thead><tr><th>Header</th></tr></thead><tbody><tr><td>Cell</td></tr></tbody></table><table><tr><td>Protected</td></tr></table>';reset({...basePost(),body});
 for(const operation of [{type:'table-edit',index:1,headers:['x'],rows:[['x']]},{type:'table',after:0,headers:['x','y'],rows:[['x']]},{type:'table',after:0,headers:['x'],rows:[['bad\tcell']]},{type:'table',after:0,headers:['x'],rows:[]}])await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[],async()=>actor,operation),reject(400));await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',2,[],async()=>actor,{type:'table-edit',index:0,headers:['x'],rows:[['x']]}),reject(409));
 process.env.NODE_ENV='production';try{reset({...basePost(),body});failWrite='after';await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[],async()=>actor,{type:'table-edit',index:0,headers:['x'],rows:[['x']]}),reject(503));assert.equal(locks.size,2);assert.equal(posts.get('article-one').version,2);}finally{process.env.NODE_ENV='test';}
});

test('visual formatted-list edits preserve item structure, marks and unrelated markup',async()=>{
 const actor=user('editor'),body='<ul><li>First <strong>bold</strong></li><li>Second <a href="https://example.invalid/" rel="noopener noreferrer">link</a></li></ul><figure><img src="https://external.invalid/a.png" alt="External"></figure>';reset({...basePost(),body});
 await content.updateMobileVisualBlocks(actor,'article-one',1,[{index:0,runs:[{index:1,text:'changed <bold>'},{index:3,text:'new link',linkUrl:'https://new.example/'}]}],async()=>actor);
 assert.equal(posts.get('article-one').body,'<ul><li>First <strong>changed &lt;bold&gt;</strong></li><li>Second <a href="https://new.example/" rel="noopener noreferrer">new link</a></li></ul><figure><img src="https://external.invalid/a.png" alt="External"></figure>');assert.equal(JSON.parse([...revisions.values()][0].payload).body,body);
});
test('visual formatted lists keep nested lists protected and reject invalid run changes',async()=>{
 const actor=user('editor'),body='<ul><li>Outer<ul><li><span>Nested</span></li></ul></li></ul><ol><li>Simple <em>emphasis</em></li></ol>';reset({...basePost(),body});await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[{index:0,runs:[{index:0,text:'bad'}]}],async()=>actor),reject(400));await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[{index:1,runs:[{index:1,text:'a'},{index:1,text:'b'}]}],async()=>actor),reject(400));assert.equal(posts.get('article-one').body,body);
});

test('visual nested-list edits retain nested structure, formatting and adjacent content',async()=>{
 const actor=user('editor'),body='<ul><li>Outer<ul><li>Nested <strong>bold</strong></li><li>Other</li></ul> tail</li><li>Last</li></ul><p>After</p>';reset({...basePost(),body});
 await content.updateMobileVisualBlocks(actor,'article-one',1,[{index:0,runs:[{index:1,text:'Changed '},{index:2,text:'marked'}]}],async()=>actor);
 assert.equal(posts.get('article-one').body,'<ul><li>Outer<ul><li>Changed <strong>marked</strong></li><li>Other</li></ul> tail</li><li>Last</li></ul><p>After</p>');assert.equal(JSON.parse([...revisions.values()][0].payload).body,body);
});
test('visual nested lists reject malformed nested markup and unsafe writes',async()=>{
 const actor=user('editor'),body='<ul><li>Outer<ul><li><span>Protected</span></li></ul></li></ul><p>After</p>';reset({...basePost(),body});await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[{index:0,runs:[{index:0,text:'bad'}]}],async()=>actor),reject(400));assert.equal(posts.get('article-one').body,body);
 process.env.NODE_ENV='production';try{reset({...basePost(),body:'<ul><li>Outer<ul><li>Nested</li></ul></li></ul>'});failWrite='after';await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[{index:0,runs:[{index:1,text:'Changed'}]}],async()=>actor),reject(503));assert.equal(locks.size,2);assert.equal(posts.get('article-one').version,2);}finally{process.env.NODE_ENV='test';}
});

test('visual nested lists insert sibling and child items without altering existing markup',async()=>{
 const actor=user('editor'),body='<ul><li>First <strong>bold</strong></li><li>Second</li></ul><p>After</p>';reset({...basePost(),body});
 await content.updateMobileVisualBlocks(actor,'article-one',1,[],async()=>actor,{type:'list-item',index:0,path:[0],position:'child',ordered:true,text:'Child & one'});assert.equal(posts.get('article-one').body,'<ul><li>First <strong>bold</strong><ol><li>Child &amp; one</li></ol></li><li>Second</li></ul><p>After</p>');
 await content.updateMobileVisualBlocks(actor,'article-one',2,[],async()=>actor,{type:'list-item',index:0,path:[0,0],position:'after',ordered:true,text:'Sibling'});assert.equal(posts.get('article-one').body,'<ul><li>First <strong>bold</strong><ol><li>Child &amp; one</li><li>Sibling</li></ol></li><li>Second</li></ul><p>After</p>');assert.equal(revisions.size,2);
});
test('visual nested list insertion rejects protected, deep, mismatched and stale operations',async()=>{
 const actor=user('editor'),body='<ul><li>Outer<ol><li>Child</li></ol></li></ul><ul><li><span>Protected</span></li></ul>';reset({...basePost(),body});
 for(const op of [{type:'list-item',index:1,path:[0],position:'child',ordered:false,text:'x'},{type:'list-item',index:0,path:[0],position:'child',ordered:false,text:'x'},{type:'list-item',index:0,path:[4],position:'after',ordered:false,text:'x'},{type:'list-item',index:0,path:[0],position:'child',ordered:true,text:'bad\nline'}])await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[],async()=>actor,op),error=>[400,409].includes(error.status));await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',2,[],async()=>actor,{type:'list-item',index:0,path:[0],position:'after',ordered:false,text:'x'}),reject(409));assert.equal(posts.get('article-one').body,body);
});
test('visual list insertion enforces nested depth and item count limits',async()=>{
 const actor=user('editor'),deep='<ul><li>'.repeat(5)+'Leaf'+'</li></ul>'.repeat(5);reset({...basePost(),body:deep});await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[],async()=>actor,{type:'list-item',index:0,path:[0,0,0,0,0],position:'child',ordered:false,text:'Too deep'}),reject(400));assert.equal(posts.get('article-one').body,deep);
 const full='<ul>'+Array.from({length:100},(_,i)=>`<li>Item ${i}</li>`).join('')+'</ul>';reset({...basePost(),body:full});await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[],async()=>actor,{type:'list-item',index:0,path:[99],position:'after',ordered:false,text:'Extra'}),reject(400));assert.equal(posts.get('article-one').body,full);
});

test('nested list items can be swapped and deleted without rewriting other content',async()=>{
 const actor=user('editor'),body='<ul><li>First<ul><li><strong>Child one</strong></li><li>Child two</li></ul></li><li>Second</li></ul><p>After</p>';reset({...basePost(),body});
 await content.updateMobileVisualBlocks(actor,'article-one',1,[],async()=>actor,{type:'list-item-change',index:0,path:[0,1],action:'up'});assert.equal(posts.get('article-one').body,'<ul><li>First<ul><li>Child two</li><li><strong>Child one</strong></li></ul></li><li>Second</li></ul><p>After</p>');
 await content.updateMobileVisualBlocks(actor,'article-one',2,[],async()=>actor,{type:'list-item-change',index:0,path:[0,0],action:'delete'});assert.equal(posts.get('article-one').body,'<ul><li>First<ul><li><strong>Child one</strong></li></ul></li><li>Second</li></ul><p>After</p>');assert.equal(revisions.size,2);
});
test('nested list item operations reject last-item deletion, bounds and protected markup',async()=>{
 const actor=user('editor'),body='<ul><li>First<ul><li>Only child</li></ul></li><li>Second</li></ul><ul><li><span>Protected</span></li></ul>';reset({...basePost(),body});
 for(const op of [{type:'list-item-change',index:0,path:[0,0],action:'delete'},{type:'list-item-change',index:0,path:[0],action:'up'},{type:'list-item-change',index:0,path:[5],action:'down'},{type:'list-item-change',index:1,path:[0],action:'delete'}])await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[],async()=>actor,op),error=>[400,409].includes(error.status));assert.equal(posts.get('article-one').body,body);
 process.env.NODE_ENV='production';try{reset({...basePost(),body});failWrite='after';await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[],async()=>actor,{type:'list-item-change',index:0,path:[0],action:'down'}),reject(503));assert.equal(locks.size,2);assert.equal(posts.get('article-one').version,2);}finally{process.env.NODE_ENV='test';}
});

test('visual formatted table text edits preserve cell markup and other blocks',async()=>{
 const actor=user('editor'),body='<table><thead><tr><th>Course</th><th>Cost</th></tr></thead><tbody><tr><td><strong>Example</strong></td><td><a href="https://example.invalid/" rel="noopener noreferrer">Details</a></td></tr></tbody></table><figure><img src="https://external.invalid/a.png" alt="External"></figure>';reset({...basePost(),body});
 await content.updateMobileVisualBlocks(actor,'article-one',1,[{index:0,runs:[{index:2,text:'Changed <course>'},{index:3,text:'More',linkUrl:'https://new.example/'}]}],async()=>actor);assert.equal(posts.get('article-one').body,'<table><thead><tr><th>Course</th><th>Cost</th></tr></thead><tbody><tr><td><strong>Changed &lt;course&gt;</strong></td><td><a href="https://new.example/" rel="noopener noreferrer">More</a></td></tr></tbody></table><figure><img src="https://external.invalid/a.png" alt="External"></figure>');assert.equal(JSON.parse([...revisions.values()][0].payload).body,body);
});
test('visual formatted tables protect merged cells and reject invalid or uncertain edits',async()=>{
 const actor=user('editor'),body='<table><thead><tr><th>Header</th></tr></thead><tbody><tr><td><em>Editable</em></td></tr></tbody></table><table><tr><td colspan="2">Protected</td></tr></table>';reset({...basePost(),body});await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[{index:1,runs:[{index:0,text:'bad'}]}],async()=>actor),reject(400));await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',2,[{index:0,runs:[{index:1,text:'bad'}]}],async()=>actor),reject(409));
 process.env.NODE_ENV='production';try{reset({...basePost(),body});failWrite='after';await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[{index:0,runs:[{index:1,text:'Changed'}]}],async()=>actor),reject(503));assert.equal(locks.size,2);assert.equal(posts.get('article-one').version,2);}finally{process.env.NODE_ENV='test';}
});

test('formatted table rows move and delete without rewriting other markup',async()=>{
 const actor=user('editor'),body='<table><thead><tr><th>Course</th></tr></thead><tbody><tr><td><strong>One</strong></td></tr><tr><td>Two</td></tr></tbody></table><p>After</p>';reset({...basePost(),body});
 await content.updateMobileVisualBlocks(actor,'article-one',1,[],async()=>actor,{type:'table-row-change',index:0,row:1,action:'up'});assert.equal(posts.get('article-one').body,'<table><thead><tr><th>Course</th></tr></thead><tbody><tr><td>Two</td></tr><tr><td><strong>One</strong></td></tr></tbody></table><p>After</p>');
 await content.updateMobileVisualBlocks(actor,'article-one',2,[],async()=>actor,{type:'table-row-change',index:0,row:0,action:'delete'});assert.equal(posts.get('article-one').body,'<table><thead><tr><th>Course</th></tr></thead><tbody><tr><td><strong>One</strong></td></tr></tbody></table><p>After</p>');
 await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',3,[],async()=>actor,{type:'table-row-change',index:0,row:0,action:'delete'}),reject(400));assert.equal(revisions.size,2);
});

test('formatted table row actions reject stale versions, bounds and protected tables',async()=>{
 const actor=user('editor'),body='<table><thead><tr><th>H</th></tr></thead><tbody><tr><td><em>One</em></td></tr><tr><td>Two</td></tr></tbody></table><table><tr><td colspan="2">Protected</td></tr></table>';reset({...basePost(),body});
 for(const operation of [{type:'table-row-change',index:0,row:0,action:'up'},{type:'table-row-change',index:0,row:3,action:'delete'},{type:'table-row-change',index:1,row:0,action:'delete'}])await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[],async()=>actor,operation),error=>[400,409].includes(error.status));
 await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',2,[],async()=>actor,{type:'table-row-change',index:0,row:0,action:'down'}),reject(409));assert.equal(posts.get('article-one').body,body);
});

test('formatted table row insertion preserves markup and validates limits',async()=>{
 const actor=user('editor'),body='<table><thead><tr><th>Course</th><th>Cost</th></tr></thead><tbody><tr><td><strong>One</strong></td><td>100</td></tr></tbody></table><p>After</p>';reset({...basePost(),body});
 for(const operation of [{type:'table-row-insert',index:0,after:0,cells:['x']},{type:'table-row-insert',index:0,after:0,cells:['x','bad\ncell']},{type:'table-row-insert',index:0,after:3,cells:['x','y']}])await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[],async()=>actor,operation),error=>[400,409].includes(error.status));
 await content.updateMobileVisualBlocks(actor,'article-one',1,[],async()=>actor,{type:'table-row-insert',index:0,after:0,cells:['<New>','200 & more']});assert.equal(posts.get('article-one').body,'<table><thead><tr><th>Course</th><th>Cost</th></tr></thead><tbody><tr><td><strong>One</strong></td><td>100</td></tr><tr><td>&lt;New&gt;</td><td>200 &amp; more</td></tr></tbody></table><p>After</p>');assert.equal(JSON.parse([...revisions.values()][0].payload).body,body);
});

test('formatted table insertion refuses protected tables and the 30-row limit',async()=>{
 const actor=user('editor'),rows='<tr><td><strong>Item</strong></td></tr>'.repeat(30),body=`<table><thead><tr><th>H</th></tr></thead><tbody>${rows}</tbody></table><table><tr><td colspan="2">Protected</td></tr></table>`;reset({...basePost(),body});
 for(const index of [0,1])await assert.rejects(()=>content.updateMobileVisualBlocks(actor,'article-one',1,[],async()=>actor,{type:'table-row-insert',index,after:0,cells:['New']}),reject(400));assert.equal(posts.get('article-one').body,body);
});


test('formatted table empty cells can be inserted and edited without altering markup',async()=>{
 const actor=user('editor'),body='<table><thead><tr><th>Course</th><th>Cost</th></tr></thead><tbody><tr><td><strong>One</strong></td><td></td></tr></tbody></table><p>After</p>';reset({...basePost(),body});
 await content.updateMobileVisualBlocks(actor,'article-one',1,[{index:0,runs:[{index:3,text:'100'}]}],async()=>actor);assert.equal(posts.get('article-one').body,'<table><thead><tr><th>Course</th><th>Cost</th></tr></thead><tbody><tr><td><strong>One</strong></td><td>100</td></tr></tbody></table><p>After</p>');
 await content.updateMobileVisualBlocks(actor,'article-one',2,[],async()=>actor,{type:'table-row-insert',index:0,after:0,cells:['','200']});assert.match(posts.get('article-one').body,/<tr><td><\/td><td>200<\/td><\/tr>/);
 await content.updateMobileVisualBlocks(actor,'article-one',3,[{index:0,runs:[{index:4,text:'New'}]}],async()=>actor);assert.match(posts.get('article-one').body,/<tr><td>New<\/td><td>200<\/td><\/tr>/);
});

test('empty inline wrappers remain editable after clearing text',async()=>{
 const actor=user('editor'),body='<p><strong></strong> and <a href="https://example.invalid/" rel="noopener noreferrer"></a></p><ul><li><em></em></li></ul><table><thead><tr><th>H</th></tr></thead><tbody><tr><td><strong></strong></td></tr></tbody></table>';reset({...basePost(),body});
 await content.updateMobileVisualBlocks(actor,'article-one',1,[{index:0,runs:[{index:0,text:'Bold'},{index:2,text:'Link'}]},{index:1,runs:[{index:0,text:'Item'}]},{index:2,runs:[{index:1,text:'Cell'}]}],async()=>actor);
 assert.equal(posts.get('article-one').body,'<p><strong>Bold</strong> and <a href="https://example.invalid/" rel="noopener noreferrer">Link</a></p><ul><li><em>Item</em></li></ul><table><thead><tr><th>H</th></tr></thead><tbody><tr><td><strong>Cell</strong></td></tr></tbody></table>');
 await content.updateMobileVisualBlocks(actor,'article-one',2,[{index:0,runs:[{index:0,text:''}]}],async()=>actor);await content.updateMobileVisualBlocks(actor,'article-one',3,[{index:0,runs:[{index:0,text:'Restored'}]}],async()=>actor);assert.match(posts.get('article-one').body,/<strong>Restored<\/strong>/);
});

test('empty simple wrappers support safe removal and link edits',async()=>{
 const actor=user('editor'),body='<p><strong></strong><a href="https://example.invalid/" rel="noopener noreferrer"></a></p>';reset({...basePost(),body});
 await content.updateMobileVisualBlocks(actor,'article-one',1,[{index:0,runs:[{index:0,text:'Plain',removeFormat:true},{index:1,text:'New link',linkUrl:'https://new.example/'}]}],async()=>actor);
 assert.equal(posts.get('article-one').body,'<p>Plain<a href="https://new.example/" rel="noopener noreferrer">New link</a></p>');
});

test('article duplication creates a separate draft without copying source identity',async()=>{
 const actor=user('editor'),source={...basePost(),body:'<p>Preserved <strong>content</strong></p>',metadata:JSON.stringify({feature_image_alt:'Example',feature_image_caption:'Caption',tags:[{name:'Education',slug:'education',visibility:'public'},'legacy'],og_title:'Share title',twitter_image:'https://example.invalid/share.png',twitter_description:null,private:'omit'}),status:'draft'},input={submissionId:'11111111-1111-4111-8111-111111111111',version:1,title:'Copied title',slug:'copied-title'};reset(source);
 const result=await content.duplicatePost(actor,'article-one',input,async()=>actor),copy=posts.get(result.id);assert.notEqual(result.id,'article-one');assert.equal(copy.body,source.body);assert.equal(copy.status,'draft');assert.equal(copy.publishedAt,'');assert.equal(copy.legacyId,'');assert.deepEqual(JSON.parse(copy.metadata),{feature_image_alt:'Example',feature_image_caption:'Caption',tags:[{name:'Education',slug:'education',visibility:'public'},'legacy'],og_title:'Share title',twitter_description:null,twitter_image:'https://example.invalid/share.png'});assert.equal(posts.get('article-one').version,1);assert.equal([...activities.values()].at(-1).event,'Post duplicated');
});
test('article duplication rejects stale, unsafe, conflicting and unauthorized requests',async()=>{
 const actor=user('editor'),input={submissionId:'11111111-1111-4111-8111-111111111111',version:1,title:'Copy',slug:'copy'};reset();await assert.rejects(()=>content.duplicatePost(actor,'article-one',{...input,version:2},async()=>actor),reject(409));await assert.rejects(()=>content.duplicatePost(actor,'article-one',{...input,slug:'original-title'},async()=>actor),reject(422));await assert.rejects(()=>content.duplicatePost(actor,'article-one',input,async()=>({...actor,active:false})),reject(403));posts.set('article-one',{...basePost(),status:'published'});await assert.rejects(()=>content.duplicatePost(actor,'article-one',input,async()=>actor),reject(403));posts.set('article-one',{...basePost(),body:'<p>Text</p><script>bad()</script>'});await assert.rejects(()=>content.duplicatePost(actor,'article-one',input,async()=>actor),reject(409));assert.equal(posts.size,1);posts.set('article-one',{...basePost(),metadata:'invalid'});await assert.rejects(()=>content.duplicatePost(actor,'article-one',input,async()=>actor),reject(409));posts.set('article-one',{...basePost(),metadata:JSON.stringify({tags:[{name:'Education',slug:'education',unknown:'data'}]})});await assert.rejects(()=>content.duplicatePost(actor,'article-one',input,async()=>actor),reject(409));posts.set('article-one',{...basePost(),metadata:JSON.stringify({og_title:42})});await assert.rejects(()=>content.duplicatePost(actor,'article-one',input,async()=>actor),reject(409));await assert.rejects(()=>content.duplicatePost(actor,'new',input,async()=>actor),reject(400));
});
test('uncertain article duplication retains locks for reconciliation',async()=>{
 const actor=user('editor'),input={submissionId:'11111111-1111-4111-8111-111111111111',version:1,title:'Copy',slug:'copy'};reset();process.env.NODE_ENV='production';try{failCreate=true;await assert.rejects(()=>content.duplicatePost(actor,'article-one',input,async()=>actor),reject(503));assert.equal(locks.size,3);}finally{process.env.NODE_ENV='test';}
});

test('article tags add and remove without rewriting unrelated imported metadata',async()=>{
 const actor=user('editor'),metadata={tags:[{name:'Imported',slug:'imported',visibility:'internal',extra:'preserve'},'legacy'],canonical_url:'https://example.invalid/',other:{keep:true}};reset({...basePost(),metadata:JSON.stringify(metadata)});
 assert.deepEqual(content.articleTags(posts.get('article-one')).map(tag=>tag.name),['Imported','legacy']);
 await content.updateArticleTags(actor,'article-one',1,{action:'add',name:' New tag ',slug:'new-tag'},async()=>actor);const updated=JSON.parse(posts.get('article-one').metadata);assert.deepEqual(updated,{...metadata,tags:[...metadata.tags,{name:'New tag',slug:'new-tag',visibility:'public'}]});
 await content.updateArticleTags(actor,'article-one',2,{action:'remove',index:1},async()=>actor);assert.deepEqual(JSON.parse(posts.get('article-one').metadata).tags,[metadata.tags[0],{name:'New tag',slug:'new-tag',visibility:'public'}]);assert.equal(revisions.size,2);
});
test('article tags reject invalid operations, stale access and malformed imported metadata',async()=>{
 const actor=user('editor');reset();for(const operation of [{action:'add',name:'X',slug:'Bad Slug'},{action:'remove',index:8},{action:'add',name:'X',slug:'x',extra:true}])await assert.rejects(()=>content.updateArticleTags(actor,'article-one',1,operation,async()=>actor),error=>[400,409].includes(error.status));await assert.rejects(()=>content.updateArticleTags(actor,'article-one',2,{action:'add',name:'X',slug:'x'},async()=>actor),reject(409));await assert.rejects(()=>content.updateArticleTags(actor,'article-one',1,{action:'add',name:'X',slug:'x'},async()=>({...actor,active:false})),reject(403));posts.set('article-one',{...basePost(),metadata:'{"tags":[{"name":"Bad"}]}'});await assert.rejects(()=>content.updateArticleTags(actor,'article-one',1,{action:'add',name:'X',slug:'x'},async()=>actor),reject(409));posts.set('article-one',{...basePost(),status:'published'});await assert.rejects(()=>content.updateArticleTags(actor,'article-one',1,{action:'add',name:'X',slug:'x'},async()=>actor),reject(403));
});
test('uncertain article tag writes retain locks for reconciliation',async()=>{const actor=user('editor');reset();process.env.NODE_ENV='production';try{failWrite='after';await assert.rejects(()=>content.updateArticleTags(actor,'article-one',1,{action:'add',name:'X',slug:'x'},async()=>actor),reject(503));assert.equal(locks.size,2);}finally{process.env.NODE_ENV='test';}});

test('featured setting preserves metadata and records explicit state',async()=>{const actor=user('editor'),metadata={tags:['education'],other:{keep:true}};reset({...basePost(),metadata:JSON.stringify(metadata)});assert.equal(content.articleFeatured(posts.get('article-one')),null);const result=await content.updateArticleFeatured(actor,'article-one',1,true,async()=>actor);assert.equal(result.version,2);assert.deepEqual(JSON.parse(posts.get('article-one').metadata),{...metadata,featured:true});assert.equal((await content.updateArticleFeatured(actor,'article-one',2,true,async()=>actor)).unchanged,true);assert.equal(revisions.size,1);});
test('featured setting rejects malformed, stale and unauthorized writes',async()=>{const actor=user('editor');reset();await assert.rejects(()=>content.updateArticleFeatured(actor,'article-one',2,true,async()=>actor),reject(409));await assert.rejects(()=>content.updateArticleFeatured(actor,'article-one',1,true,async()=>({...actor,active:false})),reject(403));posts.set('article-one',{...basePost(),status:'published'});await assert.rejects(()=>content.updateArticleFeatured(actor,'article-one',1,true,async()=>actor),reject(403));posts.set('article-one',{...basePost(),metadata:'{"featured":"yes"}'});await assert.rejects(()=>content.updateArticleFeatured(actor,'article-one',1,true,async()=>actor),reject(409));});
test('uncertain featured setting writes retain locks',async()=>{const actor=user('editor');reset();process.env.NODE_ENV='production';try{failWrite='after';await assert.rejects(()=>content.updateArticleFeatured(actor,'article-one',1,true,async()=>actor),reject(503));assert.equal(locks.size,2);}finally{process.env.NODE_ENV='test';}});

test('image description updates preserve metadata and both restore paths recover captions',async()=>{
 const actor=user('editor'),old={...basePost(),image:'https://example.invalid/image.png',metadata:JSON.stringify({tags:['education'],feature_image_alt:'Old alt',feature_image_caption:'Old caption'})};reset(old);
 await content.updateArticleImageDetails(actor,'article-one',1,'New alt','New caption',async()=>actor);assert.deepEqual(JSON.parse(posts.get('article-one').metadata),{tags:['education'],feature_image_alt:'New alt',feature_image_caption:'New caption'});const revision=[...revisions.keys()][0];await content.restoreMobilePost(actor,'article-one',revision,2,async()=>actor);assert.deepEqual(JSON.parse(posts.get('article-one').metadata),JSON.parse(old.metadata));
 reset(old);await content.updateArticleImageDetails(actor,'article-one',1,'New alt','New caption',async()=>actor);await content.restorePost(actor,'article-one',[...revisions.keys()][0],'2');assert.deepEqual(JSON.parse(posts.get('article-one').metadata),JSON.parse(old.metadata));
});
test('image descriptions enforce access, version and uncertain-write recovery',async()=>{const actor=user('editor'),post={...basePost(),image:'https://example.invalid/image.png'};reset(post);await assert.rejects(()=>content.updateArticleImageDetails(actor,'article-one',2,'Alt','Caption',async()=>actor),reject(409));await assert.rejects(()=>content.updateArticleImageDetails(actor,'article-one',1,'Alt','Caption',async()=>({...actor,active:false})),reject(403));posts.set('article-one',{...post,status:'published'});await assert.rejects(()=>content.updateArticleImageDetails(actor,'article-one',1,'Alt','Caption',async()=>actor),reject(403));process.env.NODE_ENV='production';try{reset(post);failWrite='after';await assert.rejects(()=>content.updateArticleImageDetails(actor,'article-one',1,'Alt','Caption',async()=>actor),reject(503));assert.equal(locks.size,2);}finally{process.env.NODE_ENV='test';}});
test('changing a cover replaces its prior caption',async()=>{const actor=user('editor');reset({...basePost(),image:'https://example.invalid/old.png',metadata:JSON.stringify({feature_image_caption:'Old caption',tags:['education']})});media.set('image-one',{$id:'image-one',published:true,mime:'image/png',alt:'New alt',caption:'New caption',fileId:'private'});await content.setMobileCover(actor,'article-one','image-one',1,async()=>actor);assert.deepEqual(JSON.parse(posts.get('article-one').metadata),{feature_image_caption:'New caption',feature_image_alt:'New alt',tags:['education']});});

test('revision restore can explicitly restore tags and featured while preserving other metadata',async()=>{
 const actor=user('editor'),old={...basePost(),metadata:JSON.stringify({tags:[{name:'Old',slug:'old',visibility:'public'}],featured:true,unrelated:'old'})},current={...basePost(),version:2,metadata:JSON.stringify({tags:['new'],featured:false,unrelated:'current'})};process.env.CRM_ARTICLE_REVISION_METADATA_ENABLED='true';try{for(const native of [false,true]){reset(current);revisions.set('old',{$id:'old',postId:'article-one',payload:JSON.stringify(old),version:1});if(native)await content.restoreMobilePost(actor,'article-one','old',2,async()=>actor,true);else await content.restorePost(actor,'article-one','old','2',true);const metadata=JSON.parse(posts.get('article-one').metadata);assert.deepEqual(metadata.tags,[{name:'Old',slug:'old',visibility:'public'}]);assert.equal(metadata.featured,true);assert.equal(metadata.unrelated,'current');}}finally{delete process.env.CRM_ARTICLE_REVISION_METADATA_ENABLED;}
});
test('revision metadata restore requires matching acknowledgement and rejects malformed source',async()=>{
 const actor=user('editor'),old={...basePost(),metadata:'{"tags":[{"name":"Bad"}]}' };reset();revisions.set('old',{$id:'old',postId:'article-one',payload:JSON.stringify(old),version:1});process.env.CRM_ARTICLE_REVISION_METADATA_ENABLED='true';try{await assert.rejects(()=>content.restoreMobilePost(actor,'article-one','old',1,async()=>actor),reject(409));await assert.rejects(()=>content.restorePost(actor,'article-one','old','1'),reject(409));await assert.rejects(()=>content.restoreMobilePost(actor,'article-one','old',1,async()=>actor,true),reject(409));await assert.rejects(()=>content.restorePost(actor,'article-one','old','1',true),reject(409));assert.equal(posts.get('article-one').version,1);}finally{delete process.env.CRM_ARTICLE_REVISION_METADATA_ENABLED;}
});

test('social metadata updates preserve unrelated fields and enforce safe image URLs',async()=>{const actor=user('editor'),metadata={tags:['education'],private:'preserve'},values={og_title:'Open title',og_description:'Open description',og_image:'https://example.invalid/open.png',twitter_title:'Social title',twitter_description:'Social description',twitter_image:'https://example.invalid/social.png'};reset({...basePost(),metadata:JSON.stringify(metadata)});await content.updateArticleSocial(actor,'article-one',1,values,async()=>actor);assert.deepEqual(JSON.parse(posts.get('article-one').metadata),{...metadata,...values});assert.equal(revisions.size,1);await assert.rejects(()=>content.updateArticleSocial(actor,'article-one',2,{...values,og_image:'http://example.invalid/image'},async()=>actor),reject(400));await assert.rejects(()=>content.updateArticleSocial(actor,'article-one',2,{...values,twitter_image:'https://user:password@example.invalid/'},async()=>actor),reject(400));await assert.rejects(()=>content.updateArticleSocial(actor,'article-one',1,values,async()=>actor),reject(409));});
test('social metadata protects live articles and uncertain writes',async()=>{const actor=user('editor'),values={og_title:'A',og_description:'',og_image:'',twitter_title:'',twitter_description:'',twitter_image:''};reset({...basePost(),status:'published'});await assert.rejects(()=>content.updateArticleSocial(actor,'article-one',1,values,async()=>actor),reject(403));process.env.NODE_ENV='production';try{reset();failWrite='after';await assert.rejects(()=>content.updateArticleSocial(actor,'article-one',1,values,async()=>actor),reject(503));assert.equal(locks.size,2);}finally{process.env.NODE_ENV='test';}});

test('social revision restore requires acknowledgement and preserves unrelated current metadata',async()=>{const actor=user('editor'),old={...basePost(),metadata:JSON.stringify({og_title:'Earlier',twitter_image:'https://example.invalid/old.png',unrelated:'old'})},current={...basePost(),version:2,metadata:JSON.stringify({og_title:'Current',og_description:'Current description',unrelated:'current'})};process.env.CRM_ARTICLE_REVISION_SOCIAL_ENABLED='true';try{for(const native of [false,true]){reset(current);revisions.set('old',{$id:'old',postId:'article-one',payload:JSON.stringify(old),version:1});if(native){await assert.rejects(()=>content.restoreMobilePost(actor,'article-one','old',2,async()=>actor),reject(409));await content.restoreMobilePost(actor,'article-one','old',2,async()=>actor,false,true);}else{await assert.rejects(()=>content.restorePost(actor,'article-one','old','2'),reject(409));await content.restorePost(actor,'article-one','old','2',false,true);}const metadata=JSON.parse(posts.get('article-one').metadata);assert.equal(metadata.og_title,'Earlier');assert.equal(metadata.twitter_image,'https://example.invalid/old.png');assert.equal('og_description' in metadata,false);assert.equal(metadata.unrelated,'current');}}finally{delete process.env.CRM_ARTICLE_REVISION_SOCIAL_ENABLED;}});
test('malformed social revision metadata cannot be restored',async()=>{const actor=user('editor');reset();revisions.set('old',{$id:'old',postId:'article-one',payload:JSON.stringify({...basePost(),metadata:'{"og_title":42}'}),version:1});process.env.CRM_ARTICLE_REVISION_SOCIAL_ENABLED='true';try{await assert.rejects(()=>content.restoreMobilePost(actor,'article-one','old',1,async()=>actor,false,true),reject(409));await assert.rejects(()=>content.restorePost(actor,'article-one','old','1',false,true),reject(409));assert.equal(posts.get('article-one').version,1);}finally{delete process.env.CRM_ARTICLE_REVISION_SOCIAL_ENABLED;}});

test('combined editorial and social revision modes require both acknowledgements',async()=>{
 const actor=user('editor'),old={...basePost(),metadata:JSON.stringify({tags:['earlier'],featured:true,og_title:'Earlier share'})},current={...basePost(),version:2,metadata:JSON.stringify({tags:['current'],featured:false,og_title:'Current share',unrelated:'preserve'})};process.env.CRM_ARTICLE_REVISION_METADATA_ENABLED='true';process.env.CRM_ARTICLE_REVISION_SOCIAL_ENABLED='true';try{for(const native of [false,true]){reset(current);revisions.set('old',{$id:'old',postId:'article-one',payload:JSON.stringify(old),version:1});if(native){await assert.rejects(()=>content.restoreMobilePost(actor,'article-one','old',2,async()=>actor,true,false),reject(409));await assert.rejects(()=>content.restoreMobilePost(actor,'article-one','old',2,async()=>actor,false,true),reject(409));await content.restoreMobilePost(actor,'article-one','old',2,async()=>actor,true,true);}else{await assert.rejects(()=>content.restorePost(actor,'article-one','old','2',true,false),reject(409));await assert.rejects(()=>content.restorePost(actor,'article-one','old','2',false,true),reject(409));await content.restorePost(actor,'article-one','old','2',true,true);}const metadata=JSON.parse(posts.get('article-one').metadata);assert.deepEqual(metadata.tags,['earlier']);assert.equal(metadata.featured,true);assert.equal(metadata.og_title,'Earlier share');assert.equal(metadata.unrelated,'preserve');}}finally{delete process.env.CRM_ARTICLE_REVISION_METADATA_ENABLED;delete process.env.CRM_ARTICLE_REVISION_SOCIAL_ENABLED;}
});

test('canonical setting preserves unrelated metadata and validates HTTPS URLs',async()=>{const actor=user('editor'),metadata={tags:['education'],private:'preserve'};reset({...basePost(),metadata:JSON.stringify(metadata)});await content.updateArticleCanonical(actor,'article-one',1,'https://example.invalid/article',async()=>actor);assert.deepEqual(JSON.parse(posts.get('article-one').metadata),{...metadata,canonical_url:'https://example.invalid/article'});for(const invalid of ['http://example.invalid/','https://user:password@example.invalid/','https://example.invalid/#section'])await assert.rejects(()=>content.updateArticleCanonical(actor,'article-one',2,invalid,async()=>actor),reject(400));await assert.rejects(()=>content.updateArticleCanonical(actor,'article-one',1,'',async()=>actor),reject(409));assert.equal(revisions.size,1);});
test('canonical setting protects live articles and uncertain writes',async()=>{const actor=user('editor');reset({...basePost(),status:'published'});await assert.rejects(()=>content.updateArticleCanonical(actor,'article-one',1,'https://example.invalid/',async()=>actor),reject(403));process.env.NODE_ENV='production';try{reset();failWrite='after';await assert.rejects(()=>content.updateArticleCanonical(actor,'article-one',1,'https://example.invalid/',async()=>actor),reject(503));assert.equal(locks.size,2);}finally{process.env.NODE_ENV='test';}});

test('canonical revision restore requires acknowledgement and preserves unrelated metadata',async()=>{const actor=user('editor'),old={...basePost(),metadata:JSON.stringify({canonical_url:'https://example.invalid/old',unrelated:'old'})},current={...basePost(),version:2,metadata:JSON.stringify({canonical_url:'https://example.invalid/current',unrelated:'current'})};process.env.CRM_ARTICLE_REVISION_CANONICAL_ENABLED='true';try{for(const native of [false,true]){reset(current);revisions.set('old',{$id:'old',postId:'article-one',payload:JSON.stringify(old),version:1});if(native){await assert.rejects(()=>content.restoreMobilePost(actor,'article-one','old',2,async()=>actor),reject(409));await content.restoreMobilePost(actor,'article-one','old',2,async()=>actor,false,false,true);}else{await assert.rejects(()=>content.restorePost(actor,'article-one','old','2'),reject(409));await content.restorePost(actor,'article-one','old','2',false,false,true);}const metadata=JSON.parse(posts.get('article-one').metadata);assert.equal(metadata.canonical_url,'https://example.invalid/old');assert.equal(metadata.unrelated,'current');}}finally{delete process.env.CRM_ARTICLE_REVISION_CANONICAL_ENABLED;}});
test('canonical revision restore rejects malformed metadata',async()=>{const actor=user('editor');reset();revisions.set('old',{$id:'old',postId:'article-one',payload:JSON.stringify({...basePost(),metadata:'{"canonical_url":42}'}),version:1});process.env.CRM_ARTICLE_REVISION_CANONICAL_ENABLED='true';try{await assert.rejects(()=>content.restoreMobilePost(actor,'article-one','old',1,async()=>actor,false,false,true),reject(409));await assert.rejects(()=>content.restorePost(actor,'article-one','old','1',false,false,true),reject(409));assert.equal(posts.get('article-one').version,1);}finally{delete process.env.CRM_ARTICLE_REVISION_CANONICAL_ENABLED;}});

test('combined revision modes require all three acknowledgements',async()=>{const actor=user('editor'),old={...basePost(),metadata:JSON.stringify({tags:['old'],featured:true,og_title:'Old',canonical_url:'https://example.invalid/old'})},current={...basePost(),version:2,metadata:JSON.stringify({tags:['new'],featured:false,og_title:'New',canonical_url:'https://example.invalid/new',other:'keep'})};for(const key of ['CRM_ARTICLE_REVISION_METADATA_ENABLED','CRM_ARTICLE_REVISION_SOCIAL_ENABLED','CRM_ARTICLE_REVISION_CANONICAL_ENABLED'])process.env[key]='true';try{for(const native of [false,true]){reset(current);revisions.set('old',{$id:'old',postId:'article-one',payload:JSON.stringify(old),version:1});if(native){await assert.rejects(()=>content.restoreMobilePost(actor,'article-one','old',2,async()=>actor,true,true,false),reject(409));await content.restoreMobilePost(actor,'article-one','old',2,async()=>actor,true,true,true);}else{await assert.rejects(()=>content.restorePost(actor,'article-one','old','2',true,true,false),reject(409));await content.restorePost(actor,'article-one','old','2',true,true,true);}const metadata=JSON.parse(posts.get('article-one').metadata);assert.deepEqual(metadata.tags,['old']);assert.equal(metadata.featured,true);assert.equal(metadata.og_title,'Old');assert.equal(metadata.canonical_url,'https://example.invalid/old');assert.equal(metadata.other,'keep');}}finally{for(const key of ['CRM_ARTICLE_REVISION_METADATA_ENABLED','CRM_ARTICLE_REVISION_SOCIAL_ENABLED','CRM_ARTICLE_REVISION_CANONICAL_ENABLED'])delete process.env[key];}});

test('bulk archive uses publication authorization and retains independent revision history',async()=>{reset();process.env.CRM_ARTICLE_BULK_ARCHIVE_ENABLED='true';try{posts.set('second',{...basePost(),$id:'second',title:'Second'});const staff=user('publisher');const result=await bulk.bulkArchiveArticles(staff,[{id:'article-one',version:1},{id:'second',version:99}],async()=>staff);assert.deepEqual(result.results.map(item=>item.status),['archived','conflict']);assert.equal(posts.get('article-one').status,'archived');assert.equal(posts.get('second').status,'draft');assert.equal(revisions.size,1);}finally{delete process.env.CRM_ARTICLE_BULK_ARCHIVE_ENABLED;}});
test('web saves require review of altered source and retain the original raw revision',async()=>{const raw='<p>Original</p><script>unsafe()</script>';reset({...basePost(),body:raw});const staff=user('publisher');const editor=await content.postFor(staff,'article-one');assert.equal(editor.sourceNeedsReview,true);assert.equal(editor.body,'<p>Original</p>');await assert.rejects(()=>content.savePost(staff,'article-one',form({body:editor.body})),reject(409));assert.equal(posts.get('article-one').body,raw);assert.equal(revisions.size,0);const accepted=form({body:editor.body});accepted.set('acceptSourceSanitization','true');await content.savePost(staff,'article-one',accepted);assert.equal(posts.get('article-one').body,'<p>Original</p>');assert.equal(JSON.parse([...revisions.values()][0].payload).body,raw);});

test('visual preview resolves edits and tables without writing, and rejects invalid or revoked access',async()=>{
 const editor=user('editor'),publisher=user('publisher'),refresh=async()=>editor;
 const proposed=(changes,operation)=>content.previewMobileVisual(editor,'article-one',1,changes,refresh,operation);
 reset();
 const before=structuredClone(posts.get('article-one'));
 const result=await proposed([{index:0,text:'Example',marks:[{start:0,end:7,kind:'bold'}]}]);
 assert.equal(result.version,1);assert.equal(result.canSave,true);assert.equal(result.body.blocks[0].runs[0].bold,true);
 const table=await proposed([],{type:'table',after:0,headers:['Stage','Deadline'],rows:[['Review','Friday']]});
 assert.deepEqual(table.body.blocks[1].tableRow,{group:1,heading:true,cells:['Stage','Deadline']});
 assert.deepEqual(table.body.blocks[2].tableRow.cells,['Review','Friday']);
 assert.equal(table.body.blocks[2].runs[0].text,'Review  |  Friday');
 assert.deepEqual(posts.get('article-one'),before);assert.equal(revisions.size+activities.size+locks.size,0);
 await assert.rejects(()=>proposed([{index:99,text:'Incorrect'}]),reject(400));
 await assert.rejects(()=>content.previewMobileVisual(editor,'article-one',1,[{index:0,text:'Other'}],async()=>({...editor,active:false})),reject(403));
 reset({...basePost(),status:'published'});
 await assert.rejects(()=>proposed([{index:0,text:'Other'}]),reject(403));
 const empty=await content.previewMobileVisual(publisher,'article-one',1,[],async()=>publisher,{type:'delete',index:0});
 assert.equal(empty.canSave,false);
 assert.equal(revisions.size+activities.size+locks.size,0);
});
test('review requests can only move a current nonempty draft to review, never publish',async()=>{
 const editor=user('editor'),submit=()=>content.requestEditorialReview(editor,'article-one',{version:1},async()=>editor);
 reset();assert.deepEqual(await submit(),{version:2,unchanged:false});
 assert.equal(posts.get('article-one').status,'review');assert.equal(revisions.size,1);
 await assert.rejects(submit,reject(409));
 reset({...basePost(),status:'published'});await assert.rejects(submit,reject(403));
 reset({...basePost(),status:'scheduled'});await assert.rejects(submit,reject(403));
 reset({...basePost(),status:'archived'});await assert.rejects(submit,reject(409));
 reset({...basePost(),body:''});await assert.rejects(submit,reject(400));
 reset();await assert.rejects(()=>content.requestEditorialReview(editor,'article-one',{version:1},async()=>user('counselor')),reject(403));
 assert.equal(revisions.size+activities.size+locks.size,0);
});
test('invalid calendar dates fail before scheduling and withdrawn future schedules cannot leak into publish now',async()=>{
 const publisher=user('publisher'),apply=(status,publishedAt='')=>content.updateMobilePublication(publisher,'article-one',{status,publishedAt,version:1},async()=>publisher);
 reset();await assert.rejects(()=>apply('scheduled','2099-02-29T09:00:00+05:00'),reject(400));
 await assert.rejects(()=>content.savePost(publisher,'article-one',form({status:'scheduled',publishedAt:'2099-02-29T09:00:00+05:00'})),reject(400));
 reset({...basePost(),publishedAt:'2099-12-01T09:00:00Z'});
 await apply('published');assert.ok(Date.parse(posts.get('article-one').publishedAt)<=Date.now());
});

test('web review and the mobile publisher workflow reject empty sanitised submissions without writes', async()=>{
 const publisher=user('publisher');
 reset();
 await assert.rejects(()=>content.savePost(user('editor'),'article-one',form({status:'review',body:'<p> &nbsp; </p>'})),reject(400));
 assert.equal(posts.get('article-one').version,1);assert.equal(revisions.size,0);
 reset({...basePost(),body:'<p> &nbsp; </p>'});
 await assert.rejects(()=>content.updateMobilePublication(publisher,'article-one',{version:1,status:'review',publishedAt:''},async()=>publisher),reject(400));
 assert.equal(posts.get('article-one').version,1);assert.equal(revisions.size,0);
});

test('saving and restoring recheck staff access inside the lock before creating any snapshot', async () => {
 const actor = user('publisher');
 reset({...basePost(),version:2});
 revisions.set('old',{$id:'old',postId:'article-one',version:1,payload:JSON.stringify(basePost())});
 for(const staff of [{...actor,active:false},{...actor,$id:'other'},user('counselor')]) {
  const refresh=async()=>staff;
  await assert.rejects(()=>content.savePost(actor,'article-one',form({version:2}),refresh),reject(403));
  await assert.rejects(()=>content.restorePost(actor,'article-one','old','2',false,false,false,refresh),reject(403));
  assert.equal(writes,0);
  assert.equal(revisions.size,1);
  assert.equal(activities.size,0);
  assert.equal(locks.size,0);
 }
});

test('both clients reject inconsistent snapshots and unsafe restored fields before the write',async()=>{
 const actor=user('publisher');
 reset({...basePost(),version:2});
 const original={...process.env};
 try {
  process.env.CRM_ARTICLE_REVISION_SOCIAL_ENABLED='true';
  process.env.CRM_ARTICLE_REVISION_CANONICAL_ENABLED='true';
  for (const fields of [{$id:'different'},{version:2},{author:42},{title:'x'.repeat(301)},{image:'http://example.invalid/image'},
   {metadata:'malformed'},{metadata:JSON.stringify({og_image:'data:image/png;base64,AQ=='})},
   {metadata:JSON.stringify({canonical_url:'https://example.invalid/post#section'})}]) {
   const snapshot={$id:'old',postId:'article-one',version:1,payload:JSON.stringify({...basePost(),...fields})};
   revisions.set('old',snapshot);
   assert.throws(()=>content.articleRestorePlan(posts.get('article-one'),snapshot),reject(409));
   await assert.rejects(()=>content.restorePost(actor,'article-one','old','2',false,true,true),reject(409));
   assert.equal(writes,0);
   assert.equal(revisions.size,1);
   assert.equal(activities.size,0);
   assert.equal(locks.size,0);
  }
 } finally {
  for(const key of ['CRM_ARTICLE_REVISION_SOCIAL_ENABLED','CRM_ARTICLE_REVISION_CANONICAL_ENABLED']){
   if(key in original)process.env[key]=original[key];else delete process.env[key];
  }
 }
});

test('publishing counts exclude bodies, report unreadable queues and recheck the original role',async()=>{
 const { editorialDesk }=await vite.ssrLoadModule('/app/admin/editorial-desk.server.ts');
 const actor=user('publisher');
 reset();
 const ready=await editorialDesk(actor,async()=>actor,'web');
 assert.equal(ready.total,1);
 assert.equal(ready.groups.length,5);
 assert.equal(ready.partial,false);
 assert.equal(ready.groups.find(g=>g.status==='draft').items[0].title,basePost().title);
 assert.doesNotMatch(JSON.stringify(ready),/metadata|excerpt|Original body|legacyId/);
 const draft=posts.get('article-one');
 draft.title='';
 const incomplete=await editorialDesk(actor,async()=>actor,'mobile');
 assert.equal(incomplete.partial,true);
 assert.equal(incomplete.groups.find(g=>g.status==='draft').count,null);
 assert.equal(incomplete.groups.find(g=>g.status==='scheduled').count,0);
 assert.equal(incomplete.groups.find(g=>g.status==='draft').items.length,0);
 await assert.rejects(()=>editorialDesk(actor,async()=>({...actor,role:'editor'}),'web'),reject(403));
 await assert.rejects(()=>editorialDesk(actor,async()=>({...actor,active:false}),'mobile'),reject(403));
 await assert.rejects(()=>editorialDesk(user('counselor'),async()=>actor,'web'),reject(403));
});

test('an unconfirmed browser save keeps recovery locks and never resubmits the same article',async()=>{
 const actor=user('publisher');
 const original=process.env.NODE_ENV;
 process.env.NODE_ENV='production';
 try {
  for(const mode of ['create','update','audit']) {
   reset();
   const id=mode==='create'?'new':'article-one';
   const input=form({title:'Sample change',slug:mode==='create'?'safe-slug':'original-title'});
   if(mode==='create')failCreate=true;
   else if(mode==='update')failWrite='after';
   else failAudit=true;
   await assert.rejects(()=>content.savePost(actor,id,input),reject(503));
   assert.equal(locks.size,2);
   const n=posts.size;
   await assert.rejects(()=>content.savePost(actor,id,input),reject(409));
   assert.equal(posts.size,n);
   assert.equal(n,mode==='create'?2:1);
   assert.equal(posts.get('article-one').version,mode==='update'?2:1);
   assert.equal(activities.size,mode==='audit'?0:1);
  }
 } finally { process.env.NODE_ENV=original;reset(); }
});

test('the browser editor rejects invalid cover addresses before saving a revision',async()=>{
 reset();
 for(const image of ['https://','https://bad host.invalid/photo','http://example.invalid/image','https://example.invalid/one\ntwo']){
  await assert.rejects(()=>content.savePost(user('editor'),'article-one',form({image})),reject(400));
 }
 assert.equal(revisions.size,0);
 assert.equal(activities.size,0);
});
