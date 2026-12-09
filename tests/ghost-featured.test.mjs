import test from 'node:test';
import assert from 'node:assert/strict';
import {ghostFeatured,withGhostFeatured} from '../scripts/ghost-featured.mjs';

test('Ghost featured values preserve explicit true and false without inventing unknown values',()=>{
 for(const value of [1,true])assert.equal(ghostFeatured(value),true);
 for(const value of [0,false])assert.equal(ghostFeatured(value),false);
 for(const value of [undefined,null,'1','false',2])assert.equal(ghostFeatured(value),undefined);
 const original={tags:[]};assert.deepEqual(withGhostFeatured(original,1),{tags:[],featured:true});assert.deepEqual(original,{tags:[]});assert.equal(withGhostFeatured(original,undefined),original);
});

test('Ghost import persists featured for new posts and never overwrites an existing post on retry',async()=>{
 const {createServer}=await import('node:http'),{spawn}=await import('node:child_process'),{mkdtemp,writeFile,rm}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),{join}=await import('node:path'),{fileURLToPath}=await import('node:url');
 const directory=await mkdtemp(join(tmpdir(),'ghost-featured-')),stores={content_sources:new Map(),posts:new Map()};let writes=0;
 const server=createServer(async(req,res)=>{const [,collection,id]=req.url.match(/\/collections\/(\w+)\/documents(?:\/([^?]+))?/)||[],store=stores[collection];if(!store){res.writeHead(404).end('{}');return;}if(req.method==='GET'){const record=store.get(id);res.writeHead(record?200:404,{'content-type':'application/json'}).end(JSON.stringify(record||{}));return;}let body='';for await(const chunk of req)body+=chunk;const data=JSON.parse(body);store.set(data.documentId,{$id:data.documentId,...data.data});writes++;res.writeHead(201,{'content-type':'application/json'}).end('{}');});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
  const source=join(directory,'export.json');await writeFile(source,JSON.stringify({db:[{data:{tags:[],users:[],posts:[{id:'item',type:'post',title:'Synthetic',slug:'synthetic',status:'draft',visibility:'public',featured:1,html:'<p>Example</p>'}]}}]}));
  const run=()=>new Promise((resolve,reject)=>{const child=spawn(process.execPath,[fileURLToPath(new URL('../scripts/import-ghost.mjs',import.meta.url)),source,'--apply'],{cwd:directory,env:{PATH:process.env.PATH,APPWRITE_ENDPOINT:`http://127.0.0.1:${server.address().port}`,APPWRITE_PROJECT_ID:'synthetic',APPWRITE_API_KEY:'synthetic',APPWRITE_DATABASE_ID:'synthetic'}});let err='';child.stderr.on('data',part=>err+=part);child.on('error',reject);child.on('close',code=>code===0?resolve():reject(Error(err)));});
  await run();assert.equal(JSON.parse(stores.posts.get('item').metadata).featured,true);assert.equal(JSON.parse(stores.content_sources.get('item').payload).metadata.featured,undefined);
  stores.posts.get('item').metadata=JSON.stringify({featured:false,editorial:'preserved'});await run();assert.equal(writes,2);assert.deepEqual(JSON.parse(stores.posts.get('item').metadata),{featured:false,editorial:'preserved'});
 }finally{await new Promise(resolve=>server.close(resolve));await rm(directory,{recursive:true,force:true});}
});

test('historical comparison distinguishes mismatches, missing and ambiguous records without choosing edits',async()=>{
 const {compareGhostFeatured}=await import('../scripts/ghost-featured.mjs');
 const source=[{id:'same',featured:1},{id:'changed',featured:0},{id:'unset',featured:true},{id:'bad',featured:1},{id:'missing',featured:0},{id:'unknown',featured:'yes'},{id:'dup',featured:1},{id:'dup',featured:0},{id:'many',featured:1},{id:'page',type:'page',featured:1}];
 const targets=[{legacyId:'same',metadata:'{"featured":true}',version:1},{$id:'article-changed',legacyId:'changed',metadata:'{"featured":true}',version:2},{legacyId:'unset',metadata:'{}',version:1},{legacyId:'bad',metadata:'broken',version:1},{legacyId:'many',metadata:'{}'},{legacyId:'many',metadata:'{}'}];
 const snapshot=JSON.stringify(targets),rows=compareGhostFeatured(source,targets);
 assert.deepEqual(rows.map(row=>row.result),['match','different','unset-target','invalid-target','missing-target','unknown-source','ambiguous-source','ambiguous-source','ambiguous-target']);
 assert.equal(rows[1].edited,true);assert.equal(rows[1].targetId,'article-changed');assert.equal(rows[1].editorPath,'/admin/blogs/article-changed/edit');assert.equal(rows[1].targetVersion,2);assert.equal(JSON.stringify(targets),snapshot);
});

test('comparison command only reads Appwrite and writes a private local report',async()=>{
 const {createServer}=await import('node:http'),{spawn}=await import('node:child_process'),{mkdtemp,writeFile,readFile,stat,rm}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),{join}=await import('node:path'),{fileURLToPath}=await import('node:url');
 const directory=await mkdtemp(join(tmpdir(),'ghost-compare-'));let methods=[];
 const server=createServer((req,res)=>{methods.push(req.method);res.writeHead(200,{'content-type':'application/json'}).end(JSON.stringify({documents:[{$id:'post',legacyId:'item',metadata:'{}',version:2}],total:1}));});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
  const source=join(directory,'export.json');await writeFile(source,JSON.stringify({db:[{data:{posts:[{id:'item',type:'post',featured:1}]}}]}));
  await new Promise((resolve,reject)=>{const child=spawn(process.execPath,[fileURLToPath(new URL('../scripts/compare-ghost-featured.mjs',import.meta.url)),source],{cwd:directory,env:{PATH:process.env.PATH,APPWRITE_ENDPOINT:`http://127.0.0.1:${server.address().port}`,APPWRITE_PROJECT_ID:'synthetic',APPWRITE_API_KEY:'synthetic',APPWRITE_DATABASE_ID:'synthetic'}});let err='';child.stderr.on('data',part=>err+=part);child.on('error',reject);child.on('close',code=>code===0?resolve():reject(Error(err)));});
  const file=join(directory,'migration-reports/ghost-featured-comparison.json'),report=JSON.parse(await readFile(file,'utf8'));assert.deepEqual(methods,['GET']);assert.equal(report.rows[0].result,'unset-target');assert.equal(report.rows[0].edited,true);assert.equal(report.rows[0].targetId,'post');assert.equal(report.rows[0].targetVersion,2);assert.equal((await stat(file)).mode&0o777,0o600);
 }finally{await new Promise(resolve=>server.close(resolve));await rm(directory,{recursive:true,force:true});}
});
