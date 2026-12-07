import {pathToFileURL} from 'node:url';
import {readBounded} from './espo-lead-review.mjs';
import {planEspoCsv} from './espo-lead-plan.mjs';
import {sameSource} from './espo-lead-import.mjs';
import {appwriteTarget} from './espo-target-review.mjs';

// Results are aggregate only; target records and source values remain in memory.
export async function reconcileEspoPlan(plan,target){
 if(plan.summary.blocked||plan.candidates.length!==plan.summary.rows||plan.candidates.some(candidate=>!candidate.lead))throw new Error('The complete mapped source is required');
 const result={rows:plan.summary.rows,matched:0,missing:0,identityConflict:0,ownerChanged:0,stageChanged:0,otherChanges:0};let next=0;
 async function worker(){while(next<plan.candidates.length){
  const candidate=plan.candidates[next++],current=await target.getLead(candidate.id);
  if(!current){result.missing++;continue;}
  if(!sameSource(current,candidate)){result.identityConflict++;continue;}
  result.matched++;
  if(current.owner!==candidate.lead.owner)result.ownerChanged++;
  if(current.stage!==candidate.lead.stage)result.stageChanged++;
  if(['name','email','phone','service','country','source'].some(field=>current[field]!==candidate.lead[field]))result.otherChanges++;
 }}
 await Promise.all(Array.from({length:Math.min(6,plan.candidates.length)},worker));
 return result;
}
export async function main(args,env=process.env){
 let file='',mappingPath='',delimiter=',';
 for(let i=0;i<args.length;i++){
  if(args[i]==='--file'&&args[i+1]&&!file)file=args[++i];
  else if(args[i]==='--mapping'&&args[i+1]&&!mappingPath)mappingPath=args[++i];
  else if(args[i]==='--delimiter'&&args[i+1]){const value=args[++i];delimiter=value==='comma'?',':value==='semicolon'?';':value==='tab'?'\t':'';if(!delimiter)throw new Error('Invalid arguments');}
  else throw new Error('Invalid arguments');
 }
 if(!file||!mappingPath)throw new Error('Invalid arguments');
 const decoder=new TextDecoder('utf-8',{fatal:true}),[csv,rawMapping]=await Promise.all([readBounded(file,50*1024*1024),readBounded(mappingPath,256*1024)]);
 const plan=planEspoCsv(decoder.decode(csv),JSON.parse(decoder.decode(rawMapping)),{delimiter});
 return reconcileEspoPlan(plan,appwriteTarget({endpoint:env.APPWRITE_ENDPOINT,project:env.APPWRITE_PROJECT_ID,key:env.APPWRITE_API_KEY,database:env.APPWRITE_DATABASE_ID}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main(process.argv.slice(2)).then(report=>console.log(JSON.stringify(report))).catch(()=>{console.error('Reconciliation failed. Check private inputs, mapping and target access. No records were changed.');process.exitCode=1;});
