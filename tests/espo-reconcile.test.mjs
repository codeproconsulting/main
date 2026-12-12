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

test('private record report omits source values and inventory identifies only self-consistent extra claims',async()=>{
 const [first,second,third]=plan.candidates,extra=planEspoCsv('id,name,status,owner\n4,Synthetic extra,Open,Agent\n',{sourceSystem:'test',columns:{id:1,name:2,status:3,owner:4},statusMap:{Open:'New'},ownerMap:{Agent:'staff'}}).candidates[0];
 const changed={...leadPayload(first),$id:first.id,owner:'other'},extraRecord={...leadPayload(extra),$id:extra.id},bad={...extraRecord,$id:'invalid-claim'};
 const inventory=[changed,extraRecord,bad].sort((a,b)=>a.$id.localeCompare(b.$id)),target={getLead:async id=>id===first.id?changed:id===second.id?{details:'{}'}:null,scanLeadPage:async()=>inventory};
 const result=await reconcileEspoPlan(plan,target,{includeRows:true,inventory:true});assert.deepEqual(result.records.map(row=>row.status),['matched','identity-conflict','missing']);assert.deepEqual(result.records[0].changed,['owner']);assert.deepEqual(result.targetInventory,{scanned:3,claimedExtra:1,invalidClaims:1});assert.equal(result.targetClaims.length,2);assert.ok(!JSON.stringify(result).includes('Synthetic'));assert.ok(!JSON.stringify(result).includes('Agent'));assert.ok(third.id);
});

test('report command is private, read-only, non-overwriting, and rejects repository paths',async()=>{
 const {main}=await import('../scripts/espo-reconcile.mjs'),{mkdtemp,writeFile,readFile,stat,rm}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),path=await import('node:path');const dir=await mkdtemp(path.join(tmpdir(),'espo-reconcile-'));
 try{const file=path.join(dir,'export.csv'),mapping=path.join(dir,'map.json'),report=path.join(dir,'report.json');await writeFile(file,'id,name,status\n1,Synthetic private,Open\n');await writeFile(mapping,JSON.stringify({sourceSystem:'test',allowUnassigned:true,columns:{id:1,name:2,status:3},statusMap:{Open:'New'}}));let calls=0;const factory=()=>({getLead:async()=>{calls++;return null;},scanLeadPage:async()=>[]});const args=['--file',file,'--mapping',mapping,'--report-file',report,'--inventory-target'];const summary=await main(args,{},factory);assert.equal(summary.missing,1);assert.equal(summary.records,undefined);const data=JSON.parse(await readFile(report,'utf8'));assert.equal(data.records[0].ordinal,1);assert.equal(data.records[0].status,'missing');assert.equal(data.targetInventory,undefined);assert.equal(data.summary.targetInventory.scanned,0);assert.doesNotMatch(JSON.stringify(data),/Synthetic private/);assert.equal((await stat(report)).mode&0o777,0o600);await assert.rejects(()=>main(args,{},factory));assert.equal(JSON.parse(await readFile(report,'utf8')).records[0].status,'missing');const failedReport=path.join(dir,'failed.json');await assert.rejects(()=>main(['--file',file,'--mapping',mapping,'--report-file',failedReport],{},()=>({getLead:async()=>{throw Error('unavailable');}})));await assert.rejects(()=>stat(failedReport),error=>error.code==='ENOENT');await assert.rejects(()=>main(['--file',file,'--mapping',mapping,'--report-file','relative.json'],{},factory));const local=path.resolve('tests','forbidden-report.json');await assert.rejects(()=>main(['--file',file,'--mapping',mapping,'--report-file',local],{},factory));assert.ok(calls>=1);
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('read-only reconciliation retries bounded transient failures and keeps results complete',async()=>{
 const counts=new Map(),delays=[];const target={getLead:async id=>{const n=counts.get(id)||0;counts.set(id,n+1);if(n<2){const error=Error('temporary');error.status=503;throw error;}return null;}};
 const result=await reconcileEspoPlan(plan,target,{wait:async ms=>delays.push(ms)});assert.equal(result.missing,3);assert.equal(result.matched,0);assert.deepEqual([...counts.values()],[3,3,3]);assert.equal(delays.length,6);
});
test('reconciliation fails closed after retry exhaustion and does not retry authorization failures',async()=>{
 let attempts=0;await assert.rejects(()=>reconcileEspoPlan({...plan,candidates:[plan.candidates[0]],summary:{...plan.summary,rows:1}},{getLead:async()=>{attempts++;const e=Error('temporary');e.status=429;throw e;}},{wait:async()=>{}}),error=>error.status===429);assert.equal(attempts,3);
 attempts=0;await assert.rejects(()=>reconcileEspoPlan({...plan,candidates:[plan.candidates[0]],summary:{...plan.summary,rows:1}},{getLead:async()=>{attempts++;const e=Error('denied');e.status=403;throw e;}},{wait:async()=>{}}),error=>error.status===403);assert.equal(attempts,1);
});
