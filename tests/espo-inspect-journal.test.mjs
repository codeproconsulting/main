import test from 'node:test';import assert from 'node:assert/strict';import {planEspoCsv} from '../scripts/espo-lead-plan.mjs';import {leadPayload} from '../scripts/espo-lead-import.mjs';import {inspectJournal} from '../scripts/espo-inspect-journal.mjs';
const plan=planEspoCsv('id,name,status\n1,Synthetic,Open\n',{sourceSystem:'test',allowUnassigned:true,columns:{id:1,name:2,status:3},statusMap:{Open:'New'}}),candidate=plan.candidates[0],saved=leadPayload(candidate),fingerprint=JSON.parse(saved.details).espo.fingerprint;
const event=(type)=>JSON.stringify({event:type,id:candidate.id,fingerprint})+'\n';
test('journal inspection detects a possibly committed write without changing target',async()=>{
 const result=await inspectJournal(event('intent'),plan,{getLead:async()=>saved});assert.equal(result.pendingMatchesTarget,1);assert.equal(result.confirmed,0);
 const absent=await inspectJournal(event('intent'),plan,{getLead:async()=>null});assert.equal(absent.pendingAbsent,1);
 const conflict=await inspectJournal(event('intent'),plan,{getLead:async()=>({details:'{}'})});assert.equal(conflict.pendingConflict,1);
 assert.equal((await inspectJournal(event('intent')+event('confirmed'),plan,{getLead:async()=>{throw Error();}})).confirmed,1);
});
test('journal inspection rejects truncated, reordered or source-mismatched journals',async()=>{
 await assert.rejects(()=>inspectJournal(event('intent').trimEnd(),plan,{}));await assert.rejects(()=>inspectJournal(event('confirmed'),plan,{}));
 await assert.rejects(()=>inspectJournal(event('intent')+event('intent'),plan,{}));
});

test('journal cannot be reused with different status or owner mappings',async()=>{
 const changed=planEspoCsv('id,name,status\n1,Synthetic,Open\n',{sourceSystem:'test',allowUnassigned:true,columns:{id:1,name:2,status:3},statusMap:{Open:'Contacted'}});
 await assert.rejects(()=>inspectJournal(event('intent'),changed,{getLead:async()=>saved}));
});
