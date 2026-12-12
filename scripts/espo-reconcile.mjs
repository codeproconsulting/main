import {pathToFileURL,fileURLToPath} from 'node:url';
import {open,realpath} from 'node:fs/promises';
import {constants} from 'node:fs';
import {dirname,isAbsolute,relative,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {readBounded} from './espo-lead-review.mjs';
import {espoLeadId,planEspoCsv} from './espo-lead-plan.mjs';
import {sameSource} from './espo-lead-import.mjs';
import {appwriteTarget} from './espo-target-review.mjs';

// Only idempotent reads are retried. A failed scan never yields a partial success.
function transientRead(error){
 return error?.name==='TimeoutError'||error?.name==='AbortError'||[429,500,502,503,504].includes(error?.status)||(error instanceof TypeError&&error.message==='fetch failed');
}
async function retryRead(operation,wait){
 for(let attempt=0;;attempt++){
  try{return await operation();}catch(error){if(attempt>=2||!transientRead(error))throw error;await wait(attempt===0?250:750);}
 }
}
function safeFailure(error){
 if(Number.isInteger(error?.status)&&error.status>=400&&error.status<=599)return `target HTTP ${error.status}`;
 if(error?.name==='TimeoutError'||error?.name==='AbortError')return 'target timeout';
 if(error instanceof TypeError&&error.message==='fetch failed')return 'target connection failure';
 return 'input, mapping or target validation failure';
}

// Results are aggregate only; target records and source values remain in memory.
export async function reconcileEspoPlan(plan,target,{includeRows=false,inventory=false,wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))}={}){
 if(plan.summary.blocked||plan.candidates.length!==plan.summary.rows||plan.candidates.some(candidate=>!candidate.lead))throw new Error('The complete mapped source is required');
 const result={rows:plan.summary.rows,matched:0,missing:0,identityConflict:0,ownerChanged:0,stageChanged:0,otherChanges:0};let next=0,stopped=false;const records=includeRows?new Array(plan.candidates.length):null;
 async function worker(){while(!stopped&&next<plan.candidates.length){
  const index=next++,candidate=plan.candidates[index];let current;try{current=await retryRead(()=>target.getLead(candidate.id),wait);}catch(error){stopped=true;throw error;}const entry={ordinal:index+1,targetId:candidate.id,status:'matched',changed:[]};
  if(!current){result.missing++;entry.status='missing';if(records)records[index]=entry;continue;}
  if(!sameSource(current,candidate)){result.identityConflict++;entry.status='identity-conflict';if(records)records[index]=entry;continue;}
  result.matched++;
  if(current.owner!==candidate.lead.owner){result.ownerChanged++;entry.changed.push('owner');}
  if(current.stage!==candidate.lead.stage){result.stageChanged++;entry.changed.push('stage');}
  const fields=['name','email','phone','service','country','source'].filter(field=>current[field]!==candidate.lead[field]);if(fields.length)result.otherChanges++;entry.changed.push(...fields);if(records)records[index]=entry;
 }}
 await Promise.all(Array.from({length:Math.min(6,plan.candidates.length)},worker));
 if(inventory){
  const system=plan.candidates[0]?.source.system;if(!system||plan.candidates.some(row=>row.source.system!==system)||typeof target.scanLeadPage!=='function')throw Error('Target inventory unavailable');
  const ids=new Set(plan.candidates.map(row=>row.id));let cursor='',scanned=0,bytes=0,claimedExtra=0,invalidClaims=0;const extras=[];
  while(true){const page=await retryRead(()=>target.scanLeadPage(cursor),wait);if(!Array.isArray(page)||page.length>100)throw Error('Target inventory incomplete');
   for(const item of page){if(typeof item?.$id!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(item.$id)||(cursor&&item.$id<=cursor)||++scanned>10000)throw Error('Target inventory invalid');cursor=item.$id;bytes+=Buffer.byteLength(JSON.stringify(item));if(bytes>64*1024*1024)throw Error('Target inventory limit exceeded');let source;try{source=JSON.parse(item.details||'{}').espo;}catch{continue;}if(source?.kind!=='espo-lead-v1'||source.system!==system)continue;
    let valid=false;try{const fingerprint=createHash('sha256').update(JSON.stringify([source.system,source.id,JSON.stringify(source.raw),source.mapped])).digest('hex');valid=source.fingerprint===fingerprint&&espoLeadId(source.system,source.id)===item.$id;}catch{}if(!valid){invalidClaims++;if(records)extras.push({targetId:item.$id,status:'invalid-claim'});}else if(!ids.has(item.$id)){claimedExtra++;if(records)extras.push({targetId:item.$id,status:'claimed-extra'});}
   }if(page.length<100)break;
  }result.targetInventory={scanned,claimedExtra,invalidClaims};if(records)result.targetClaims=extras;
 }
 if(records)result.records=records;return result;
}
export async function main(args,env=process.env,targetFactory=appwriteTarget){
 let file='',mappingPath='',reportPath='',delimiter=',',inventory=false;
 for(let i=0;i<args.length;i++){
  if(args[i]==='--file'&&args[i+1]&&!file)file=args[++i];
  else if(args[i]==='--mapping'&&args[i+1]&&!mappingPath)mappingPath=args[++i];
  else if(args[i]==='--report-file'&&args[i+1]&&!reportPath)reportPath=args[++i];
  else if(args[i]==='--inventory-target'&&!inventory)inventory=true;
  else if(args[i]==='--delimiter'&&args[i+1]){const value=args[++i];delimiter=value==='comma'?',':value==='semicolon'?';':value==='tab'?'\t':'';if(!delimiter)throw new Error('Invalid arguments');}
  else throw new Error('Invalid arguments');
 }
 if(!file||!mappingPath)throw new Error('Invalid arguments');
 const decoder=new TextDecoder('utf-8',{fatal:true}),[csv,rawMapping]=await Promise.all([readBounded(file,50*1024*1024),readBounded(mappingPath,256*1024)]);
 const plan=planEspoCsv(decoder.decode(csv),JSON.parse(decoder.decode(rawMapping)),{delimiter});
 const target=targetFactory({endpoint:env.APPWRITE_ENDPOINT,project:env.APPWRITE_PROJECT_ID,key:env.APPWRITE_API_KEY,database:env.APPWRITE_DATABASE_ID});
 if(reportPath){if(!isAbsolute(reportPath))throw Error('Report path must be absolute');const parent=await realpath(dirname(reportPath)),repository=await realpath(fileURLToPath(new URL('../',import.meta.url))),location=relative(repository,parent);if(!location||(!(location==='..'||location.startsWith('..'+sep))&&!isAbsolute(location)))throw Error('Report must be outside the repository');}
 const result=await reconcileEspoPlan(plan,target,{includeRows:Boolean(reportPath),inventory});
 if(reportPath){const {records,targetClaims,...summary}=result;const report=await open(reportPath,constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600);try{await report.chmod(0o600);await report.writeFile(JSON.stringify({sourceChecksum:createHash('sha256').update(csv).digest('hex'),mappingChecksum:createHash('sha256').update(rawMapping).digest('hex'),checkedAt:new Date().toISOString(),summary,records,...(targetClaims?{targetClaims}:{}),readOnly:true},null,2)+'\n');await report.sync();}finally{await report.close();}return summary;}
 return result;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main(process.argv.slice(2)).then(report=>console.log(JSON.stringify(report))).catch(error=>{console.error('Reconciliation failed ('+safeFailure(error)+'). No records were changed.');process.exitCode=1;});
