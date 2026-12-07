import test from 'node:test';import assert from 'node:assert/strict';
import {planEspoCsv} from '../scripts/espo-lead-plan.mjs';import {leadPayload} from '../scripts/espo-lead-import.mjs';import {reconcileEspoPlan} from '../scripts/espo-reconcile.mjs';
const plan=planEspoCsv('id,name,status,owner\n1,Synthetic one,Open,Agent\n2,Synthetic two,Open,Agent\n3,Synthetic three,Open,Agent\n',{sourceSystem:'test',columns:{id:1,name:2,status:3,owner:4},statusMap:{Open:'New'},ownerMap:{Agent:'staff'}});
test('reconciliation distinguishes missing, unrelated identities and changed imported records without updates',async()=>{
 const [first,second,third]=plan.candidates,stored=leadPayload(first);stored.owner='different';stored.stage='Contacted';stored.name='Updated';
 const target={getLead:async id=>id===first.id?stored:id===second.id?{details:'{}'}:null};
 assert.deepEqual(await reconcileEspoPlan(plan,target),{rows:3,matched:1,missing:1,identityConflict:1,ownerChanged:1,stageChanged:1,otherChanges:1});
 assert.equal(stored.name,'Updated');assert.ok(third.id);
});
test('reconciliation stops on incomplete plan or failed target reads',async()=>{
 await assert.rejects(()=>reconcileEspoPlan({...plan,summary:{...plan.summary,blocked:1}},{getLead:async()=>null}));
 await assert.rejects(()=>reconcileEspoPlan(plan,{getLead:async()=>{throw Error('offline');}}));
});

test('reconciliation identifies altered stored provenance as an identity conflict',async()=>{
 const candidate=plan.candidates[0],stored=leadPayload(candidate),details=JSON.parse(stored.details);details.espo.raw.row[1]='altered';stored.details=JSON.stringify(details);
 const result=await reconcileEspoPlan(plan,{getLead:async id=>id===candidate.id?stored:null});assert.equal(result.identityConflict,1);assert.equal(result.missing,2);
});
