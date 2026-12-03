import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {inspectGhostLinks} from '../scripts/ghost-link-check.mjs';

const candidate=(target,extra={})=>({target,hasQuery:false,hasFragment:false,originUnresolved:false,...extra});
test('candidate link review deduplicates targets, skips lost URL details and never follows redirects',async()=>{
 const links=[candidate('https://site.example.invalid/article'),candidate('https://site.example.invalid/article'),candidate('https://site.example.invalid/redirect'),candidate('https://site.example.invalid/query',{hasQuery:true}),candidate('/unknown',{originUnresolved:true}),candidate('https://site.example.invalid/path?token=synthetic-secret')];let calls=0;
 const result=await inspectGhostLinks({links},['site.example.invalid'],{dns:async()=>['8.8.8.8'],request:async url=>{calls++;return url.pathname==='/redirect'?{status:302,type:''}:{status:200,type:'text/html'};}});
 assert.equal(calls,2);assert.equal(result.references,6);assert.equal(result.uniqueChecked,2);assert.equal(result.skipped,3);assert.deepEqual(result.counts,{reachable:1,redirect:1});assert.deepEqual(result.results[0].indices,[0,1]);assert.equal(result.checksHistorical,false);assert.equal(result.checksDestination,false);assert.doesNotMatch(JSON.stringify(result),/example\.invalid|synthetic-secret/);
});
test('link checker blocks unallowlisted hosts and private DNS',async()=>{
 let calls=0;const result=await inspectGhostLinks({links:[candidate('https://other.invalid/a'),candidate('https://site.example.invalid/b')]},['site.example.invalid'],{dns:async()=>['10.0.0.1'],request:async()=>{calls++;return {status:200,type:'text/html'};}});assert.equal(calls,0);assert.equal(result.counts.blocked,2);
});
test('optional GET review records the method without claiming historical verification',async()=>{
 const result=await inspectGhostLinks({links:[candidate('https://site.example.invalid/a')]},['site.example.invalid'],{method:'GET',dns:async()=>['8.8.8.8'],request:async()=>({status:404,type:'text/html'})});assert.equal(result.method,'GET');assert.equal(result.counts.http_error,1);assert.equal(result.checksHistorical,false);assert.equal(result.checksDestination,false);
});
test('CLI saves only generic status and refuses to overwrite a report',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'ghost-links-test-'));
 try{const input=join(directory,'input.json'),output=join(directory,'result.json');await writeFile(input,JSON.stringify({links:[candidate('https://other.invalid/a?token=synthetic-secret')]}));const args=['scripts/check-ghost-links.mjs',input,output,'site.example.invalid'];const first=spawnSync(process.execPath,args,{encoding:'utf8'});assert.equal(first.status,0);assert.doesNotMatch(first.stdout+first.stderr,/synthetic-secret|other\.invalid/);assert.equal(JSON.parse(await readFile(output,'utf8')).skipped,1);assert.equal(spawnSync(process.execPath,args,{encoding:'utf8'}).status,2);}
 finally{await rm(directory,{recursive:true,force:true});}
});
