import {createHash} from 'node:crypto';
import {constants} from 'node:fs';
import {open,realpath} from 'node:fs/promises';
import {dirname,isAbsolute,relative,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {readBounded} from './espo-lead-review.mjs';
import {planEspoCsv} from './espo-lead-plan.mjs';
import {inspectJournal} from './espo-inspect-journal.mjs';
import {reconcileEspoPlan} from './espo-reconcile.mjs';
import {appwriteTarget} from './espo-target-review.mjs';

// A live comparison is evidence for supervised recovery, never permission to unlock or retry.
export async function recoveryEvidence(plan,journal,target){
 const [inspection,reconciliation]=await Promise.all([inspectJournal(journal,plan,target),reconcileEspoPlan(plan,target)]);
 return {inspection,reconciliation,readOnly:true,workerStoppedVerified:false,delayedRequestsStoppedVerified:false};
}
export async function main(args,env=process.env,targetFactory=appwriteTarget){
 let source='',mapping='',journal='',report='',delimiter=',';
 for(let i=0;i<args.length;i++){
  if(args[i]==='--file'&&args[i+1]&&!source)source=args[++i];
  else if(args[i]==='--mapping'&&args[i+1]&&!mapping)mapping=args[++i];
  else if(args[i]==='--journal'&&args[i+1]&&!journal)journal=args[++i];
  else if(args[i]==='--report-file'&&args[i+1]&&!report)report=args[++i];
  else if(args[i]==='--delimiter'&&args[i+1]){const value=args[++i];delimiter=value==='comma'?',':value==='semicolon'?';':value==='tab'?'\t':'';if(!delimiter)throw Error('Invalid arguments');}
  else throw Error('Invalid arguments');
 }
 if(!source||!mapping||!journal||!isAbsolute(report))throw Error('Invalid arguments');
 const parent=await realpath(dirname(report)),repository=await realpath(fileURLToPath(new URL('../',import.meta.url))),location=relative(repository,parent);
 if(!location||(!(location==='..'||location.startsWith('..'+sep))&&!isAbsolute(location)))throw Error('Report must be outside the repository');
 const [csv,map,log]=await Promise.all([readBounded(source,50*1024*1024),readBounded(mapping,256*1024),readBounded(journal,16*1024*1024)]),decoder=new TextDecoder('utf-8',{fatal:true});
 const plan=planEspoCsv(decoder.decode(csv),JSON.parse(decoder.decode(map)),{delimiter}),target=targetFactory({endpoint:env.APPWRITE_ENDPOINT,project:env.APPWRITE_PROJECT_ID,key:env.APPWRITE_API_KEY,database:env.APPWRITE_DATABASE_ID});
 const evidence=await recoveryEvidence(plan,decoder.decode(log),target),digest=value=>createHash('sha256').update(value).digest('hex');
 const document={version:1,checkedAt:new Date().toISOString(),sourceChecksum:digest(csv),mappingChecksum:digest(map),journalChecksum:digest(log),...evidence};
 const file=await open(report,constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600);
 try{await file.writeFile(JSON.stringify(document,null,2)+'\n');await file.sync();}finally{await file.close();}
 return {inspection:evidence.inspection,reconciliation:evidence.reconciliation,readOnly:true};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main(process.argv.slice(2)).then(result=>console.log(JSON.stringify(result))).catch(()=>{console.error('Recovery evidence failed. No records or locks were changed.');process.exitCode=1;});
