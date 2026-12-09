import {lstat} from 'node:fs/promises';
import {join} from 'node:path';
import {loadCsvJob} from './csv-import-jobs.mjs';
import {readBounded} from './espo-lead-review.mjs';
import {inspectJournal} from './espo-inspect-journal.mjs';

// Read-only evidence; local and target locks do not prove worker liveness.
export async function inspectCsvJob(root,id,target){
 const {plan}=await loadCsvJob(root,id),journal=await readBounded(join(root,id,'journal.jsonl'),16*1024*1024);
 async function present(path){try{await lstat(path);return true;}catch(error){if(error?.code==='ENOENT')return false;throw error;}}
 const [inspection,workerLock,journalLock,operationLock]=await Promise.all([inspectJournal(new TextDecoder('utf-8',{fatal:true}).decode(journal),plan,target),present(join(root,'worker.lock')),present(join(root,id,'journal.jsonl.lock')),present(join(root,id,'operation.lock'))]);
 const eligible=inspection.pending===1&&inspection.importLock==='this-run'&&inspection.leadLock!=='other'&&inspection.staffLock!=='other'&&!inspection.pendingConflict;const proposedRecovery=eligible&&inspection.pendingPhase==='confirmed'&&inspection.pendingMatchesTarget===1?'confirmed-matching':eligible&&['begin','intent'].includes(inspection.pendingPhase)&&inspection.pendingMatchesTarget+inspection.pendingAbsent===1?(inspection.pendingMatchesTarget?'unconfirmed-matching':'unconfirmed-absent'):'manual-review';
 return {...inspection,workerLock,journalLock,operationLock,proposedRecovery};
}
