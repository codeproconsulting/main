import {pathToFileURL} from 'node:url';
import {stat,lstat} from 'node:fs/promises';
import {isAbsolute,resolve} from 'node:path';
import {compareExports} from './espo-compare-exports.mjs';
import {readBounded} from './espo-lead-review.mjs';
import {planEspoCsv} from './espo-lead-plan.mjs';
import {importEspoPlan,coordinatedImport} from './espo-lead-import.mjs';
import {createImportJournal} from './espo-import-journal.mjs';
import {appwriteTarget} from './espo-target-review.mjs';

export async function main(args,env=process.env,targetFactory=appwriteTarget,onProgress){
 let file='',mappingPath='',journalPath='',latestPath='',pausePath='',delimiter=',',apply=false,acceptReviewedExport=false;
 for(let i=0;i<args.length;i++){
  if(args[i]==='--file'&&args[i+1]&&!file)file=args[++i];
  else if(args[i]==='--mapping'&&args[i+1]&&!mappingPath)mappingPath=args[++i];
  else if(args[i]==='--pause-file'&&args[i+1]&&!pausePath)pausePath=args[++i];
  else if(args[i]==='--latest'&&args[i+1]&&!latestPath)latestPath=args[++i];
  else if(args[i]==='--journal'&&args[i+1]&&!journalPath)journalPath=args[++i];
  else if(args[i]==='--apply'&&!apply)apply=true;
  else if(args[i]==='--accept-reviewed-export'&&!acceptReviewedExport)acceptReviewedExport=true;
  else if(args[i]==='--delimiter'&&args[i+1]){const value=args[++i];delimiter=value==='comma'?',':value==='semicolon'?';':value==='tab'?'\t':'';if(!delimiter)throw Error('Invalid arguments');}
  else throw Error('Invalid arguments');
 }
 if(!file||!mappingPath||(apply&&(!journalPath||Boolean(latestPath)===acceptReviewedExport||env.CRM_ESPO_IMPORT_ENABLED!=='true'))||(!apply&&(journalPath||latestPath||pausePath||acceptReviewedExport))||(pausePath&&!isAbsolute(pausePath)))throw Error('Import is not enabled or arguments are invalid');
 if(pausePath&&[file,mappingPath,journalPath,journalPath+'.lock',latestPath].filter(Boolean).some(value=>resolve(value)===resolve(pausePath)))throw Error('Pause path must be separate from private inputs and journal');
 const decoder=new TextDecoder('utf-8',{fatal:true}),[csv,rawMapping]=await Promise.all([readBounded(file,50*1024*1024),readBounded(mappingPath,256*1024)]);
 const mapping=JSON.parse(decoder.decode(rawMapping)),plan=planEspoCsv(decoder.decode(csv),mapping,{delimiter});
 if(mapping.preset==='lead-sheet-v1'&&apply)throw Error('Use a reviewed private CSV job to apply a lead sheet');
 if(apply&&latestPath){
  const [first,latest,latestBytes]=await Promise.all([stat(file),stat(latestPath),readBounded(latestPath,50*1024*1024)]);
  if(first.dev===latest.dev&&first.ino===latest.ino)throw Error('Current export must be a separate file');
  const comparison=compareExports(decoder.decode(csv),decoder.decode(latestBytes),{idColumn:mapping.columns.id,delimiter});
  if(comparison.changed||comparison.added||comparison.removed)throw Error('Source export changed; review the current export before importing');
 }
 const target=targetFactory({endpoint:env.APPWRITE_ENDPOINT,project:env.APPWRITE_PROJECT_ID,key:env.APPWRITE_API_KEY,database:env.APPWRITE_DATABASE_ID});
 if(!apply)return importEspoPlan(plan,target,{onProgress});
 const journal=await createImportJournal(journalPath,mapping.sourceSystem);
 const shouldPause=pausePath?async()=>{try{await lstat(pausePath);return true;}catch(error){if(error?.code==='ENOENT')return false;throw error;}}:undefined;
 try{return await coordinatedImport(plan,target,journal,target.importLock(mapping.sourceSystem,journal.owner),{onProgress,shouldPause});}
 finally{await journal.close();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main(process.argv.slice(2),process.env,appwriteTarget,progress=>process.stderr.write(JSON.stringify(progress)+"\n")).then(result=>{console.log(JSON.stringify(result));if(result.conflicts||result.uncertain||result.busy)process.exitCode=1;}).catch(()=>{console.error(process.argv.includes('--apply')?'Import stopped. Inspect the private journal and retained locks before retrying.':'Read-only preflight stopped. No records were written; check target availability and private inputs.');process.exitCode=1;});
