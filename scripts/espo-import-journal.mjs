import {open,unlink} from 'node:fs/promises';
import {constants} from 'node:fs';
import {randomUUID} from 'node:crypto';

// An uncertain import retains its exclusive lock; recovery requires an operator.
export async function createImportJournal(path,sourceSystem,context){
 if(context!==undefined&&(typeof context!=='string'||!/^[a-f0-9]{64}$/.test(context)))throw Error('Invalid catch-up binding');
 if(typeof sourceSystem!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(sourceSystem))throw new Error('Invalid source identity');
 const lockPath=`${path}.lock`,owner=randomUUID();
 const lock=await open(lockPath,constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600);
 let file;
 try{file=await open(path,constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600);}
 catch(error){await lock.close();await unlink(lockPath);throw error;}
 let pending=null,closed=false;
 async function write(value){if(closed)throw new Error('Journal closed');await file.writeFile(`${JSON.stringify(value)}\n`);await file.sync();}
 try{await write({event:'run',sourceSystem,owner,...(context&&{context})});}catch(error){await file.close();await lock.close();throw error;}
 async function append(event,id,fingerprint,proof){
  if(!/^es[a-f0-9]{34}$/.test(id)||!/^[a-f0-9]{64}$/.test(fingerprint))throw new Error('Invalid journal event');
  if(event==='begin' && context){
   if(proof?.context!==context||!['update','create'].includes(proof.action)||
     ![proof.before,proof.after].every(x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x))||proof.before===proof.after)
     throw Error('Invalid catch-up proof');
   const {action,before,after}=proof;
   return write({event,id,fingerprint,proof:{context,action,before,after}});
  }
  if(proof!==undefined)throw Error('Unexpected proof');
  await write({event,id,fingerprint});
 }
 function match(id,fingerprint){return pending&&pending.id===id&&pending.fingerprint===fingerprint;}
 return {
  owner,
  async assertClear(){if(closed||pending)throw new Error('Import needs reconciliation');},
  async begin(id,fingerprint,proof){if(pending)throw new Error('Import needs reconciliation');pending={id,fingerprint,stage:'begin'};await append('begin',id,fingerprint,proof);},
  async intent(id,fingerprint){if(!match(id,fingerprint)||pending.stage!=='begin')throw new Error('Invalid journal intent');pending.stage='intent';await append('intent',id,fingerprint);},
  async confirm(id,fingerprint){if(!match(id,fingerprint)||pending.stage!=='intent')throw new Error('Invalid journal confirmation');await append('confirmed',id,fingerprint);pending.stage='confirmed';},
  async finish(id,fingerprint){if(!match(id,fingerprint)||pending.stage==='intent')throw new Error('Invalid journal completion');await append('finished',id,fingerprint);pending=null;},
  async close(){if(closed)return;closed=true;await file.close();await lock.close();if(!pending)await unlink(lockPath);},
 };
}
