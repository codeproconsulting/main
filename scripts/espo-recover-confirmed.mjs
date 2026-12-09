import {createHash} from 'node:crypto';
import {constants} from 'node:fs';
import {open,realpath} from 'node:fs/promises';
import {dirname,isAbsolute,relative,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {readBounded} from './espo-lead-review.mjs';
import {planEspoCsv} from './espo-lead-plan.mjs';
import {inspectJournal} from './espo-inspect-journal.mjs';
import {appwriteTarget} from './espo-target-review.mjs';

// Appwrite lock deletion is not conditional: exclusive maintenance and drained requests are mandatory.
export async function recoverConfirmed({plan,journal,target,audit,confirmed,allowUnconfirmed=false}){
 if(confirmed!==true||typeof audit!=='function'||typeof target?.releaseOwnedLock!=='function')throw Error('Supervised recovery is required');
 const evidence=await inspectJournal(journal,plan,target);
 const phase=evidence.pendingPhase,unconfirmed=['begin','intent'].includes(phase);if(evidence.pending!==1||(!['confirmed','begin','intent'].includes(phase))||(unconfirmed&&allowUnconfirmed!==true)||(phase==='confirmed'&&evidence.pendingMatchesTarget!==1)||(unconfirmed&&evidence.pendingMatchesTarget+evidence.pendingAbsent!==1)||evidence.pendingConflict||evidence.importLock!=='this-run'||evidence.leadLock==='other'||evidence.staffLock==='other')throw Error('Recovery evidence is not eligible');
 const lines=journal.trimEnd().split('\n'),run=JSON.parse(lines[0]),pending=JSON.parse(lines.at(-1));
 if(pending.event!==phase)throw Error('Recovery journal is not eligible');
 await audit({event:'recovery-start',journalHash:createHash('sha256').update(journal).digest('hex'),confirmedRecords:evidence.confirmed,pendingPhase:phase,pendingTarget:evidence.pendingMatchesTarget?'matching':'absent',attestedUnconfirmedWrite:unconfirmed,attestedStoppedAndDrained:true,attestedExclusiveMaintenance:true,at:new Date().toISOString()});
 for(const [kind,key] of [['staff','staff:access'],['lead',`lead:${pending.id}`],['import',`espo-import:${run.sourceSystem}`]]){
  const result=await target.releaseOwnedLock(key,run.owner);if(!['released','absent'].includes(result))throw Error('Unconfirmed lock recovery');
  await audit({event:'lock-checked',kind,result,at:new Date().toISOString()});
 }
 await audit({event:'recovery-complete',at:new Date().toISOString()});return {released:true,confirmed:evidence.confirmed};
}
export async function main(args,env=process.env,targetFactory=appwriteTarget){
 let source='',mapping='',journal='',auditPath='',delimiter=',',confirmed=false,exclusive=false,allowUnconfirmed=false;
 for(let i=0;i<args.length;i++){
  if(args[i]==='--file'&&args[i+1]&&!source)source=args[++i];else if(args[i]==='--mapping'&&args[i+1]&&!mapping)mapping=args[++i];else if(args[i]==='--journal'&&args[i+1]&&!journal)journal=args[++i];else if(args[i]==='--audit-file'&&args[i+1]&&!auditPath)auditPath=args[++i];else if(args[i]==='--confirm-stopped-and-requests-drained'&&!confirmed)confirmed=true;else if(args[i]==='--confirm-exclusive-maintenance'&&!exclusive)exclusive=true;else if(args[i]==='--acknowledge-unconfirmed-write'&&!allowUnconfirmed)allowUnconfirmed=true;
  else if(args[i]==='--delimiter'&&args[i+1]){const value=args[++i];delimiter=value==='comma'?',':value==='semicolon'?';':value==='tab'?'\t':'';if(!delimiter)throw Error('Invalid arguments');}else throw Error('Invalid arguments');
 }
 if(env.CRM_ESPO_RECOVERY_ENABLED!=='true'||!source||!mapping||!journal||!isAbsolute(auditPath)||!confirmed||!exclusive)throw Error('Supervised recovery is disabled');
 const parent=await realpath(dirname(auditPath)),repository=await realpath(fileURLToPath(new URL('../',import.meta.url))),location=relative(repository,parent);
 if(!location||(!(location==='..'||location.startsWith('..'+sep))&&!isAbsolute(location)))throw Error('Audit must be outside the repository');
 const [csv,map,log]=await Promise.all([readBounded(source,50*1024*1024),readBounded(mapping,256*1024),readBounded(journal,16*1024*1024)]),decoder=new TextDecoder('utf-8',{fatal:true}),plan=planEspoCsv(decoder.decode(csv),JSON.parse(decoder.decode(map)),{delimiter}),text=decoder.decode(log);
 const target=targetFactory({endpoint:env.APPWRITE_ENDPOINT,project:env.APPWRITE_PROJECT_ID,key:env.APPWRITE_API_KEY,database:env.APPWRITE_DATABASE_ID});
 const file=await open(auditPath,constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600);
 try{return await recoverConfirmed({plan,journal:text,target,confirmed,allowUnconfirmed,audit:async value=>{await file.writeFile(JSON.stringify(value)+'\n');await file.sync();}});}finally{await file.close();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main(process.argv.slice(2)).then(result=>console.log(JSON.stringify(result))).catch(()=>{console.error('Recovery stopped. Inspect the private audit and all target locks; do not retry automatically.');process.exitCode=1;});
