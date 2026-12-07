import test from 'node:test';import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,stat} from 'node:fs/promises';import {tmpdir} from 'node:os';import path from 'node:path';
import {createImportJournal} from '../scripts/espo-import-journal.mjs';
const id='es'+'a'.repeat(34),fingerprint='b'.repeat(64);
test('journal records durable intent and confirmation and refuses reuse',async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'espo-journal-'));const name=path.join(dir,'journal');
 try{const j=await createImportJournal(name,'test');await j.begin(id,fingerprint);await j.intent(id,fingerprint);await j.confirm(id,fingerprint);await j.finish(id,fingerprint);await j.close();assert.match(await readFile(name,'utf8'),/confirmed/);assert.equal((await stat(name)).mode&0o077,0);await assert.rejects(()=>createImportJournal(name,'test'));}finally{await rm(dir,{recursive:true,force:true});}
});
test('an unconfirmed intent retains its exclusive lock',async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'espo-journal-'));const name=path.join(dir,'journal');
 try{const j=await createImportJournal(name,'test');await j.begin(id,fingerprint);await j.intent(id,fingerprint);await j.close();await stat(name+'.lock');await assert.rejects(()=>createImportJournal(name,'test'));}finally{await rm(dir,{recursive:true,force:true});}
});
