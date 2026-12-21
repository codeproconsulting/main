import {createHash,randomUUID} from 'node:crypto';
import {constants} from 'node:fs';
import {link,lstat,mkdir,open,opendir,realpath,rename,rm,stat,unlink} from 'node:fs/promises';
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

async function stageIntent(root,id,actor,sourceHash,mappingHash,delimiter){
 const marker=join(root,`.stage-intent-${id}.json`),temporary=join(root,`.stage-intent-${randomUUID()}.tmp`),value=JSON.stringify({version:1,id,actor,sourceHash,mappingHash,delimiter});
 await writePrivate(temporary,value);
 try{try{await link(temporary,marker);await syncDirectory(root);}catch(error){if(error?.code!=='EEXIST')throw error;const existing=JSON.parse((await readBounded(marker,8192)).toString('utf8'));if(JSON.stringify(existing)!==value)throw Error('Staging identity conflicts');}}finally{await unlink(temporary).catch(()=>{});}
 return marker;
}

async function assertStageNotDeleted(root,id){
 if(!idPattern.test(id))throw Error('Invalid job identifier');
 try{await lstat(join(root,`.stage-deleted-${id}.json`));throw Error('Staging identity is reserved');}catch(error){if(error?.code!=='ENOENT')throw error;}
}

async function assertStageRecoverySettled(root,id){
 let intent;try{intent=JSON.parse((await readBounded(join(root,`.stage-recovery-${id}.intent`),8192)).toString('utf8'));}catch(error){if(error?.code==='ENOENT')return;throw error;}
 if(intent.version!==1||intent.id!==id||typeof intent.actor!=='string'||!/^[a-f0-9]{64}$/.test(intent.fingerprint))throw Error('Stage recovery needs review');
 try{const done=JSON.parse((await readBounded(join(root,`.stage-recovery-${id}.done`),8192)).toString('utf8'));if(done.version!==1||done.id!==id||done.actor!==intent.actor||done.fingerprint!==intent.fingerprint)throw Error('Stage recovery needs review');}catch(error){if(error?.code==='ENOENT')throw Error('Stage recovery needs review');throw error;}
}

async function assertStageSettled(root,id){
 await assertStageNotDeleted(root,id);await assertStageRecoverySettled(root,id);
 try{await lstat(join(root,`.stage-intent-${id}.json`));throw Error('Staging needs review');}catch(error){if(error?.code!=='ENOENT')throw error;}
}

// A staged job does not connect to Appwrite or start an import.
export async function stageCsvJob(root,{csv,mapping,delimiter,actor,stageId}){
 await privateDirectory(root);
 if(!Buffer.isBuffer(csv)||!csv.length||csv.length>20*1024*1024||typeof actor!=='string'||!/^[-A-Za-z0-9._]{1,36}$/.test(actor)||![',',';','\t'].includes(delimiter))throw Error('Invalid job input');
 if(mapping?.preset==='lead-sheet-v1'&&mapping.checksum!==hash(csv))throw Error('Lead sheet changed since inspection');
 const mappingBytes=Buffer.from(JSON.stringify(mapping));if(mappingBytes.length>65536)throw Error('Mapping too large');
 const plan=planEspoCsv(new TextDecoder('utf-8',{fatal:true}).decode(csv),mapping,{delimiter});if(plan.summary.blocked||!plan.summary.ready)throw Error('CSV must have a complete valid mapping');
 const id=stageId??randomUUID();if(!idPattern.test(id))throw Error('Invalid staging identifier');const dir=join(root,id),sourceHash=hash(csv),mappingHash=hash(mappingBytes);
 const existingJob=async()=>{const existing=await loadCsvJob(root,id);if(existing.manifest.actor!==actor||existing.manifest.delimiter!==delimiter||existing.manifest.sourceHash!==sourceHash||existing.manifest.mappingHash!==mappingHash)throw Error('Staging identity conflicts');await assertStageSettled(root,id);return {id,rows:existing.manifest.rows,sourceHash:existing.manifest.sourceHash};};
 if(stageId!==undefined){let exists=true;try{await lstat(dir);}catch(error){if(error?.code!=='ENOENT')throw error;exists=false;}if(exists)return existingJob();}
 await assertStageNotDeleted(root,id);await assertStageRecoverySettled(root,id);const marker=stageId===undefined?'':await stageIntent(root,id,actor,sourceHash,mappingHash,delimiter);
 try{await mkdir(dir,{mode:0o700});}catch(error){if(error?.code!=='EEXIST'||stageId===undefined)throw error;return existingJob();}
 try{
  await assertStageNotDeleted(root,id);
  await writePrivate(join(dir,'source.csv'),csv);await writePrivate(join(dir,'mapping.json'),mappingBytes);
  const manifest={version:1,id,actor,createdAt:new Date().toISOString(),delimiter,sourceHash:hash(csv),mappingHash:hash(mappingBytes),rows:plan.summary.rows};
  await writePrivate(join(dir,'manifest.json'),JSON.stringify(manifest));await syncDirectory(dir);await syncDirectory(root);if(marker){await unlink(marker).catch(()=>{});await syncDirectory(root).catch(()=>{});}return {id,rows:manifest.rows,sourceHash:manifest.sourceHash};
 }catch(error){await rm(dir,{recursive:true,force:true});throw error;}
}

// Verify immutable staged inputs before any later target review or execution.
export async function loadCsvJob(root,id){
 if(!idPattern.test(id))throw Error('Invalid job identifier');await privateDirectory(root);const dir=join(root,id);await privateDirectory(dir);
 const [metadata,csv,mappingBytes]=await Promise.all([readBounded(join(dir,'manifest.json'),8192),readBounded(join(dir,'source.csv'),20*1024*1024),readBounded(join(dir,'mapping.json'),65536)]);
 const manifest=JSON.parse(metadata.toString('utf8'));if(manifest.version!==1||manifest.id!==id||manifest.sourceHash!==hash(csv)||manifest.mappingHash!==hash(mappingBytes)||!Number.isSafeInteger(manifest.rows)||manifest.rows<1||![',',';','\t'].includes(manifest.delimiter)||typeof manifest.actor!=='string'||!/^[-A-Za-z0-9._]{1,36}$/.test(manifest.actor))throw Error('Staged job integrity check failed');
 const mapping=JSON.parse(mappingBytes.toString('utf8'));
 if(mapping?.preset==='lead-sheet-v1'&&mapping.checksum!==manifest.sourceHash)throw Error('Staged job integrity check failed');
 const plan=planEspoCsv(new TextDecoder('utf-8',{fatal:true}).decode(csv),mapping,{delimiter:manifest.delimiter});if(plan.summary.blocked||plan.summary.rows!==manifest.rows)throw Error('Staged job integrity check failed');
 return {manifest,plan};
}

// The manifest remains after source retirement and is kept in the private job directory.
export async function csvJobOwner(root,id){
 if(!idPattern.test(id))throw Error('Invalid job identifier');await privateDirectory(root);const dir=join(root,id);await privateDirectory(dir);
 const manifest=JSON.parse((await readBounded(join(dir,'manifest.json'),8192)).toString('utf8'));
 if(manifest.version!==1||manifest.id!==id||typeof manifest.actor!=='string'||!/^[-A-Za-z0-9._]{1,36}$/.test(manifest.actor))throw Error('Invalid job owner');return manifest.actor;
}

// Discovery returns opaque IDs only. Incomplete intents do not prove the writer stopped.
export async function discoverCsvJobs(root,actor,after=''){
 await privateDirectory(root);if(typeof actor!=='string'||!/^[-A-Za-z0-9._]{1,36}$/.test(actor))throw Error('Invalid job owner');
 if(after&&!idPattern.test(after))throw Error('Invalid discovery cursor');const names=[];for await(const entry of await opendir(root)){names.push(entry.name);if(names.length>10000)throw Error('Job directory exceeds discovery limit');}const jobs=new Map();let unavailable=false;
 for(const name of names){if(!idPattern.test(name))continue;try{const owner=await csvJobOwner(root,name);if(owner===actor)jobs.set(name,'available');}catch{unavailable=true;}}
 for(const name of names){const match=/^\.stage-intent-([0-9a-f-]{36})\.json$/.exec(name);if(!match||!idPattern.test(match[1]))continue;try{const value=JSON.parse((await readBounded(join(root,name),8192)).toString('utf8'));if(value.version!==1||value.id!==match[1]||typeof value.actor!=='string'||!/^[-A-Za-z0-9._]{1,36}$/.test(value.actor)||!/^[a-f0-9]{64}$/.test(value.sourceHash)||!/^[a-f0-9]{64}$/.test(value.mappingHash)||![',',';','\t'].includes(value.delimiter))throw Error('Invalid intent');if(value.actor===actor){try{const owner=await csvJobOwner(root,value.id);if(owner!==actor)continue;}catch{}jobs.set(value.id,'staging-uncertain');}}catch{unavailable=true;}}
 for(const name of names){const match=/^\.stage-recovery-([0-9a-f-]{36})\.intent$/.exec(name);if(!match||!idPattern.test(match[1]))continue;const id=match[1];try{const value=JSON.parse((await readBounded(join(root,name),8192)).toString('utf8'));if(value.version!==1||value.id!==id||typeof value.actor!=='string'||!/^[-A-Za-z0-9._]{1,36}$/.test(value.actor)||!/^[a-f0-9]{64}$/.test(value.fingerprint))throw Error('Invalid stage recovery');if(value.actor!==actor){if(jobs.has(id)){jobs.delete(id);unavailable=true;}continue;}try{if(await csvJobOwner(root,id)!==actor)throw Error('Stage owner changed');await assertStageRecoverySettled(root,id);}catch{jobs.set(id,'staging-uncertain');}}catch{jobs.delete(id);unavailable=true;}}
 for(const name of names){const match=/^\.stage-deleted-([0-9a-f-]{36})\.json$/.exec(name);if(!match||!idPattern.test(match[1]))continue;const id=match[1];try{const value=JSON.parse((await readBounded(join(root,name),8192)).toString('utf8'));if(value.version!==1||value.id!==id||typeof value.actor!=='string'||!/^[-A-Za-z0-9._]{1,36}$/.test(value.actor)||!/^[a-f0-9]{64}$/.test(value.sourceHash)||!/^[a-f0-9]{64}$/.test(value.mappingHash))throw Error('Invalid deletion reservation');if(value.actor!==actor){if(jobs.has(id)){jobs.delete(id);unavailable=true;}continue;}let state='deletion-uncertain';try{const done=JSON.parse((await readBounded(join(root,`.stage-deleted-${id}.done`),8192)).toString('utf8'));if(done.version!==1||done.id!==id||done.actor!==value.actor||done.sourceHash!==value.sourceHash||done.mappingHash!==value.mappingHash)throw Error('Invalid deletion completion');try{await lstat(join(root,id));unavailable=true;}catch(error){if(error?.code!=='ENOENT')throw error;state='deleted';}}catch(error){if(error?.code!=='ENOENT')unavailable=true;}jobs.set(id,state);}catch{jobs.delete(id);unavailable=true;}}
 const ordered=[...jobs].sort(([a],[b])=>a<b?-1:a>b?1:0).filter(([id])=>!after||id>after),page=ordered.slice(0,50);return {references:page.map(([id,state])=>({id,state})),next:ordered.length>50?page.at(-1)[0]:'',unavailable};
}

// Progress contains aggregate counts only; incomplete or malformed logs fail closed.
export async function csvJobProgress(root,id){
 if(!idPattern.test(id))throw Error('Invalid job identifier');await privateDirectory(root);await assertStageSettled(root,id);const dir=join(root,id);await privateDirectory(dir);try{const intent=JSON.parse((await readBounded(join(dir,'retention-intent.json'),8192)).toString('utf8'));if(intent.version!==1||intent.id!==id||!Number.isSafeInteger(intent.rows)||intent.rows<1)throw Error('Invalid retention evidence');try{const done=JSON.parse((await readBounded(join(dir,'retention-complete.json'),8192)).toString('utf8'));if(done.version!==1||done.id!==id||done.sourceHash!==intent.sourceHash||done.mappingHash!==intent.mappingHash)throw Error('Invalid retention evidence');return {id,phase:'archived',total:intent.rows};}catch(error){if(error?.code==='ENOENT')return {id,phase:'retention-pending',total:intent.rows};throw error;}}catch(error){if(error?.code!=='ENOENT')throw error;}
 const {manifest}=await loadCsvJob(root,id);let data;try{data=await readBounded(join(root,id,'progress.jsonl'),2*1024*1024);}catch(error){if(error?.code==='ENOENT'){try{await loadCsvJobRequest(root,id,manifest);return {id,phase:'queued',total:manifest.rows};}catch(requestError){if(requestError?.code==='ENOENT')return {id,phase:'staged',total:manifest.rows};return {id,phase:'unknown',total:manifest.rows};}}throw error;}
 const lines=data.toString('utf8').split('\n');if(lines.pop()!=='')return {id,phase:'unknown',total:manifest.rows};let last;try{for(const line of lines){const item=JSON.parse(line);if(!['starting','review','import','paused','access-revoked','complete','uncertain','conflict','busy'].includes(item.phase))throw Error('Invalid progress');last=item;}}catch{return {id,phase:'unknown',total:manifest.rows};}
 if(!last)return {id,phase:'unknown',total:manifest.rows};const result={id,phase:last.phase,total:manifest.rows};for(const key of ['processed','created','existing','conflicts','uncertain','busy'])if(last[key]!==undefined){if(!Number.isSafeInteger(last[key])||last[key]<0||last[key]>manifest.rows)return {id,phase:'unknown',total:manifest.rows};result[key]=last[key];}return result;
}

// Publish an explicit, hash-bound request atomically; a partial marker never starts a worker.
export async function requestCsvJob(root,id,actor){
 await assertStageSettled(root,id);const {manifest}=await loadCsvJob(root,id);if(actor!==manifest.actor)throw Error('Only the job owner can request execution');const dir=join(root,id),tmp=join(dir,`request-${randomUUID()}.tmp`),path=join(dir,'request.json');
 const request={version:1,id,actor,sourceHash:manifest.sourceHash,mappingHash:manifest.mappingHash,accepted:true},operation=await open(join(dir,'operation.lock'),constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600);
 try{await writePrivate(tmp,JSON.stringify(request));try{await link(tmp,path);await syncDirectory(dir);}catch(error){if(error?.code!=='EEXIST')throw error;await loadCsvJobRequest(root,id,manifest);}}finally{await unlink(tmp).catch(()=>{});await operation.close();await unlink(join(dir,'operation.lock'));}return {id,phase:'queued'};
}
export async function loadCsvJobRequest(root,id,knownManifest){
 const manifest=knownManifest||(await loadCsvJob(root,id)).manifest,raw=await readBounded(join(root,id,'request.json'),8192),request=JSON.parse(raw.toString('utf8'));
 if(request.version!==1||request.id!==id||request.actor!==manifest.actor||request.accepted!==true||request.sourceHash!==manifest.sourceHash||request.mappingHash!==manifest.mappingHash)throw Error('Job request integrity check failed');return request;
}

// Only never-requested jobs may be deleted; execution evidence is retained for recovery.
export async function deleteStagedCsvJob(root,id,actor){
 await assertStageSettled(root,id);const {manifest}=await loadCsvJob(root,id);if(actor!==manifest.actor)throw Error('Only the job owner can delete it');const dir=join(root,id),lock=await open(join(dir,'operation.lock'),constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600);let moved=false;const tomb=join(root,`.deleted-${randomUUID()}`);
 try{for(const name of ['request.json','progress.jsonl','journal.jsonl','journal.jsonl.lock']){try{await lstat(join(dir,name));throw Error('Only an unrequested job can be deleted');}catch(error){if(error?.code!=='ENOENT')throw error;}}const reservation={version:1,id,actor,sourceHash:manifest.sourceHash,mappingHash:manifest.mappingHash},reservationPath=join(root,`.stage-deleted-${id}.json`);await writePrivate(reservationPath,JSON.stringify(reservation));await syncDirectory(root);await rename(dir,tomb);moved=true;await syncDirectory(root);await rm(tomb,{recursive:true,force:true});await syncDirectory(root);await writePrivate(join(root,`.stage-deleted-${id}.done`),JSON.stringify(reservation));await syncDirectory(root);return {id,deleted:true};}
 finally{await lock.close();if(!moved)await unlink(join(dir,'operation.lock'));}
}

// Inspection cannot prove that any process or delayed request has stopped.
async function deletionEvidence(root,id,actor){
 await privateDirectory(root);if(!idPattern.test(id)||typeof actor!=='string'||!/^[-A-Za-z0-9._]{1,36}$/.test(actor))throw Error('Invalid deletion review');
 const reservation=JSON.parse((await readBounded(join(root,`.stage-deleted-${id}.json`),8192)).toString('utf8'));
 if(reservation.version!==1||reservation.id!==id||reservation.actor!==actor||!/^[a-f0-9]{64}$/.test(reservation.sourceHash)||!/^[a-f0-9]{64}$/.test(reservation.mappingHash))throw Error('Deletion evidence unavailable');
 try{await lstat(join(root,`.stage-deleted-${id}.done`));throw Error('Deletion already completed');}catch(error){if(error?.code!=='ENOENT')throw error;}
 try{await lstat(join(root,`.stage-intent-${id}.json`));throw Error('Staging intent requires review');}catch(error){if(error?.code!=='ENOENT')throw error;}
 const names=[];for await(const entry of await opendir(root)){names.push(entry.name);if(names.length>10000)throw Error('Job directory exceeds inspection limit');}
 const candidates=[];let unattributed=false;
 for(const name of names){if(name!==id&&!/^\.deleted-[0-9a-f-]{36}$/.test(name))continue;const dir=join(root,name);await privateDirectory(dir);let manifest;try{manifest=JSON.parse((await readBounded(join(dir,'manifest.json'),8192)).toString('utf8'));}catch{unattributed=true;continue;}if(manifest.id!==id){if(name===id)throw Error('Deletion identity changed');continue;}if(manifest.version!==1||manifest.actor!==actor||manifest.sourceHash!==reservation.sourceHash||manifest.mappingHash!==reservation.mappingHash)throw Error('Deletion identity changed');
  const files=await readdirPrivate(dir);if(files.some(file=>!['source.csv','mapping.json','manifest.json','operation.lock'].includes(file)))throw Error('Deletion directory contains unexpected evidence');
  const state=async(file,expected,max)=>{try{return hash(await readBounded(join(dir,file),max))===expected?'matching':'mismatch';}catch(error){if(error?.code==='ENOENT')return 'absent';throw error;}};
  const source=await state('source.csv',reservation.sourceHash,20*1024*1024),mapping=await state('mapping.json',reservation.mappingHash,65536);if(source==='mismatch'||mapping==='mismatch')throw Error('Deletion file changed');candidates.push({name,source,mapping});
 }
 if(candidates.length>1)throw Error('Multiple deletion directories require review');return {id,location:candidates[0]?(candidates[0].name===id?'original':'tomb'):'absent',source:candidates[0]?.source||'absent',mapping:candidates[0]?.mapping||'absent',unattributed,fingerprint:hash(JSON.stringify({reservation,candidate:candidates[0]?.name||''}))};
}
export async function inspectCsvDeletion(root,id,actor){const {fingerprint,...evidence}=await deletionEvidence(root,id,actor);return evidence;}
async function readdirPrivate(dir,limit=20){const names=[];for await(const entry of await opendir(dir)){names.push(entry.name);if(names.length>limit)throw Error('Deletion directory needs review');}return names;}
async function releaseOwnedLock(handle,path){
 try{const held=await handle.stat(),current=await lstat(path);if(held.dev!==current.dev||held.ino!==current.ino)throw Error('Recovery lock ownership changed');await handle.close();await unlink(path);}catch(error){await handle.close().catch(()=>{});throw error;}
}
export async function recoverCsvDeletion(root,id,actor,confirmed,revalidate){
 if(confirmed!==true)throw Error('Explicit operator confirmation required');const initial=await deletionEvidence(root,id,actor);if(initial.unattributed)throw Error('Unattributed deletion directories need review');
 const guardPath=join(root,`.deletion-recovery-${id}.lock`),guard=await open(guardPath,constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600);let worker,release=true;
 try{await guard.writeFile(JSON.stringify({version:1,id,actor}));await guard.sync();await syncDirectory(root);worker=await open(join(root,'worker.lock'),constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600);await worker.writeFile(JSON.stringify({kind:'csv-deletion-recovery',id,actor}));await worker.sync();await syncDirectory(root);
  const current=await deletionEvidence(root,id,actor);if(current.unattributed||JSON.stringify(current)!==JSON.stringify(initial))throw Error('Deletion evidence changed');if(typeof revalidate!=='function'||!await revalidate())throw Error('Administrator access changed');
  const reservation=JSON.parse((await readBounded(join(root,`.stage-deleted-${id}.json`),8192)).toString('utf8'));await writePrivate(join(root,`.stage-deleted-${id}.recovery`),JSON.stringify({version:1,id,actor,confirmedStoppedAndExclusive:true,location:current.location}));release=false;await syncDirectory(root);
  const final=await deletionEvidence(root,id,actor);if(final.unattributed||JSON.stringify(final)!==JSON.stringify(current)||!await revalidate())throw Error('Deletion evidence or access changed');
  if(current.location!=='absent'){const names=await readdirPrivate(root,10000);let target;if(current.location==='original')target=join(root,id);else{for(const name of names){if(!/^\.deleted-[0-9a-f-]{36}$/.test(name))continue;try{const manifest=JSON.parse((await readBounded(join(root,name,'manifest.json'),8192)).toString('utf8'));if(manifest.id===id){if(target)throw Error('Deletion directory changed');target=join(root,name);}}catch{throw Error('Deletion directory changed');}}if(!target)throw Error('Deletion directory changed');}await rm(target,{recursive:true,force:true});await syncDirectory(root);}
  await writePrivate(join(root,`.stage-deleted-${id}.done`),JSON.stringify(reservation));await syncDirectory(root);release=true;return {id,phase:'deleted'};
 }finally{try{if(worker){if(release)await releaseOwnedLock(worker,join(root,'worker.lock'));else await worker.close();}}catch(error){release=false;throw error;}finally{if(release)await releaseOwnedLock(guard,guardPath);else await guard.close();if(release)await syncDirectory(root);}}
}

// Operators must independently stop all staging writers and delayed requests.
async function stageRecoveryEvidence(root,id,actor){
 await privateDirectory(root);await assertStageNotDeleted(root,id);if(!idPattern.test(id))throw Error('Invalid staging identity');
 const bytes=await readBounded(join(root,`.stage-intent-${id}.json`),8192),intent=JSON.parse(bytes.toString('utf8'));if(intent.version!==1||intent.id!==id||intent.actor!==actor||!/^[a-f0-9]{64}$/.test(intent.sourceHash)||!/^[a-f0-9]{64}$/.test(intent.mappingHash)||![',',';','\t'].includes(intent.delimiter))throw Error('Staging evidence unavailable');
 const {manifest}=await loadCsvJob(root,id);if(manifest.actor!==actor||manifest.sourceHash!==intent.sourceHash||manifest.mappingHash!==intent.mappingHash||manifest.delimiter!==intent.delimiter)throw Error('Staging evidence changed');
 const files=await readdirPrivate(join(root,id));if(files.some(name=>!['source.csv','mapping.json','manifest.json'].includes(name)))throw Error('Staging contains unexpected evidence');
 return {id,rows:manifest.rows,fingerprint:hash(bytes)};
}
export async function inspectCsvStageRecovery(root,id,actor){await assertStageRecoverySettled(root,id);const {fingerprint,...evidence}=await stageRecoveryEvidence(root,id,actor);return evidence;}
export async function recoverCsvStage(root,id,actor,confirmed,revalidate){
 if(confirmed!==true)throw Error('Explicit operator confirmation required');await assertStageRecoverySettled(root,id);const initial=await stageRecoveryEvidence(root,id,actor),guardPath=join(root,`.stage-recovery-${id}.lock`),guard=await open(guardPath,constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600);let worker,release=true;
 try{await guard.writeFile(JSON.stringify({version:1,id,actor}));await guard.sync();await syncDirectory(root);worker=await open(join(root,'worker.lock'),constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600);await worker.writeFile(JSON.stringify({kind:'csv-stage-recovery',id,actor}));await worker.sync();await syncDirectory(root);
  const current=await stageRecoveryEvidence(root,id,actor);if(JSON.stringify(initial)!==JSON.stringify(current)||typeof revalidate!=='function'||!await revalidate())throw Error('Staging evidence or access changed');
  await writePrivate(join(root,`.stage-recovery-${id}.intent`),JSON.stringify({version:1,id,actor,fingerprint:current.fingerprint,confirmedStoppedAndExclusive:true}));release=false;await syncDirectory(root);
  const final=await stageRecoveryEvidence(root,id,actor);if(JSON.stringify(final)!==JSON.stringify(current)||!await revalidate())throw Error('Staging evidence or access changed');
  await unlink(join(root,`.stage-intent-${id}.json`));await syncDirectory(root);await writePrivate(join(root,`.stage-recovery-${id}.done`),JSON.stringify({version:1,id,actor,fingerprint:current.fingerprint}));await syncDirectory(root);release=true;return {id,phase:'staged',rows:current.rows};
 }finally{try{if(worker){if(release)await releaseOwnedLock(worker,join(root,'worker.lock'));else await worker.close();}}catch(error){release=false;throw error;}finally{if(release)await releaseOwnedLock(guard,guardPath);else await guard.close();if(release)await syncDirectory(root);}}
}
