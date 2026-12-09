import {constants,openSync,writeFileSync,fsyncSync,closeSync} from 'node:fs';
import {lstat,open,readdir,unlink} from 'node:fs/promises';
import {join} from 'node:path';
import {loadCsvJob,loadCsvJobRequest} from './csv-import-jobs.mjs';
import {createImportJournal} from './espo-import-journal.mjs';
import {coordinatedImport} from './espo-lead-import.mjs';

function eligible(staff,id){return staff?.$id===id&&staff.active===true&&!staff.revocationPending&&['owner','admin'].includes(staff.role);}
// Run exactly once; ambiguous or interrupted jobs retain the global lock for operator reconciliation.
export async function runCsvJob(root,id,{enabled,target}){
 if(enabled!==true)throw Error('CSV job execution is disabled');
 const {manifest,plan}=await loadCsvJob(root,id);await loadCsvJobRequest(root,id,manifest);
 if(!target||typeof target.getStaff!=='function'||typeof target.importLock!=='function')throw Error('Target unavailable');
 const lockPath=join(root,'worker.lock'),lock=await open(lockPath,constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600);let release=false,log;
 try{
  await lock.sync();const directory=await open(root,constants.O_RDONLY);try{await directory.sync();}finally{await directory.close();}
  try{log=openSync(join(root,id,'progress.jsonl'),constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600);}
  catch(error){release=true;throw error;}
  function append(value){writeFileSync(log,JSON.stringify(value)+'\n');fsyncSync(log);}
  append({phase:'starting',total:manifest.rows,at:new Date().toISOString()});
  if(!eligible(await target.getStaff(manifest.actor),manifest.actor)){append({phase:'access-revoked',at:new Date().toISOString()});release=true;return {status:'access-revoked'};}
  const journal=await createImportJournal(join(root,id,'journal.jsonl'),plan.candidates[0].source.system);let failedProgress=false,result;const guardedTarget=Object.create(target);guardedTarget.createLead=async(...args)=>{if(!eligible(await target.getStaff(manifest.actor),manifest.actor))throw Error('Administrator access changed');return target.createLead(...args);};
  try{
   result=await coordinatedImport(plan,guardedTarget,journal,target.importLock(plan.candidates[0].source.system,journal.owner),{
    onProgress:progress=>{try{append({...progress,at:new Date().toISOString()});}catch{failedProgress=true;}},
    shouldPause:async()=>failedProgress||!eligible(await target.getStaff(manifest.actor),manifest.actor),
   });
  }finally{await journal.close();}
  if(failedProgress)throw Error('Job progress requires reconciliation');
  const status=result.uncertain?'uncertain':result.conflicts?'conflict':result.busy?'busy':result.paused?'paused':'complete';
  append({phase:status,...(status==='complete'?{processed:result.rows}:{}),rows:result.rows,created:result.created,existing:result.existing,conflicts:result.conflicts,uncertain:result.uncertain,busy:result.busy,at:new Date().toISOString()});
  release=!result.uncertain&&!result.conflicts;return {status,rows:result.rows,created:result.created,existing:result.existing,conflicts:result.conflicts,uncertain:result.uncertain,busy:result.busy};
 }finally{if(log!==undefined)closeSync(log);await lock.close();if(release)await unlink(lockPath);}
}

// A scheduler may call this once per cycle; never retry a job with a progress file.
export async function runNextCsvJob(root,options){
 if(options.enabled!==true)throw Error('CSV job execution is disabled');
 try{await lstat(join(root,'worker.lock'));throw Error('Worker needs reconciliation');}catch(error){if(error?.code!=='ENOENT')throw error;}
 const entries=await readdir(root,{withFileTypes:true});if(entries.length>10000)throw Error('Job inventory limit exceeded');
 for(const entry of entries.sort((a,b)=>a.name.localeCompare(b.name))){
  if(!entry.isDirectory()||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(entry.name))continue;
  try{await lstat(join(root,entry.name,'progress.jsonl'));continue;}catch(error){if(error?.code!=='ENOENT')throw error;}
  try{await loadCsvJobRequest(root,entry.name);}catch(error){if(error?.code==='ENOENT')continue;throw error;}
  return {id:entry.name,...await runCsvJob(root,entry.name,options)};
 }
 return {status:'idle'};
}

if(process.argv[1]&&import.meta.url===(await import('node:url')).pathToFileURL(process.argv[1]).href){
 const {appwriteTarget}=await import('./espo-target-review.mjs');
 if(!((process.argv.length===4&&process.argv[3]==='--accept-reviewed-export')||(process.argv.length===3&&process.argv[2]==='--next'))||process.env.CRM_CSV_EXECUTION_ENABLED!=='true'||process.env.CRM_ESPO_IMPORT_ENABLED!=='true'){console.error('CSV job execution is disabled or requires explicit reviewed-export acceptance.');process.exitCode=1;}
 else try{const target=appwriteTarget({endpoint:process.env.APPWRITE_ENDPOINT,project:process.env.APPWRITE_PROJECT_ID,key:process.env.APPWRITE_API_KEY,database:process.env.APPWRITE_DATABASE_ID});const result=process.argv[2]==='--next'?await runNextCsvJob(process.env.CRM_CSV_JOB_DIRECTORY,{enabled:true,target}):await runCsvJob(process.env.CRM_CSV_JOB_DIRECTORY,process.argv[2],{enabled:true,target});console.log(JSON.stringify(result));if(!['complete','idle'].includes(result.status))process.exitCode=1;}catch{console.error('CSV job stopped. Inspect private progress, journal and retained locks before any retry.');process.exitCode=1;}
}
