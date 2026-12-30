import test from 'node:test';
import assert from 'node:assert/strict';
import {planEspoCsv} from '../scripts/espo-lead-plan.mjs';
import {reviewTarget,appwriteTarget} from '../scripts/espo-target-review.mjs';

const csv='id,name,status,owner,email,phone\nA,Synthetic A,Open,Agent,a@example.invalid,+44 123 456 7890\nB,Synthetic B,Open,Former,b@example.invalid,\nC,Synthetic C,Open,Agent,,\n';
const mapping={sourceSystem:'test',columns:{id:1,name:2,status:3,owner:4,email:5,phone:6},statusMap:{Open:'New'},ownerMap:{Agent:'good',Former:'inactive'}};
test('target review classifies matches and inactive assignments without exposing source records',async()=>{
 const plan=planEspoCsv(csv,mapping),calls=[];
 const report=await reviewTarget(plan,{getLead:async id=>id===plan.candidates[2].id?{}:null,getStaff:async id=>({active:id==='good',role:'counselor'}),hasContact:async(field,key)=>{calls.push(field);return field==='emailKey'&&key==='a@example.invalid';}});
 assert.equal(report.rows,3);assert.equal(report.matchingEmail,1);assert.equal(report.existingId,1);assert.equal(report.invalidOwner,1);assert.equal(report.readyForReview,0);assert.ok(calls.includes('phoneKey'));assert.ok(!JSON.stringify(report).includes('Synthetic'));
});
test('target adapter makes read-only requests and fails closed for missing indexes or redirects',async()=>{
 const requests=[];const target=appwriteTarget({endpoint:'https://test.invalid/v1',project:'project',key:'test',database:'db',fetcher:async(url,options)=>{requests.push(options);return {status:200,ok:true,json:async()=>({documents:[]})};}});
 assert.equal(await target.hasContact('emailKey','synthetic@example.invalid'),false);assert.equal(requests[0].redirect,'error');assert.equal(requests[0].method,'GET');
 const broken=appwriteTarget({endpoint:'https://test.invalid/v1',project:'project',key:'test',database:'db',fetcher:async()=>({status:400,ok:false})});
 await assert.rejects(()=>broken.hasContact('emailKey','synthetic@example.invalid'));assert.throws(()=>appwriteTarget({endpoint:'http://test.invalid',project:'p',key:'k',database:'d'}));
});

test('target import adapter is create-only and refuses incomplete match pages',async()=>{
 const calls=[];let result={documents:[{$id:'one'}],total:2};
 const target=appwriteTarget({endpoint:'https://test.invalid/v1',project:'p',key:'k',database:'d',fetcher:async(url,options)=>{calls.push(options);return {status:200,ok:true,json:async()=>result};}});
 await assert.rejects(()=>target.findContacts('emailKey','a@example.invalid'));
 result={documents:[{$id:'one'}],total:1};assert.equal((await target.findContacts('emailKey','a@example.invalid')).length,1);
 await target.createLead('synthetic-id',{name:'Synthetic'});assert.equal(calls.at(-1).method,'POST');assert.equal(JSON.parse(calls.at(-1).body).documentId,'synthetic-id');
});

test('import lock uses a shared deterministic target identity and verifies ownership before release',async()=>{
 let record;const target=appwriteTarget({endpoint:'https://test.invalid/v1',project:'p',key:'k',database:'d',fetcher:async(url,options)=>{
  if(options.method==='POST'){record=JSON.parse(options.body);return {status:201,ok:true,json:async()=>record};}
  if(options.method==='GET')return {status:200,ok:true,json:async()=>({$id:record.documentId,...record.data})};
  return {status:204,ok:true};
 }});
 const lock=target.importLock('source');await lock.acquire();await lock.release();
 const other=target.importLock('source');await other.acquire();record.data.owner='different';await assert.rejects(()=>other.release());
});

test('a proxy 404, collection error, invalid JSON or wrong document identity cannot stand in for an absent lead or lock',async()=>{
 const make=fetcher=>appwriteTarget({endpoint:'https://test.invalid/v1',project:'p',key:'k',database:'d',fetcher});
 for(const fetcher of [
  async()=>new Response('<h1>Gateway route unavailable</h1>',{status:404}),
  async()=>Response.json({type:'collection_not_found'},{status:404}),
  async()=>Response.json({type:'database_not_found'},{status:404}),
  async()=>Response.json({$id:'elsewhere'}),
  async()=>Response.json(null),
  async()=>new Response(null,{status:204}),
 ]){
  const target=make(fetcher);
  await assert.rejects(target.getLead('missing'));
  await assert.rejects(target.getLock('staff:access'));
 }
 for(const type of ['document_not_found','row_not_found']){
  const target=make(async()=>Response.json({type},{status:404}));
  assert.equal(await target.getLead('missing'),null);
  assert.equal(await target.getLock('staff:access'),null);
 }
});

test('full Appwrite inventory requires complete pages with a stable count',async()=>{
 const {snapshotTarget}=await import('../scripts/espo-lead-import.mjs');
 const rows=Array.from({length:101},(_,i)=>({$id:'id'+String(i).padStart(3,'0')}));
 const read=(pages)=>snapshotTarget({scanLeadPage:async()=>pages.shift()});
 for(const invalid of [
  [{documents:rows.slice(0,2),total:9}],
  [{documents:[],total:undefined}],
  [{documents:[],total:-1}],
  [{documents:rows.slice(0,100),total:101},{documents:[],total:100}],
  [{documents:rows.slice(0,100),total:101},{documents:[],total:101}],
  [{documents:rows.slice(0,100),total:101},[]],
 ])await assert.rejects(read(invalid));
 const ok=await read([{documents:rows.slice(0,100),total:101},{documents:rows.slice(100),total:101}]);
 assert.equal((await ok.getLead('id100')).$id,'id100');
});
