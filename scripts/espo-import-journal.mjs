import {open,unlink} from 'node:fs/promises';
import {constants} from 'node:fs';

// An uncertain import retains its exclusive lock; recovery requires an operator.
export async function createImportJournal(path){
 const lockPath=`${path}.lock`;
 const lock=await open(lockPath,constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600);
 let file;
 try{file=await open(path,constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600);}
 catch(error){await lock.close();await unlink(lockPath);throw error;}
 let pending=null,closed=false;
 async function append(event,id,fingerprint){
  if(closed||!/^es[a-f0-9]{34}$/.test(id)||!/^[a-f0-9]{64}$/.test(fingerprint))throw new Error('Invalid journal event');
  await file.writeFile(`${JSON.stringify({event,id,fingerprint})}\n`);await file.sync();
 }
 return {
  async assertClear(){if(closed||pending)throw new Error('Import needs reconciliation');},
  async intent(id,fingerprint){if(pending)throw new Error('Import needs reconciliation');pending={id,fingerprint};await append('intent',id,fingerprint);},
  async confirm(id,fingerprint){if(!pending||pending.id!==id||pending.fingerprint!==fingerprint)throw new Error('Invalid journal confirmation');await append('confirmed',id,fingerprint);pending=null;},
  async close(){if(closed)return;closed=true;await file.close();await lock.close();if(!pending)await unlink(lockPath);},
 };
}
