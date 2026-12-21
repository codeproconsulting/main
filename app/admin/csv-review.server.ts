import {createHash,randomUUID} from 'node:crypto';
import {realpath} from 'node:fs/promises';
import {isAbsolute,relative} from 'node:path';
import {stageCsvJob,csvJobProgress,csvJobOwner,discoverCsvJobs,inspectCsvDeletion,recoverCsvDeletion,inspectCsvStageRecovery,recoverCsvStage,loadCsvJob,requestCsvJob,deleteStagedCsvJob} from '../../scripts/csv-import-jobs.mjs';
import {boundedBody} from '~/lib/request-body.server';
import {inspectSheet,isSheetHeader} from '../../scripts/lead-sheet.mjs';
import {parseCsv} from '../../scripts/espo-lead-review.mjs';
import {planEspoCsv} from '../../scripts/espo-lead-plan.mjs';
import {retireCompletedCsvJob,inspectRetention,recoverRetention} from '../../scripts/csv-import-retention.mjs';
import {inspectCsvJob} from '../../scripts/csv-import-inspection.mjs';
import {reconcileEspoPlan} from '../../scripts/espo-reconcile.mjs';
import {importEspoPlan} from '../../scripts/espo-lead-import.mjs';
import {appwriteTarget} from '../../scripts/espo-target-review.mjs';
import {allow} from './crm.server';
import type {Staff} from './domain';
const limit=20*1024*1024;
function enabled(staff:Staff){if(process.env.CRM_CSV_REVIEW_ENABLED!=='true')throw new Response('CSV review is unavailable.',{status:404});allow(staff.active&&!staff.revocationPending&&['owner','admin'].includes(staff.role));}
export async function reviewLeadCsv(staff:Staff,file:File,delimiter:string,columns:{status:number;owner:number},mapping:unknown,refresh:()=>Promise<Staff>,preflight=false,stage=false,stageId?:string){
 enabled(staff);if(!(file instanceof File)||file.size<1||file.size>limit||![',',';','\t'].includes(delimiter))throw new Response('Choose a CSV file under 20 MiB and a valid delimiter.',{status:400});
 let text:string,rows:string[][],bytes:ArrayBuffer;try{bytes=await file.arrayBuffer();text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);rows=parseCsv(text,delimiter);}catch{throw new Response('The CSV could not be read. Check UTF-8 encoding, quoting and column counts.',{status:400});}
 if(rows.length>10001||rows[0].some(value=>value.length>200||/[\u0000-\u001f\u007f]/.test(value)))throw new Response('CSV exceeds the supported row or header limits.',{status:400});
 const values=(column:number)=>{if(!column)return [];if(!Number.isInteger(column)||column<1||column>rows[0].length)throw new Response('Choose valid columns.',{status:400});const set=new Set<string>();for(const row of rows.slice(1)){const value=row[column-1].trim();if(value){if(value.length>200||/[\u0000-\u001f\u007f]/.test(value))throw new Response('A selected mapping column contains unsupported values.',{status:400});set.add(value);if(set.size>100)throw new Response('A mapping column has more than 100 distinct values.',{status:400});}}return [...set].sort((a,b)=>a.localeCompare(b));};
 const checksum=createHash('sha256').update(new Uint8Array(bytes)).digest('hex');
 const direct=isSheetHeader(rows[0]);
 // A direct sheet has no status or staff column. Never return its cell values as menu options.
 if(direct && (columns.status || columns.owner))throw new Response('Use the lead sheet defaults for status and counsellor.',{status:400});
 const statuses=values(columns.status),owners=values(columns.owner);
 let plan:ReturnType<typeof planEspoCsv>|undefined;
 if(mapping!==undefined){
  if(direct && (!mapping || typeof mapping!=='object' || !('preset' in mapping) || mapping.preset!=='lead-sheet-v1' ||
    !('checksum' in mapping)||mapping.checksum!==checksum)){
   throw new Response('Inspect this lead sheet again before validating it.',{status:400});
  }
  try{plan=planEspoCsv(text,mapping,{delimiter});}
  catch{throw new Response('The mapping or CSV is invalid. Check all required fields and mappings.',{status:400});}
 }
 const summary=plan?.summary,sheet=direct?(plan?.sheet??inspectSheet(rows)):undefined;
 if(stageId!==undefined&&(!stage||process.env.CRM_CSV_STAGE_IDEMPOTENCY_ENABLED!=='true'))throw new Response('Safe staging is unavailable.',{status:404});
 if(stage&&process.env.CRM_CSV_STAGE_IDEMPOTENCY_ENABLED==='true'&&!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(stageId||''))throw new Response('Refresh the CSV review before staging.',{status:400});
 if(stage&&(!preflight||process.env.CRM_CSV_STAGE_ENABLED!=='true'))throw new Response('CSV staging is unavailable.',{status:404});
 let target:Awaited<ReturnType<typeof importEspoPlan>>|undefined;
 const targetIssues:{row:number;reason:string}[]=[];
 if(preflight){
  if(process.env.CRM_CSV_PREFLIGHT_ENABLED!=='true')throw new Response('Target preflight is unavailable.',{status:404});
  if(!mapping||!plan||!summary||summary.blocked||!summary.ready)throw new Response('Validate the complete mapping first.',{status:400});
  try{
   target=await importEspoPlan(plan,appwriteTarget({
    endpoint:process.env.APPWRITE_ENDPOINT,project:process.env.APPWRITE_PROJECT_ID,
    key:process.env.APPWRITE_API_KEY,database:process.env.APPWRITE_DATABASE_ID
   }),{onAssessment(row:number,reason:string){
    if(direct&&['contact-conflict','identity-conflict','invalid-owner'].includes(reason))targetIssues.push({row,reason});
   }});
  }catch{throw new Response('Target preflight failed. No lead records were changed.',{status:503});}
 }
 const current=await refresh();enabled(current);allow(current.$id===staff.$id);let job:Awaited<ReturnType<typeof stageCsvJob>>|undefined;if(stage){if(direct&&target&&target.existing===target.rows&&!stageId)throw new Response('All leads are already present.',{status:409});if(!target||target.conflicts||target.uncertain||target.busy)throw new Response('Resolve target conflicts before staging.',{status:409});const root=process.env.CRM_CSV_JOB_DIRECTORY||'';try{if(!isAbsolute(root))throw Error('Invalid directory');const rootPath=await realpath(root),projectPath=await realpath(process.cwd()),inside=relative(projectPath,rootPath);if(inside===''||(!inside.startsWith('..')&&!isAbsolute(inside)))throw Error('Directory must be outside project');job=await stageCsvJob(root,{csv:Buffer.from(bytes),mapping,delimiter,actor:staff.$id,...(process.env.CRM_CSV_STAGE_IDEMPOTENCY_ENABLED==='true'?{stageId}: {})});}catch{throw new Response('Private CSV staging is unavailable.',{status:503});}}return {...(process.env.CRM_CSV_STAGE_IDEMPOTENCY_ENABLED==='true'?{stageRecoveryAvailable:true}:{}),...(job&&process.env.CRM_CSV_STAGE_IDEMPOTENCY_ENABLED==='true'?{nextStageId:randomUUID()}:{}),stageAvailable:process.env.CRM_CSV_STAGE_ENABLED==='true'&&process.env.CRM_CSV_PREFLIGHT_ENABLED==='true',...(job?{job}:{}),preflightAvailable:process.env.CRM_CSV_PREFLIGHT_ENABLED==='true',...(target?{target}:{}),headers:rows[0],rows:rows.length-1,statuses,owners,checksum,
  ...(sheet?{sheet}:{}),...(targetIssues.length?{targetIssues:targetIssues.sort((a,b)=>a.row-b.row).slice(0,20)}:{}),
  ...(summary?{summary}:{})};
}

export async function csvReviewRequest(staff:Staff,request:Request,refresh:()=>Promise<Staff>){
 const type=request.headers.get('Content-Type')||'';if(!/^multipart\/form-data\s*;/i.test(type))throw new Response('Choose a CSV file.',{status:415});const body=await boundedBody(request,20*1024*1024+262144,'CSV review');let form:FormData;try{form=await new Response(body,{headers:{'Content-Type':type}}).formData();}catch{throw new Response('The CSV upload could not be read.',{status:400});}const file=form.get('csv'),delimiter=form.get('delimiter'),status=Number(form.get('status')||0),owner=Number(form.get('owner')||0),raw=form.get('mapping'),preflight=form.get('preflight'),stage=form.get('stage'),stageId=form.get('stageId');if(stageId!==null&&typeof stageId!=='string'||stage!==null&&stage!=='true'||preflight!==null&&preflight!=='true')throw new Response('Invalid CSV review request.',{status:400});if(!(file instanceof File)||typeof delimiter!=='string'||raw!==null&&typeof raw!=='string'||!Number.isInteger(status)||!Number.isInteger(owner)||status<0||owner<0)throw new Response('Invalid CSV review request.',{status:400});let mapping:unknown=undefined;if(raw){if(raw.length>65536)throw new Response('Mapping is too large.',{status:413});try{mapping=JSON.parse(raw);}catch{throw new Response('Invalid mapping.',{status:400});}}return reviewLeadCsv(staff,file,delimiter,{status,owner},mapping,refresh,preflight==='true',stage==='true',typeof stageId==='string'?stageId:undefined);
}

export async function csvDiscovery(staff:Staff,after:string,refresh:()=>Promise<Staff>){
 enabled(staff);if(process.env.CRM_CSV_STAGE_ENABLED!=='true'||process.env.CRM_CSV_STAGE_IDEMPOTENCY_ENABLED!=='true'||process.env.CRM_CSV_DISCOVERY_ENABLED!=='true')throw new Response('CSV job discovery is unavailable.',{status:404});
 let result:Awaited<ReturnType<typeof discoverCsvJobs>>;try{result=await discoverCsvJobs(process.env.CRM_CSV_JOB_DIRECTORY||'',staff.$id,after);}catch{throw new Response('CSV job discovery is unavailable.',{status:503});}const current=await refresh();enabled(current);allow(current.$id===staff.$id);return result;
}

function deletionRecoveryEnabled(staff:Staff){enabled(staff);if(process.env.CRM_CSV_STAGE_ENABLED!=='true'||process.env.CRM_CSV_DELETE_ENABLED!=='true'||process.env.CRM_CSV_DELETION_RECOVERY_ENABLED!=='true')throw new Response('CSV deletion recovery is unavailable.',{status:404});}
export async function inspectDeletion(staff:Staff,id:string,refresh:()=>Promise<Staff>){
 deletionRecoveryEnabled(staff);let evidence:Awaited<ReturnType<typeof inspectCsvDeletion>>;try{evidence=await inspectCsvDeletion(process.env.CRM_CSV_JOB_DIRECTORY||'',id,staff.$id);}catch{throw new Response('Deletion evidence is unavailable.',{status:409});}const current=await refresh();deletionRecoveryEnabled(current);allow(current.$id===staff.$id);return evidence;
}
export async function recoverDeletion(staff:Staff,id:string,accepted:boolean,refresh:()=>Promise<Staff>){
 deletionRecoveryEnabled(staff);if(!accepted)throw new Response('Confirm that the original operation and requests stopped and exclusive maintenance is in effect.',{status:400});
 const revalidate=async()=>{try{const current=await refresh();deletionRecoveryEnabled(current);return current.$id===staff.$id;}catch{return false;}};try{return await recoverCsvDeletion(process.env.CRM_CSV_JOB_DIRECTORY||'',id,staff.$id,true,revalidate);}catch{throw new Response('Deletion recovery could not be confirmed. Preserve the evidence and ask an operator.',{status:409});}
}

function stageIntentRecoveryEnabled(staff:Staff){enabled(staff);if(process.env.CRM_CSV_STAGE_ENABLED!=='true'||process.env.CRM_CSV_STAGE_IDEMPOTENCY_ENABLED!=='true'||process.env.CRM_CSV_STAGE_INTENT_RECOVERY_ENABLED!=='true')throw new Response('Staging recovery is unavailable.',{status:404});}
export async function inspectStageIntent(staff:Staff,id:string,refresh:()=>Promise<Staff>){stageIntentRecoveryEnabled(staff);let evidence:Awaited<ReturnType<typeof inspectCsvStageRecovery>>;try{evidence=await inspectCsvStageRecovery(process.env.CRM_CSV_JOB_DIRECTORY||'',id,staff.$id);}catch{throw new Response('Staging evidence is unavailable.',{status:409});}const current=await refresh();stageIntentRecoveryEnabled(current);allow(current.$id===staff.$id);return evidence;}
export async function recoverStageIntent(staff:Staff,id:string,accepted:boolean,refresh:()=>Promise<Staff>){stageIntentRecoveryEnabled(staff);if(!accepted)throw new Response('Confirm that the original operation and requests stopped and exclusive maintenance is in effect.',{status:400});const revalidate=async()=>{try{const current=await refresh();stageIntentRecoveryEnabled(current);return current.$id===staff.$id;}catch{return false;}};try{return await recoverCsvStage(process.env.CRM_CSV_JOB_DIRECTORY||'',id,staff.$id,true,revalidate);}catch{throw new Response('Staging recovery could not be confirmed. Preserve the evidence and ask an operator.',{status:409});}}

export async function csvProgress(staff:Staff,id:string,refresh:()=>Promise<Staff>){enabled(staff);if(process.env.CRM_CSV_STAGE_ENABLED!=='true')throw new Response('CSV jobs are unavailable.',{status:404});let result:Awaited<ReturnType<typeof csvJobProgress>>;try{const root=process.env.CRM_CSV_JOB_DIRECTORY||'';if(await csvJobOwner(root,id)!==staff.$id)throw Error('Not found');result=await csvJobProgress(root,id);}catch{throw new Response('CSV job unavailable.',{status:404});}const latest=await refresh();enabled(latest);allow(latest.$id===staff.$id);return result;}

export async function requestCsvExecution(staff:Staff,id:string,accepted:boolean,refresh:()=>Promise<Staff>){
 enabled(staff);if(process.env.CRM_CSV_STAGE_ENABLED!=='true'||process.env.CRM_CSV_PREFLIGHT_ENABLED!=='true'||process.env.CRM_CSV_EXECUTION_ENABLED!=='true'||process.env.CRM_ESPO_IMPORT_ENABLED!=='true')throw new Response('CSV job execution is unavailable.',{status:404});if(accepted!==true)throw new Response('Confirm that this export is ready to import.',{status:400});
 const root=process.env.CRM_CSV_JOB_DIRECTORY||'';let job:Awaited<ReturnType<typeof loadCsvJob>>,progress:Awaited<ReturnType<typeof csvJobProgress>>;try{job=await loadCsvJob(root,id);progress=await csvJobProgress(root,id);}catch{throw new Response('CSV job unavailable.',{status:404});}allow(job.manifest.actor===staff.$id);if(progress.phase!=='staged')throw new Response('This job has already been requested or started.',{status:409});
 let result:Awaited<ReturnType<typeof importEspoPlan>>;try{result=await importEspoPlan(job.plan,appwriteTarget({endpoint:process.env.APPWRITE_ENDPOINT,project:process.env.APPWRITE_PROJECT_ID,key:process.env.APPWRITE_API_KEY,database:process.env.APPWRITE_DATABASE_ID}));}catch{throw new Response('Target preflight failed; no request was queued.',{status:503});}if(result.existing===result.rows)throw new Response('All leads are already present. No import is needed.',{status:409});if(result.conflicts||result.uncertain||result.busy)throw new Response('Resolve target conflicts before requesting the import.',{status:409});
 const latest=await refresh();enabled(latest);allow(latest.$id===staff.$id);try{return await requestCsvJob(root,id,staff.$id);}catch{throw new Response('The request could not be confirmed. Check job status before retrying.',{status:503});}
}

export async function reconcileCsvJob(staff:Staff,id:string,refresh:()=>Promise<Staff>){
 enabled(staff);if(process.env.CRM_CSV_STAGE_ENABLED!=='true'||process.env.CRM_CSV_RECONCILE_ENABLED!=='true')throw new Response('CSV reconciliation is unavailable.',{status:404});let job:Awaited<ReturnType<typeof loadCsvJob>>;try{job=await loadCsvJob(process.env.CRM_CSV_JOB_DIRECTORY||'',id);}catch{throw new Response('CSV job unavailable.',{status:404});}allow(job.manifest.actor===staff.$id);let summary:Awaited<ReturnType<typeof reconcileEspoPlan>>;try{summary=await reconcileEspoPlan(job.plan,appwriteTarget({endpoint:process.env.APPWRITE_ENDPOINT,project:process.env.APPWRITE_PROJECT_ID,key:process.env.APPWRITE_API_KEY,database:process.env.APPWRITE_DATABASE_ID}));}catch{throw new Response('Reconciliation failed; no records were changed.',{status:503});}const latest=await refresh();enabled(latest);allow(latest.$id===staff.$id);return summary;
}
export async function deleteCsvJob(staff:Staff,id:string,confirmed:boolean,refresh:()=>Promise<Staff>){
 enabled(staff);if(process.env.CRM_CSV_STAGE_ENABLED!=='true'||process.env.CRM_CSV_DELETE_ENABLED!=='true')throw new Response('CSV deletion is unavailable.',{status:404});if(confirmed!==true)throw new Response('Confirm deletion first.',{status:400});const latest=await refresh();enabled(latest);allow(latest.$id===staff.$id);try{return await deleteStagedCsvJob(process.env.CRM_CSV_JOB_DIRECTORY||'',id,staff.$id);}catch{throw new Response('Job could not be deleted. Only your unrequested staged jobs can be removed.',{status:409});}
}

export async function inspectCsvRecovery(staff:Staff,id:string,refresh:()=>Promise<Staff>){
 enabled(staff);if(process.env.CRM_CSV_STAGE_ENABLED!=='true'||process.env.CRM_CSV_INSPECT_ENABLED!=='true')throw new Response('CSV recovery inspection is unavailable.',{status:404});const root=process.env.CRM_CSV_JOB_DIRECTORY||'';let job:Awaited<ReturnType<typeof loadCsvJob>>;try{job=await loadCsvJob(root,id);}catch{throw new Response('CSV job unavailable.',{status:404});}allow(job.manifest.actor===staff.$id);let result:Awaited<ReturnType<typeof inspectCsvJob>>;try{result=await inspectCsvJob(root,id,appwriteTarget({endpoint:process.env.APPWRITE_ENDPOINT,project:process.env.APPWRITE_PROJECT_ID,key:process.env.APPWRITE_API_KEY,database:process.env.APPWRITE_DATABASE_ID}));}catch{throw new Response('Recovery inspection is unavailable. Verify the worker is stopped and inspect the private journal.',{status:503});}const latest=await refresh();enabled(latest);allow(latest.$id===staff.$id);return result;
}

export async function retireCsvJob(staff:Staff,id:string,confirmed:boolean,refresh:()=>Promise<Staff>){
 enabled(staff);if(process.env.CRM_CSV_STAGE_ENABLED!=='true'||process.env.CRM_CSV_RETENTION_ENABLED!=='true')throw new Response('CSV retention is unavailable.',{status:404});if(confirmed!==true)throw new Response('Confirm removal of the private source first.',{status:400});const root=process.env.CRM_CSV_JOB_DIRECTORY||'';let job:Awaited<ReturnType<typeof loadCsvJob>>;try{job=await loadCsvJob(root,id);}catch{throw new Response('CSV job unavailable.',{status:404});}allow(job.manifest.actor===staff.$id);try{return await retireCompletedCsvJob(root,id,staff.$id,appwriteTarget({endpoint:process.env.APPWRITE_ENDPOINT,project:process.env.APPWRITE_PROJECT_ID,key:process.env.APPWRITE_API_KEY,database:process.env.APPWRITE_DATABASE_ID}),async()=>{const current=await refresh();return current.$id===staff.$id&&current.active&&!current.revocationPending&&['owner','admin'].includes(current.role);});}catch{throw new Response('Retirement could not be confirmed. Check status and recovery evidence before retrying.',{status:409});}
}

export async function inspectCsvRetention(staff:Staff,id:string,refresh:()=>Promise<Staff>){
 enabled(staff);if(process.env.CRM_CSV_STAGE_ENABLED!=='true'||process.env.CRM_CSV_RETENTION_RECOVERY_ENABLED!=='true')throw new Response('Retention recovery is unavailable.',{status:404});let evidence:Awaited<ReturnType<typeof inspectRetention>>;try{evidence=await inspectRetention(process.env.CRM_CSV_JOB_DIRECTORY||'',id);}catch{throw new Response('Retention evidence is unavailable; use supervised manual inspection.',{status:409});}allow(evidence.actor===staff.$id);const current=await refresh();enabled(current);allow(current.$id===staff.$id);const {actor,...safe}=evidence;return safe;
}
export async function recoverCsvRetention(staff:Staff,id:string,confirmed:boolean,refresh:()=>Promise<Staff>){
 enabled(staff);if(process.env.CRM_CSV_STAGE_ENABLED!=='true'||process.env.CRM_CSV_RETENTION_RECOVERY_ENABLED!=='true')throw new Response('Retention recovery is unavailable.',{status:404});if(!confirmed)throw new Response('Confirm worker and requests have stopped.',{status:400});try{return await recoverRetention(process.env.CRM_CSV_JOB_DIRECTORY||'',id,staff.$id,true,async()=>{const current=await refresh();return current.$id===staff.$id&&current.active&&!current.revocationPending&&['owner','admin'].includes(current.role);});}catch{throw new Response('Recovery could not be confirmed. Stop and inspect the retained evidence.',{status:409});}
}
