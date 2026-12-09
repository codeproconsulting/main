import {createHash,randomUUID} from 'node:crypto';
import {constants} from 'node:fs';
import {link,lstat,mkdir,open,realpath,rename,rm,stat,unlink} from 'node:fs/promises';
import {isAbsolute,join,resolve} from 'node:path';
import {planEspoCsv} from './espo-lead-plan.mjs';
import {readBounded} from './espo-lead-review.mjs';

const idPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const hash=value=>createHash('sha256').update(value).digest('hex');
async function privateDirectory(path){
 if(!isAbsolute(path)||await realpath(path)!==resolve(path))throw Error('Private job directory is invalid');
 const info=await stat(path);if(!info.isDirectory()||(info.mode&0o077)!==0||(typeof process.getuid==='function'&&info.uid!==process.getuid()))throw Error('Private job directory must be owned by the service and inaccessible to others');
}
async function writePrivate(path,value){const file=await open(path,constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL|constants.O_NOFOLLOW,0o600);try{await file.writeFile(value);await file.sync();}finally{await file.close();}}
async function syncDirectory(path){const dir=await open(path,constants.O_RDONLY);try{await dir.sync();}finally{await dir.close();}}

// A staged job does not connect to Appwrite or start an import.
export async function stageCsvJob(root,{csv,mapping,delimiter,actor,stageId}){
 await privateDirectory(root);
 if(!Buffer.isBuffer(csv)||!csv.length||csv.length>20*1024*1024||typeof actor!=='string'||!/^[-A-Za-z0-9._]{1,36}$/.test(actor)||![',',';','\t'].includes(delimiter))throw Error('Invalid job input');
 const mappingBytes=Buffer.from(JSON.stringify(mapping));if(mappingBytes.length>65536)throw Error('Mapping too large');
 const plan=planEspoCsv(new TextDecoder('utf-8',{fatal:true}).decode(csv),mapping,{delimiter});if(plan.summary.blocked||!plan.summary.ready)throw Error('CSV must have a complete valid mapping');
 const id=stageId??randomUUID();if(!idPattern.test(id))throw Error('Invalid staging identifier');const dir=join(root,id);
 try{await mkdir(dir,{mode:0o700});}catch(error){if(error?.code!=='EEXIST'||stageId===undefined)throw error;const existing=await loadCsvJob(root,id);if(existing.manifest.actor!==actor||existing.manifest.delimiter!==delimiter||existing.manifest.sourceHash!==hash(csv)||existing.manifest.mappingHash!==hash(mappingBytes))throw Error('Staging identity conflicts');return {id,rows:existing.manifest.rows,sourceHash:existing.manifest.sourceHash};}
 try{
  await writePrivate(join(dir,'source.csv'),csv);await writePrivate(join(dir,'mapping.json'),mappingBytes);
  const manifest={version:1,id,actor,createdAt:new Date().toISOString(),delimiter,sourceHash:hash(csv),mappingHash:hash(mappingBytes),rows:plan.summary.rows};
  await writePrivate(join(dir,'manifest.json'),JSON.stringify(manifest));await syncDirectory(dir);await syncDirectory(root);return {id,rows:manifest.rows,sourceHash:manifest.sourceHash};
 }catch(error){await rm(dir,{recursive:true,force:true});throw error;}
}

// Verify immutable staged inputs before any later target review or execution.
export async function loadCsvJob(root,id){
 if(!idPattern.test(id))throw Error('Invalid job identifier');await privateDirectory(root);const dir=join(root,id);await privateDirectory(dir);
 const [metadata,csv,mappingBytes]=await Promise.all([readBounded(join(dir,'manifest.json'),8192),readBounded(join(dir,'source.csv'),20*1024*1024),readBounded(join(dir,'mapping.json'),65536)]);
 const manifest=JSON.parse(metadata.toString('utf8'));if(manifest.version!==1||manifest.id!==id||manifest.sourceHash!==hash(csv)||manifest.mappingHash!==hash(mappingBytes)||!Number.isSafeInteger(manifest.rows)||manifest.rows<1||![',',';','\t'].includes(manifest.delimiter)||typeof manifest.actor!=='string'||!/^[-A-Za-z0-9._]{1,36}$/.test(manifest.actor))throw Error('Staged job integrity check failed');
 const mapping=JSON.parse(mappingBytes.toString('utf8')),plan=planEspoCsv(new TextDecoder('utf-8',{fatal:true}).decode(csv),mapping,{delimiter:manifest.delimiter});if(plan.summary.blocked||plan.summary.rows!==manifest.rows)throw Error('Staged job integrity check failed');
 return {manifest,plan};
}

// The manifest remains after source retirement and is kept in the private job directory.
export async function csvJobOwner(root,id){
 if(!idPattern.test(id))throw Error('Invalid job identifier');await privateDirectory(root);const dir=join(root,id);await privateDirectory(dir);
 const manifest=JSON.parse((await readBounded(join(dir,'manifest.json'),8192)).toString('utf8'));
 if(manifest.version!==1||manifest.id!==id||typeof manifest.actor!=='string'||!/^[-A-Za-z0-9._]{1,36}$/.test(manifest.actor))throw Error('Invalid job owner');return manifest.actor;
}

// Progress contains aggregate counts only; incomplete or malformed logs fail closed.
export async function csvJobProgress(root,id){
 if(!idPattern.test(id))throw Error('Invalid job identifier');await privateDirectory(root);const dir=join(root,id);await privateDirectory(dir);try{const intent=JSON.parse((await readBounded(join(dir,'retention-intent.json'),8192)).toString('utf8'));if(intent.version!==1||intent.id!==id||!Number.isSafeInteger(intent.rows)||intent.rows<1)throw Error('Invalid retention evidence');try{const done=JSON.parse((await readBounded(join(dir,'retention-complete.json'),8192)).toString('utf8'));if(done.version!==1||done.id!==id||done.sourceHash!==intent.sourceHash||done.mappingHash!==intent.mappingHash)throw Error('Invalid retention evidence');return {id,phase:'archived',total:intent.rows};}catch(error){if(error?.code==='ENOENT')return {id,phase:'retention-pending',total:intent.rows};throw error;}}catch(error){if(error?.code!=='ENOENT')throw error;}
 const {manifest}=await loadCsvJob(root,id);let data;try{data=await readBounded(join(root,id,'progress.jsonl'),2*1024*1024);}catch(error){if(error?.code==='ENOENT'){try{await loadCsvJobRequest(root,id,manifest);return {id,phase:'queued',total:manifest.rows};}catch(requestError){if(requestError?.code==='ENOENT')return {id,phase:'staged',total:manifest.rows};return {id,phase:'unknown',total:manifest.rows};}}throw error;}
 const lines=data.toString('utf8').split('\n');if(lines.pop()!=='')return {id,phase:'unknown',total:manifest.rows};let last;try{for(const line of lines){const item=JSON.parse(line);if(!['starting','review','import','paused','access-revoked','complete','uncertain','conflict','busy'].includes(item.phase))throw Error('Invalid progress');last=item;}}catch{return {id,phase:'unknown',total:manifest.rows};}
 if(!last)return {id,phase:'unknown',total:manifest.rows};const result={id,phase:last.phase,total:manifest.rows};for(const key of ['processed','created','existing','conflicts','uncertain','busy'])if(last[key]!==undefined){if(!Number.isSafeInteger(last[key])||last[key]<0||last[key]>manifest.rows)return {id,phase:'unknown',total:manifest.rows};result[key]=last[key];}return result;
}

// Publish an explicit, hash-bound request atomically; a partial marker never starts a worker.
export async function requestCsvJob(root,id,actor){
 const {manifest}=await loadCsvJob(root,id);if(actor!==manifest.actor)throw Error('Only the job owner can request execution');const dir=join(root,id),tmp=join(dir,`request-${randomUUID()}.tmp`),path=join(dir,'request.json');
 const request={version:1,id,actor,sourceHash:manifest.sourceHash,mappingHash:manifest.mappingHash,accepted:true},operation=await open(join(dir,'operation.lock'),constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600);
 try{await writePrivate(tmp,JSON.stringify(request));try{await link(tmp,path);await syncDirectory(dir);}catch(error){if(error?.code!=='EEXIST')throw error;await loadCsvJobRequest(root,id,manifest);}}finally{await unlink(tmp).catch(()=>{});await operation.close();await unlink(join(dir,'operation.lock'));}return {id,phase:'queued'};
}
export async function loadCsvJobRequest(root,id,knownManifest){
 const manifest=knownManifest||(await loadCsvJob(root,id)).manifest,raw=await readBounded(join(root,id,'request.json'),8192),request=JSON.parse(raw.toString('utf8'));
 if(request.version!==1||request.id!==id||request.actor!==manifest.actor||request.accepted!==true||request.sourceHash!==manifest.sourceHash||request.mappingHash!==manifest.mappingHash)throw Error('Job request integrity check failed');return request;
}

// Only never-requested jobs may be deleted; execution evidence is retained for recovery.
export async function deleteStagedCsvJob(root,id,actor){
 const {manifest}=await loadCsvJob(root,id);if(actor!==manifest.actor)throw Error('Only the job owner can delete it');const dir=join(root,id),lock=await open(join(dir,'operation.lock'),constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600);let moved=false;const tomb=join(root,`.deleted-${randomUUID()}`);
 try{for(const name of ['request.json','progress.jsonl','journal.jsonl','journal.jsonl.lock']){try{await lstat(join(dir,name));throw Error('Only an unrequested job can be deleted');}catch(error){if(error?.code!=='ENOENT')throw error;}}await rename(dir,tomb);moved=true;await syncDirectory(root);await rm(tomb,{recursive:true,force:true});await syncDirectory(root);return {id,deleted:true};}
 finally{await lock.close();if(!moved)await unlink(join(dir,'operation.lock'));}
}
