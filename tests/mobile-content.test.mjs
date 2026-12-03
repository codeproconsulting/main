import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';

test('native article reads are scoped, metadata-only and recheck current staff access',async()=>{
 const root=fileURLToPath(new URL('../',import.meta.url)),originalFetch=globalThis.fetch,old={...process.env};
 Object.assign(process.env,{APPWRITE_ENDPOINT:'http://127.0.0.1/v1',APPWRITE_PROJECT_ID:'synthetic',APPWRITE_DATABASE_ID:'synthetic',APPWRITE_API_KEY:'synthetic'});
 const vite=await createServer({configFile:false,root,resolve:{alias:{'~':root+'app'}},server:{middlewareMode:true,hmr:false,ws:false},logLevel:'error'});
 const actor={$id:'staff',name:'Synthetic',role:'editor',active:true};let query;
 globalThis.fetch=async input=>{const url=new URL(input);if(url.pathname.endsWith('/posts/documents')){query=url.searchParams.getAll('queries[]').map(JSON.parse);return Response.json({documents:[{$id:'post',title:'Synthetic',slug:'synthetic',section:'education',status:'draft',excerpt:'Excerpt',author:'Author',version:1,body:'not returned',metadata:'not returned'}],total:1});}if(url.pathname.endsWith('/posts/documents/post'))return Response.json({$id:'post',title:'Synthetic',slug:'synthetic',section:'education',status:'draft',excerpt:'Excerpt',author:'Author',version:1,body:'<p>private body</p>',metadata:'private metadata',metaTitle:'',metaDescription:'',publishedAt:''});return Response.json({}, {status:404});};
 try{const api=await vite.ssrLoadModule('/app/admin/mobile-content.server.ts'),refresh=async()=>actor;const page=await api.mobileArticles(actor,refresh,'1');assert.equal(page.articles.length,1);assert.doesNotMatch(JSON.stringify(page),/not returned/);assert.ok(!query.find(q=>q.method==='select').values.includes('body'));await api.mobileArticles(actor,refresh,'2');assert.equal(query.find(q=>q.method==='offset').values[0],25);const article=await api.mobileArticle(actor,refresh,'post');assert.doesNotMatch(JSON.stringify(article),/private body|private metadata/);
  const body=await api.mobileArticle(actor,refresh,'post',true);assert.equal(body.bodyVersion,1);assert.equal(body.body.blocks[0].runs[0].text,'private body');assert.doesNotMatch(JSON.stringify(body),/private metadata/);
  for(const role of ['counselor','manager'])await assert.rejects(()=>api.mobileArticles({...actor,role},refresh,'1'),e=>e.status===403);
  await assert.rejects(()=>api.mobileArticles(actor,async()=>({...actor,role:'counselor'}),'1'),e=>e.status===403);await assert.rejects(()=>api.mobileArticle(actor,async()=>({...actor,active:false}),'post'),e=>e.status===403);await assert.rejects(()=>api.mobileArticle(actor,refresh,'../bad'),e=>e.status===400);await assert.rejects(()=>api.mobileArticle(actor,refresh,'missing'),e=>e.status===404);
 }finally{globalThis.fetch=originalFetch;await vite.close();for(const key of Object.keys(process.env))if(!(key in old))delete process.env[key];Object.assign(process.env,old);}
});
