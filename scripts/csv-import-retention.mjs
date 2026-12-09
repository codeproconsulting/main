import {constants} from 'node:fs';
import {open,unlink} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {loadCsvJob,csvJobProgress} from './csv-import-jobs.mjs';
import {inspectCsvJob} from './csv-import-inspection.mjs';
import {reconcileEspoPlan} from './espo-reconcile.mjs';
import {readBounded} from './espo-lead-review.mjs';
async function syncDir(path){const d=await open(path,constants.O_RDONLY);try{await d.sync();}finally{await d.close();}}
async function exclusive(path,value){const f=await open(path,constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600);try{await f.writeFile(JSON.stringify(value));await f.sync();}finally{await f.close();}}
// Retains audit and progress; an interrupted purge retains locks for supervised recovery.
export async function retireCompletedCsvJob(root,id,actor,target,revalidate){
 const first=await loadCsvJob(root,id);if(first.manifest.actor!==actor)throw Error('Only the job owner can retire it');
 const global=await open(join(root,'worker.lock'),constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600),dir=join(root,id);let operation,release=true;
 try{
  await global.sync();await syncDir(root);operation=await open(join(dir,'operation.lock'),constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600);
  const status=await csvJobProgress(root,id);if(status.phase!=='complete')throw Error('Only a complete job can be retired');
  const job=await loadCsvJob(root,id);if(job.manifest.actor!==actor)throw Error('Job owner changed');const inspection=await inspectCsvJob(root,id,target),summary=await reconcileEspoPlan(job.plan,target);
  if(inspection.pending||inspection.importLock!=='absent'||inspection.journalLock||summary.matched!==summary.rows||summary.missing||summary.identityConflict||summary.ownerChanged||summary.stageChanged||summary.otherChanges)throw Error('Job needs reconciliation before retirement');
  const checked=await loadCsvJob(root,id);if(checked.manifest.actor!==actor||checked.manifest.sourceHash!==job.manifest.sourceHash||checked.manifest.mappingHash!==job.manifest.mappingHash)throw Error('Job inputs changed');
  if(typeof revalidate!=='function'||!await revalidate())throw Error('Administrator access changed');const journal=await readBounded(join(dir,'journal.jsonl'),16*1024*1024),intent={version:1,id,actor,rows:summary.rows,sourceHash:job.manifest.sourceHash,mappingHash:job.manifest.mappingHash,journalHash:createHash('sha256').update(journal).digest('hex'),checkedAt:new Date().toISOString(),matched:summary.matched};
  await exclusive(join(dir,'retention-intent.json'),intent);release=false;await syncDir(dir);
  await unlink(join(dir,'source.csv'));await unlink(join(dir,'mapping.json'));await syncDir(dir);
  await exclusive(join(dir,'retention-complete.json'),{version:1,id,sourceHash:intent.sourceHash,mappingHash:intent.mappingHash});await syncDir(dir);release=true;
  return {id,phase:'archived',rows:summary.rows};
 }finally{if(operation){await operation.close();if(release)await unlink(join(dir,'operation.lock'));}await global.close();if(release){await unlink(join(root,'worker.lock'));await syncDir(root);}}
}
