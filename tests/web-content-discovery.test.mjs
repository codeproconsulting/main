import test from 'node:test';import assert from 'node:assert/strict';import {createServer} from 'vite';import {fileURLToPath} from 'node:url';

test('web article discovery validates filters, scopes access and pages metadata',async()=>{
 const root=fileURLToPath(new URL('../',import.meta.url)),old={...process.env},original=globalThis.fetch;
 Object.assign(process.env,{APPWRITE_ENDPOINT:'http://127.0.0.1/v1',APPWRITE_PROJECT_ID:'synthetic',APPWRITE_DATABASE_ID:'synthetic',APPWRITE_API_KEY:'synthetic'});
 const vite=await createServer({configFile:false,root,resolve:{alias:{'~':root+'app'}},server:{middlewareMode:true,hmr:false,ws:false},logLevel:'error'});let queries=[];
 globalThis.fetch=async input=>{queries=new URL(input).searchParams.getAll('queries[]').map(JSON.parse);return Response.json({documents:[{$id:'post',title:'Synthetic',slug:'synthetic',section:'education',status:'draft',author:'Synthetic',publishedAt:''}],total:26});};
 try{const {postsFor}=await vite.ssrLoadModule('/app/admin/content.server.ts'),editor={$id:'staff',role:'editor',active:true};delete process.env.CRM_WEB_ARTICLE_DISCOVERY_ENABLED;
  assert.equal((await postsFor(editor)).discovery,false);await assert.rejects(()=>postsFor(editor,new URLSearchParams('status=draft')),e=>e.status===404);
  process.env.CRM_WEB_ARTICLE_DISCOVERY_ENABLED='true';const result=await postsFor(editor,new URLSearchParams('search=Germany&status=draft&section=education&author=Synthetic&page=2'));
  assert.equal(result.page,2);assert.equal(result.total,26);assert.equal(result.hasMore,false);assert.deepEqual(queries.find(q=>q.method==='search').values,['Germany']);assert.deepEqual(queries.filter(q=>q.method==='equal').map(q=>[q.attribute,q.values]),[['status',['draft']],['section',['education']],['author',['Synthetic']]]);assert.equal(queries.find(q=>q.method==='offset').values[0],25);assert.ok(!queries.find(q=>q.method==='select').values.includes('body'));
  for(const input of ['search=ab','status=invalid','section=invalid',`author=${'a'.repeat(201)}`])await assert.rejects(()=>postsFor(editor,new URLSearchParams(input)),e=>e.status===400);
  for(const actor of [{...editor,active:false},{...editor,role:'counselor'}])await assert.rejects(()=>postsFor(actor),e=>e.status===403);
 }finally{globalThis.fetch=original;await vite.close();for(const key of Object.keys(process.env))if(!(key in old))delete process.env[key];Object.assign(process.env,old);}
});

test('the library return path only round-trips known article filters', async () => {
 const {libraryContext,libraryQuery}=await import('../app/admin/publication.ts');
 const valid=libraryQuery({search:'Study & travel',author:'Editorial',status:'review',section:'education',page:2});
 const back=libraryContext(new URLSearchParams({library:valid+'&other=ignored'}));
 assert.equal(back.back,'/admin/blogs?'+valid);
 assert.equal(new URLSearchParams(back.query).get('library'),valid);
 for(const library of ['//example.invalid','page=-5&status=spoof&section=spoof','author=%0d%0a&search=hi','page=1.2']) {
  assert.deepEqual(libraryContext(new URLSearchParams({library})),{back:'/admin/blogs',query:''});
 }
});
