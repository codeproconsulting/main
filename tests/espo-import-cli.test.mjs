import test from 'node:test';import assert from 'node:assert/strict';import {mkdtemp,writeFile,rm} from 'node:fs/promises';import path from 'node:path';import {tmpdir} from 'node:os';import {main} from '../scripts/espo-import.mjs';
test('import command defaults to read-only and requires explicit enablement and durable journal',async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'espo-cli-'));try{
  const file=path.join(dir,'lead.csv'),mapping=path.join(dir,'mapping.json'),journal=path.join(dir,'journal');
  await writeFile(file,'id,name,status\n1,Synthetic,Open\n');await writeFile(mapping,JSON.stringify({sourceSystem:'test',allowUnassigned:true,columns:{id:1,name:2,status:3},statusMap:{Open:'New'}}));
  const docs=new Map();let locks=0;const factory=()=>({lockFor:()=>({acquire:async()=>{},release:async()=>{}}),getLead:async id=>docs.get(id),getStaff:async()=>null,findContacts:async()=>[],createLead:async(id,data)=>docs.set(id,data),importLock:()=>({acquire:async()=>{locks++;},release:async()=>{locks--;}})});
  const args=['--file',file,'--mapping',mapping];assert.equal((await main(args,{},factory)).ready,1);assert.equal(docs.size,0);
  await assert.rejects(()=>main([...args,'--apply','--journal',journal],{},factory));assert.equal(docs.size,0);
  const result=await main([...args,'--apply','--journal',journal],{CRM_ESPO_IMPORT_ENABLED:'true'},factory);assert.equal(result.created,1);assert.equal(docs.size,1);assert.equal(locks,0);
 }finally{await rm(dir,{recursive:true,force:true});}
});
