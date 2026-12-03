import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {validateGhostRoutes} from '../scripts/ghost-route-manifest.mjs';

const plan={posts:[{id:'post-a'},{id:'post-b'}],pages:[{id:'page-a'}]};
const evidence={evidenceType:'operator-confirmation',evidenceRef:'Synthetic review'};
const routes=()=>[
 {contentId:'post-a',action:'keep',from:'https://example.invalid/education/blog/a',to:'https://example.invalid/education/blog/a',...evidence},
 {contentId:'post-a',action:'redirect',from:'https://example.invalid/old-a',to:'https://example.invalid/education/blog/a',...evidence},
 {contentId:'post-b',action:'exclude',reason:'Synthetic editorial decision',...evidence},
 {contentId:'page-a',action:'exclude',reason:'Preserved privately',...evidence},
];

test('manifest requires a reviewed decision per post and page without changing public provider',()=>{
 const result=validateGhostRoutes(plan,{routes:routes()});assert.equal(result.valid,true);assert.deepEqual(result.counts,{content:3,decisions:3,routes:4});assert.equal(result.requiresHumanVerification,true);assert.equal(result.publicProviderUnchanged,true);
 const missing=validateGhostRoutes(plan,{routes:routes().slice(0,3)});assert.equal(missing.valid,false);assert.match(missing.errors.join(' '),/no route or exclusion/);
 assert.equal(validateGhostRoutes({posts:[],pages:[]},{routes:[]}).valid,false);
});
test('manifest rejects conflicting decisions, duplicate sources and shared destinations',()=>{
 const duplicate=routes();duplicate.push({...duplicate[1]});assert.match(validateGhostRoutes(plan,{routes:duplicate}).errors.join(' '),/duplicate source/);
 const conflict=routes();conflict.push({contentId:'post-b',action:'redirect',from:'https://example.invalid/old-b',to:'https://example.invalid/education/blog/a',...evidence});const errors=validateGhostRoutes(plan,{routes:conflict}).errors.join(' ');assert.match(errors,/conflicts with exclusion/);assert.match(errors,/destination belongs/);
});
test('manifest rejects redirect chains and loops instead of proposing automatic redirects',()=>{
 const entries=[{contentId:'post-a',action:'redirect',from:'https://example.invalid/a',to:'https://example.invalid/b',...evidence},{contentId:'post-b',action:'redirect',from:'https://example.invalid/b',to:'https://example.invalid/a',...evidence},{contentId:'page-a',action:'exclude',reason:'Private',...evidence}];assert.match(validateGhostRoutes(plan,{routes:entries}).errors.join(' '),/chain or loop/);
});
test('manifest rejects unverified evidence and unsafe or noncanonical URLs without echoing them',()=>{
 for(const url of ['http://example.invalid/a','https://name:password@example.invalid/a','https://example.invalid/a?token=secret','https://example.invalid/%61','https://example.invalid/a%2Fb']){
  const entries=routes();entries[1]={...entries[1],from:url,evidenceRef:''};const result=validateGhostRoutes(plan,{routes:entries});assert.equal(result.valid,false);assert.match(result.errors.join(' '),/evidence/);assert.doesNotMatch(JSON.stringify(result),/password|token=secret/);
 }
});
test('offline CLI emits generic findings and never echoes supplied URLs or evidence',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'ghost-route-test-'));
 try{
  const planPath=join(directory,'plan.json'),manifestPath=join(directory,'review.json'),entries=routes();
  entries[1]={...entries[1],from:'https://user:synthetic-secret@example.invalid/path',evidenceRef:'synthetic-private-reference'};
  await writeFile(planPath,JSON.stringify(plan));await writeFile(manifestPath,JSON.stringify({routes:entries}));
  const result=spawnSync(process.execPath,['scripts/validate-ghost-routes.mjs',planPath,manifestPath],{encoding:'utf8'});
  assert.equal(result.status,1);assert.doesNotMatch(result.stdout+result.stderr,/synthetic-secret|synthetic-private-reference|example\.invalid/);assert.equal(JSON.parse(result.stdout).publicProviderUnchanged,true);
 }finally{await rm(directory,{recursive:true,force:true});}
});
test('candidate links are summarized against reviewed routes without disclosing targets',()=>{
 const input={...plan,links:[{target:'https://example.invalid/old-a',originUnresolved:false,hasQuery:false,hasFragment:false},{target:'https://example.invalid/unreviewed',originUnresolved:false,hasQuery:true,hasFragment:true},{target:'https://example.invalid/unreviewed',originUnresolved:false,hasQuery:false,hasFragment:false}]};
 const result=validateGhostRoutes(input,{routes:routes()});assert.deepEqual(result.linkReview,{available:true,references:3,uniqueTargets:2,matchingManifest:1,unreviewedTargets:1,unresolvedOrigin:0,withQuery:1,withFragment:1});assert.doesNotMatch(JSON.stringify(result),/example\.invalid/);
 assert.equal(validateGhostRoutes({...plan,links:[{}]},{routes:routes()}).valid,false);assert.equal(validateGhostRoutes(plan,{routes:routes()}).linkReview.available,false);
});
