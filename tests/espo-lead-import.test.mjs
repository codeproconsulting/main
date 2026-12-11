import test from 'node:test';
import assert from 'node:assert/strict';
import {planEspoCsv} from '../scripts/espo-lead-plan.mjs';
import {importEspoPlan,leadPayload} from '../scripts/espo-lead-import.mjs';
const csv='id,name,status,owner,email,extra\nA,Synthetic,Open,Agent,a@example.invalid,private source\nB,Synthetic two,Open,Agent,b@example.invalid,extra\n';
const journal=()=>({owner:'00000000-0000-4000-8000-000000000000',assertClear:async()=>{},begin:async()=>{},intent:async()=>{},confirm:async()=>{},finish:async()=>{}});
const mapping={sourceSystem:'test',columns:{id:1,name:2,status:3,owner:4,email:5},statusMap:{Open:'New'},ownerMap:{Agent:'staff'}};
function target(){const docs=new Map();return {docs,lockFor:()=>({acquire:async()=>{},release:async()=>{}}),getLead:async id=>docs.get(id),getStaff:async()=>({active:true,role:'counselor'}),findContacts:async()=>[],createLead:async(id,payload)=>docs.set(id,payload)};}
test('dry run is read-only, create-only import preserves provenance and rerun never overwrites',async()=>{
 const plan=planEspoCsv(csv,mapping),store=target();assert.equal((await importEspoPlan(plan,store)).ready,2);assert.equal(store.docs.size,0);
 assert.equal((await importEspoPlan(plan,store,{apply:true,journal:journal()})).created,2);const first=store.docs.get(plan.candidates[0].id);assert.equal(JSON.parse(first.details).espo.raw.row[5],'private source');first.stage='Contacted';
 const rerun=await importEspoPlan(plan,store,{apply:true,journal:journal()});assert.equal(rerun.existing,2);assert.equal(rerun.created,0);assert.equal(first.stage,'Contacted');
});
test('preflight conflicts or uncertain writes stop creation without retry',async()=>{
 const plan=planEspoCsv(csv,mapping),store=target();store.findContacts=async()=>[{$id:'external'}];
 assert.equal((await importEspoPlan(plan,store,{apply:true,journal:journal()})).conflicts,2);assert.equal(store.docs.size,0);
 store.findContacts=async()=>[];let calls=0;store.createLead=async()=>{calls++;throw new Error('unknown outcome');};
 const outcome=await importEspoPlan(plan,store,{apply:true,journal:journal()});assert.equal(outcome.uncertain,1);assert.equal(calls,1);
});

test('source duplicates remain separate and uncertain journal entries stop retries',async()=>{
 const source='id,name,status,owner,email\nA,One,Open,Agent,same@example.invalid\nB,Two,Open,Agent,same@example.invalid\n';
 const plan=planEspoCsv(source,mapping),store=target();
 store.findContacts=async(field,key)=>[...store.docs].filter(([,value])=>value[field]===key).map(([id,value])=>({$id:id,...value}));
 let pending=false;const log={owner:'00000000-0000-4000-8000-000000000000',begin:async()=>{},finish:async()=>{},assertClear:async()=>{if(pending)throw Error('pending');},intent:async()=>{pending=true;},confirm:async()=>{pending=false;}};
 const imported=await importEspoPlan(plan,store,{apply:true,journal:log});assert.equal(imported.created,2);assert.equal(store.docs.size,2);
 pending=true;await assert.rejects(()=>importEspoPlan(plan,store,{apply:true,journal:log}));
});
test('coordinated import releases only after fully confirmed writes',async()=>{
 const {coordinatedImport}=await import('../scripts/espo-lead-import.mjs');const plan=planEspoCsv(csv,mapping),store=target();let acquired=0,released=0;
 const lock={acquire:async()=>{acquired++;},release:async()=>{released++;}};
 const complete=await coordinatedImport(plan,store,journal(),lock);assert.equal(complete.created,2);assert.equal(acquired,1);assert.equal(released,1);
 const unsafe=target();unsafe.createLead=async()=>{throw Error('uncertain');};
 const stopped=await coordinatedImport(plan,unsafe,journal(),lock);assert.equal(stopped.uncertain,1);assert.equal(acquired,2);assert.equal(released,1);
});
test('preflight uses bounded concurrency and waits for all reads before writes',async()=>{
 const rows=Array.from({length:20},(_,i)=>`${i},Synthetic ${i},Open,Agent`).join('\n');
 const plan=planEspoCsv(`id,name,status,owner\n${rows}\n`,{...mapping,columns:{id:1,name:2,status:3,owner:4}}),store=target();let active=0,max=0,checked=0;
 store.getLead=async()=>{active++;max=Math.max(max,active);await new Promise(resolve=>setTimeout(resolve,2));active--;checked++;return null;};
 store.createLead=async()=>{assert.ok(checked>=20);};
 const result=await importEspoPlan(plan,store,{apply:true,journal:journal()});assert.equal(result.created,20);assert.ok(max>1&&max<=6);
});
test('uncertain staff lock acquisition retains the lead lock and prevents writes',async()=>{
 const plan=planEspoCsv(csv,mapping),store=target(),events=[];
 store.lockFor=key=>({acquire:async()=>{events.push(`acquire:${key}`);if(key==='staff:access')throw Error('unknown lock outcome');},release:async()=>{events.push(`release:${key}`);}});
 await assert.rejects(()=>importEspoPlan(plan,store,{apply:true,journal:journal()}));assert.equal(store.docs.size,0);assert.equal(events.some(value=>value.startsWith('release:')),false);
});
test('definitive busy lock can retry safely; exhausted conflict releases owned locks and stops',async()=>{
 const one=planEspoCsv('id,name,status,owner\n1,Synthetic,Open,Agent\n',{...mapping,columns:{id:1,name:2,status:3,owner:4}}),store=target();let attempts=0,releases=0;
 store.lockFor=key=>({acquire:async()=>{if(key==='staff:access'&&attempts++<2){const error=Error('busy');error.status=409;throw error;}},release:async()=>{releases++;}});
 const first=await importEspoPlan(one,store,{apply:true,journal:journal()});assert.equal(first.created,1);assert.equal(attempts,3);assert.equal(releases,2);
 const empty=target();let calls=0,leadReleased=0;empty.lockFor=key=>({acquire:async()=>{if(key==='staff:access'){calls++;const error=Error('busy');error.status=409;throw error;}},release:async()=>{if(key.startsWith('lead:'))leadReleased++;}});
 const busy=await importEspoPlan(one,empty,{apply:true,journal:journal()});assert.equal(busy.busy,1);assert.equal(empty.docs.size,0);assert.equal(calls,5);assert.equal(leadReleased,1);
});
test('an exhausted definitive busy conflict releases the import lock for a safe rerun',async()=>{
 const {coordinatedImport}=await import('../scripts/espo-lead-import.mjs'),one=planEspoCsv('id,name,status,owner\n1,Synthetic,Open,Agent\n',{...mapping,columns:{id:1,name:2,status:3,owner:4}}),store=target();let globalReleased=0;
 store.lockFor=()=>({acquire:async()=>{const error=Error('busy');error.status=409;throw error;},release:async()=>{throw Error('not owned');}});
 const result=await coordinatedImport(one,store,journal(),{acquire:async()=>{},release:async()=>{globalReleased++;}});assert.equal(result.busy,1);assert.equal(globalReleased,1);assert.equal(store.docs.size,0);
});
test('progress contains aggregate counts only and excludes unconfirmed writes',async()=>{
 const plan=planEspoCsv(csv,mapping),store=target(),progress=[];store.createLead=async()=>{throw Error('lost acknowledgement');};
 const result=await importEspoPlan(plan,store,{apply:true,journal:journal(),onProgress:value=>progress.push(value)});
 assert.equal(result.uncertain,1);const last=progress.at(-1);assert.equal(last.phase,'import');assert.equal(last.processed,0);assert.equal(last.created,0);assert.equal(last.uncertain,1);assert.ok(!JSON.stringify(progress).includes('Synthetic'));assert.ok(!JSON.stringify(progress).includes('example.invalid'));
});
test('owner and contact checks can run concurrently without weakening preflight',async()=>{
 const data='id,name,status,owner,email,phone\nA,Synthetic,Open,Agent,a@example.invalid,+441234567890\n';
 const config={sourceSystem:'test',columns:{id:1,name:2,status:3,owner:4,email:5,phone:6},statusMap:{Open:'New'},ownerMap:{Agent:'staff'}};
 const plan=planEspoCsv(data,config),store=target();let active=0,max=0;
 async function delay(value){active++;max=Math.max(max,active);await new Promise(resolve=>setTimeout(resolve,5));active--;return value;}
 store.getStaff=()=>delay({active:true,role:'counselor'});store.findContacts=()=>delay([]);
 const result=await importEspoPlan(plan,store);assert.equal(result.ready,1);assert.equal(max,3);assert.equal(store.docs.size,0);
});
test('bounded target scan detects legacy unindexed contacts and rejects unsafe pagination',async()=>{
 const {snapshotTarget}=await import('../scripts/espo-lead-import.mjs');let scans=0,staffReads=0;
 const snapshot=await snapshotTarget({scanLeadPage:async()=>{scans++;return [{$id:'existing',email:' Legacy@Example.invalid ',phone:'+44 123 456 7890',details:'{}'}];},getStaff:async()=>{staffReads++;return {active:true,role:'counselor'};}});
 assert.equal((await snapshot.findContacts('emailKey','legacy@example.invalid')).length,1);assert.equal((await snapshot.findContacts('phoneKey','441234567890')).length,1);
 await Promise.all([snapshot.getStaff('staff'),snapshot.getStaff('staff')]);assert.equal(staffReads,1);assert.equal(scans,1);
 await assert.rejects(()=>snapshotTarget({scanLeadPage:async()=>Array(101).fill({$id:'duplicate'}),getStaff:async()=>null}));
});
test('target scan pages through all records and fails closed on repeated cursors',async()=>{
 const {snapshotTarget}=await import('../scripts/espo-lead-import.mjs');const docs=Array.from({length:205},(_,i)=>({$id:`id${String(i).padStart(3,'0')}`,email:`synthetic${i}@example.invalid`,details:'{}'}));let calls=0;
 const snapshot=await snapshotTarget({scanLeadPage:async cursor=>{calls++;return docs.filter(doc=>doc.$id>cursor).slice(0,100);},getStaff:async()=>null});
 assert.equal(calls,3);assert.equal((await snapshot.findContacts('emailKey','synthetic204@example.invalid')).length,1);
 await assert.rejects(()=>snapshotTarget({scanLeadPage:async()=>docs.slice(0,100),getStaff:async()=>null}));
});

test('cooperative pause finishes the current item and releases all locks',async()=>{const {coordinatedImport}=await import('../scripts/espo-lead-import.mjs'),plan=planEspoCsv(csv,mapping),store=target(),events=[];let requested=false,pending=false;store.lockFor=key=>({acquire:async()=>events.push('acquire:'+key),release:async()=>events.push('release:'+key)});const create=store.createLead;store.createLead=async(id,data)=>{await create(id,data);requested=true;};const log={...journal(),begin:async()=>{pending=true;},finish:async()=>{pending=false;}},lock={acquire:async()=>events.push('acquire:import'),release:async()=>events.push('release:import')},progress=[];const result=await coordinatedImport(plan,store,log,lock,{shouldPause:async()=>requested,onProgress:value=>progress.push(value)});assert.equal(result.paused,true);assert.equal(result.created,1);assert.equal(store.docs.size,1);assert.equal(pending,false);assert.ok(events.includes('release:staff:access'));assert.ok(events.some(value=>value.startsWith('release:lead:')));assert.equal(events.at(-1),'release:import');assert.equal(progress.at(-1).phase,'paused');});

test('legacy assignment dates remain unknown rather than being inferred from import time',()=>{const plan=planEspoCsv(csv,mapping),payload=leadPayload(plan.candidates[0]);assert.equal(payload.owner,'staff');assert.equal(Object.hasOwn(payload,'assignedAt'),false);});
