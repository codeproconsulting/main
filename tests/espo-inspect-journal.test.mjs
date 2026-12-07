import test from 'node:test';import assert from 'node:assert/strict';import {planEspoCsv} from '../scripts/espo-lead-plan.mjs';import {leadPayload} from '../scripts/espo-lead-import.mjs';import {inspectJournal} from '../scripts/espo-inspect-journal.mjs';
const plan=planEspoCsv('id,name,status\n1,Synthetic,Open\n',{sourceSystem:'test',allowUnassigned:true,columns:{id:1,name:2,status:3},statusMap:{Open:'New'}}),candidate=plan.candidates[0],saved=leadPayload(candidate),fingerprint=JSON.parse(saved.details).espo.fingerprint,owner='00000000-0000-4000-8000-000000000000';
const run=JSON.stringify({event:'run',sourceSystem:'test',owner})+'\n',event=type=>JSON.stringify({event:type,id:candidate.id,fingerprint})+'\n';
const target=lead=>({getLead:async()=>lead,getLock:async key=>({key,owner})});
test('journal inspection identifies matching target and owned locks without leaking identities',async()=>{
 const result=await inspectJournal(run+event('begin')+event('intent'),plan,target(saved));assert.equal(result.pendingMatchesTarget,1);assert.equal(result.pendingPhase,'intent');assert.equal(result.importLock,'this-run');assert.equal(result.leadLock,'this-run');assert.equal(result.staffLock,'this-run');assert.ok(!JSON.stringify(result).includes(owner));
 const absent=await inspectJournal(run+event('begin'),plan,target(null));assert.equal(absent.pendingAbsent,1);assert.equal(absent.pendingPhase,'begin');
 const conflict=await inspectJournal(run+event('begin')+event('intent'),plan,{getLead:async()=>({details:'{}'}),getLock:async key=>({key,owner:'other'})});assert.equal(conflict.pendingConflict,1);assert.equal(conflict.staffLock,'other');
 assert.equal((await inspectJournal(run+event('begin')+event('intent')+event('confirmed')+event('finished'),plan,{getLock:async()=>null})).confirmed,1);
});
test('journal inspection rejects truncation, reordered events and changed mappings',async()=>{
 await assert.rejects(()=>inspectJournal((run+event('begin')).trimEnd(),plan,{}));await assert.rejects(()=>inspectJournal(run+event('confirmed'),plan,{}));await assert.rejects(()=>inspectJournal(run+event('begin')+event('begin'),plan,{}));
 const changed=planEspoCsv('id,name,status\n1,Synthetic,Open\n',{sourceSystem:'test',allowUnassigned:true,columns:{id:1,name:2,status:3},statusMap:{Open:'Contacted'}});await assert.rejects(()=>inspectJournal(run+event('begin'),changed,target(saved)));
});
