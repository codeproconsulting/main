import test from 'node:test';
import assert from 'node:assert/strict';
import {planEspoCsv} from '../scripts/espo-lead-plan.mjs';
import {importEspoPlan} from '../scripts/espo-lead-import.mjs';
const csv='id,name,status,owner,email,extra\nA,Synthetic,Open,Agent,a@example.invalid,private source\nB,Synthetic two,Open,Agent,b@example.invalid,extra\n';
const mapping={sourceSystem:'test',columns:{id:1,name:2,status:3,owner:4,email:5},statusMap:{Open:'New'},ownerMap:{Agent:'staff'}};
function target(){const docs=new Map();return {docs,getLead:async id=>docs.get(id),getStaff:async()=>({active:true,role:'counselor'}),hasContact:async()=>false,createLead:async(id,payload)=>docs.set(id,payload)};}
test('dry run is read-only, create-only import preserves provenance and rerun never overwrites',async()=>{
 const plan=planEspoCsv(csv,mapping),store=target();assert.equal((await importEspoPlan(plan,store)).ready,2);assert.equal(store.docs.size,0);
 assert.equal((await importEspoPlan(plan,store,{apply:true})).created,2);const first=store.docs.get(plan.candidates[0].id);assert.equal(JSON.parse(first.details).espo.raw.row[5],'private source');first.stage='Contacted';
 const rerun=await importEspoPlan(plan,store,{apply:true});assert.equal(rerun.existing,2);assert.equal(rerun.created,0);assert.equal(first.stage,'Contacted');
});
test('preflight conflicts or uncertain writes stop creation without retry',async()=>{
 const plan=planEspoCsv(csv,mapping),store=target();store.hasContact=async()=>true;
 assert.equal((await importEspoPlan(plan,store,{apply:true})).conflicts,2);assert.equal(store.docs.size,0);
 store.hasContact=async()=>false;let calls=0;store.createLead=async()=>{calls++;throw new Error('unknown outcome');};
 const outcome=await importEspoPlan(plan,store,{apply:true});assert.equal(outcome.uncertain,1);assert.equal(calls,1);
});
