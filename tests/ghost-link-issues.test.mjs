import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {inspectGhostLinks} from '../scripts/ghost-link-check.mjs';
import {identifyGhostLinkIssues} from '../scripts/ghost-link-issues.mjs';

const link=(contentId,target)=>({contentId,target,originUnresolved:false,hasQuery:false,hasFragment:false});
const plan={posts:[{id:'post-a',path:'/education/blog/known'},{id:'post-b',path:'/education/blog/other'}],pages:[{id:'page-a'}],links:[link('post-a','https://site.example.invalid/education/blog/known'),link('post-b','https://site.example.invalid/education/blog/known'),link('post-a','https://site.example.invalid/ok')]};

test('link issues identify source and exact planned paths using indexes only',async()=>{
 const review=await inspectGhostLinks(plan,['site.example.invalid'],{dns:async()=>['8.8.8.8'],request:async url=>({status:url.pathname.endsWith('/ok')?200:404,type:'text/html'})});
 const result=identifyGhostLinkIssues(plan,review);assert.equal(result.issues.length,1);assert.deepEqual(result.issues[0],{category:'http_error',status:404,referenceIndices:[0,1],sourceContentIndices:[0,1],exactPlannedPathContentIndices:[0]});assert.equal(result.requiresHumanVerification,true);assert.doesNotMatch(JSON.stringify(result),/example\.invalid|education\/blog/);
});
test('link issue review rejects changed inventories and forged or inconsistent results',async()=>{
 const review=await inspectGhostLinks(plan,['site.example.invalid'],{dns:async()=>['8.8.8.8'],request:async()=>({status:404,type:'text/html'})});
 assert.throws(()=>identifyGhostLinkIssues({...plan,links:plan.links.slice(1)},review),/does not match/);
 const tampered=structuredClone(review);tampered.results[0].indices.push(tampered.results[0].indices[0]);assert.throws(()=>identifyGhostLinkIssues(plan,tampered),/indices/);
 const inconsistent=structuredClone(review);inconsistent.results[0].category='reachable';assert.throws(()=>identifyGhostLinkIssues(plan,inconsistent),/Invalid link review/);
 assert.throws(()=>identifyGhostLinkIssues(plan,{...review,inventoryDigest:undefined}),/does not match/);
});
test('issue-review CLI writes only private indexes and will not overwrite its output',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'ghost-link-issues-'));
 try{const review=await inspectGhostLinks(plan,['site.example.invalid'],{dns:async()=>['8.8.8.8'],request:async()=>({status:404,type:'text/html'})});const a=join(directory,'plan.json'),b=join(directory,'check.json'),c=join(directory,'issues.json');await writeFile(a,JSON.stringify(plan));await writeFile(b,JSON.stringify(review));const args=['scripts/review-ghost-link-issues.mjs',a,b,c],first=spawnSync(process.execPath,args,{encoding:'utf8'});assert.equal(first.status,0);assert.doesNotMatch(first.stdout+first.stderr,/example\.invalid|education\/blog/);assert.equal(JSON.parse(await readFile(c,'utf8')).issues.length,2);assert.equal(spawnSync(process.execPath,args,{encoding:'utf8'}).status,2);}
 finally{await rm(directory,{recursive:true,force:true});}
});
