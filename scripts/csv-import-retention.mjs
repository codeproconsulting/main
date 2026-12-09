import {constants} from 'node:fs';
import {open,unlink} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {loadCsvJob,csvJobProgress} from './csv-import-jobs.mjs';
import {inspectCsvJob} from './csv-import-inspection.mjs';
import {reconcileEspoPlan} from './espo-reconcile.mjs';
import {readBounded} from './espo-lead-review.mjs';
async function syncDir(path){const d=await open(path,constants.O_RDONLY);try{await d.sync();}finally{await d.close();}}
async function exclusive(path,value){const f=await open(path,constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600);try{await f.writeFile(JSON.stringify(value));await f.sync();}finally{await f.close();}}
// Retains audit and progress; an interrupted purge retains locks for supervised recovery.
export async function retireCompletedCsvJob(root,id,actor,target,revalidate){
 const first=await loadCsvJob(root,id);if(first.manifest.actor!==actor)throw Error('Only the job owner can retire it');
 const global=await open(join(root,'worker.lock'),constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600),dir=join(root,id),owner=randomUUID(),lockData=JSON.stringify({kind:'csv-retention',id,owner});let operation,release=true;
 try{
  await global.writeFile(lockData);await global.sync();await syncDir(root);operation=await open(join(dir,'operation.lock'),constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600);await operation.writeFile(lockData);await operation.sync();await syncDir(dir);
  const status=await csvJobProgress(root,id);if(status.phase!=='complete')throw Error('Only a complete job can be retired');
  const job=await loadCsvJob(root,id);if(job.manifest.actor!==actor)throw Error('Job owner changed');const inspection=await inspectCsvJob(root,id,target),summary=await reconcileEspoPlan(job.plan,target);
  if(inspection.pending||inspection.importLock!=='absent'||inspection.journalLock||summary.matched!==summary.rows||summary.missing||summary.identityConflict||summary.ownerChanged||summary.stageChanged||summary.otherChanges)throw Error('Job needs reconciliation before retirement');
  const checked=await loadCsvJob(root,id);if(checked.manifest.actor!==actor||checked.manifest.sourceHash!==job.manifest.sourceHash||checked.manifest.mappingHash!==job.manifest.mappingHash)throw Error('Job inputs changed');
  if(typeof revalidate!=='function'||!await revalidate())throw Error('Administrator access changed');const journal=await readBounded(join(dir,'journal.jsonl'),16*1024*1024),intent={version:1,id,actor,owner,rows:summary.rows,sourceHash:job.manifest.sourceHash,mappingHash:job.manifest.mappingHash,journalHash:createHash('sha256').update(journal).digest('hex'),checkedAt:new Date().toISOString(),matched:summary.matched};
  await exclusive(join(dir,'retention-intent.json'),intent);release=false;await syncDir(dir);
  await unlink(join(dir,'source.csv'));await unlink(join(dir,'mapping.json'));await syncDir(dir);
  await exclusive(join(dir,'retention-complete.json'),{version:1,id,sourceHash:intent.sourceHash,mappingHash:intent.mappingHash});await syncDir(dir);release=true;
  return {id,phase:'archived',rows:summary.rows};
 }finally{if(operation){await operation.close();if(release)await unlink(join(dir,'operation.lock'));}await global.close();if(release){await unlink(join(root,'worker.lock'));await syncDir(root);}}
}

const digest=value=>createHash('sha256').update(value).digest('hex');
async function json(path){return JSON.parse((await readBounded(path,8192)).toString('utf8'));}
// These checks cannot prove a process or delayed request has stopped.
export async function inspectRetention(root,id){
 const status=await csvJobProgress(root,id);if(status.phase!=='retention-pending')throw Error('No interrupted retention');const dir=join(root,id),[intent,manifest,worker,operation,journal,progress]=await Promise.all([json(join(dir,'retention-intent.json')),json(join(dir,'manifest.json')),json(join(root,'worker.lock')).catch(()=>null),json(join(dir,'operation.lock')).catch(()=>null),readBounded(join(dir,'journal.jsonl'),16*1024*1024),readBounded(join(dir,'progress.jsonl'),2*1024*1024)]);
 const validHash=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value),validOwner=value=>typeof value==='string'&&/^[a-f0-9-]{36}$/i.test(value);
 if(intent.version!==1||intent.id!==id||!validOwner(intent.owner)||typeof intent.actor!=='string'||intent.actor!==manifest.actor||manifest.id!==id||intent.rows!==manifest.rows||!Number.isSafeInteger(intent.rows)||intent.rows<1||intent.matched!==intent.rows||!validHash(intent.sourceHash)||!validHash(intent.mappingHash)||!validHash(intent.journalHash)||intent.sourceHash!==manifest.sourceHash||intent.mappingHash!==manifest.mappingHash||digest(journal)!==intent.journalHash)throw Error('Retention evidence is invalid');
 const lines=progress.toString('utf8').split('\n');if(lines.pop()!==''||!lines.length||JSON.parse(lines.at(-1)).phase!=='complete')throw Error('Job completion evidence is invalid');
 const owned=lock=>lock?.kind==='csv-retention'&&lock.id===id&&lock.owner===intent.owner;
 async function fileState(name,expected,limit){try{return digest(await readBounded(join(dir,name),limit))===expected?'matching':'mismatch';}catch(error){if(error?.code==='ENOENT')return 'missing';throw error;}}
 const [source,mapping]=await Promise.all([fileState('source.csv',intent.sourceHash,20*1024*1024),fileState('mapping.json',intent.mappingHash,65536)]);
 return {actor:intent.actor,id,rows:intent.rows,source,mapping,workerLockOwned:owned(worker),operationLockOwned:owned(operation),journalMatches:true};
}
// Operator attestation is required; lock ownership alone cannot prove quiescence.
export async function recoverRetention(root,id,actor,confirmed,revalidate){
 if(confirmed!==true)throw Error('Operator confirmation required');const initial=await inspectRetention(root,id);if(initial.actor!==actor)throw Error('Only the job owner can recover retention');
 const dir=join(root,id),guard=await open(join(dir,'retention-recovery.lock'),constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600);let release=true;
 try{const evidence=await inspectRetention(root,id);if(evidence.actor!==actor||!evidence.workerLockOwned||!evidence.operationLockOwned||evidence.source==='mismatch'||evidence.mapping==='mismatch')throw Error('Retention needs manual inspection');if(typeof revalidate!=='function'||!await revalidate())throw Error('Administrator access changed');
  const intent=await json(join(dir,'retention-intent.json'));await exclusive(join(dir,'retention-recovery.json'),{version:1,id,actor,owner:intent.owner,at:new Date().toISOString(),source:evidence.source,mapping:evidence.mapping,operatorConfirmedQuiescence:true});release=false;await syncDir(dir);
  if(evidence.source==='matching')await unlink(join(dir,'source.csv'));if(evidence.mapping==='matching')await unlink(join(dir,'mapping.json'));await syncDir(dir);
  await exclusive(join(dir,'retention-complete.json'),{version:1,id,sourceHash:intent.sourceHash,mappingHash:intent.mappingHash});await syncDir(dir);
  const [worker,operation]=await Promise.all([json(join(root,'worker.lock')),json(join(dir,'operation.lock'))]);if(worker.kind!=='csv-retention'||operation.kind!=='csv-retention'||worker.id!==id||operation.id!==id||worker.owner!==intent.owner||operation.owner!==intent.owner)throw Error('Lock ownership changed');
  await unlink(join(dir,'operation.lock'));await unlink(join(root,'worker.lock'));await syncDir(root);release=true;return {id,phase:'archived',rows:evidence.rows};
 }finally{await guard.close();if(release)await unlink(join(dir,'retention-recovery.lock'));}
}
