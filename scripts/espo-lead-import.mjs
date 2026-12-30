import {createHash} from 'node:crypto';
import {sheetSource} from './lead-sheet.mjs';

const hash=value=>createHash('sha256').update(value).digest('hex');
function phoneKey(value){
 const phone=value.normalize('NFKC').trim().replace(/^p:\s*/i,'');
 if(!/^\+?[0-9\s().-]+$/.test(phone))return '';
 const digits=phone.replace(/[^0-9]/g,''),key=phone.startsWith('00')?digits.slice(2):digits;
 return /^[0-9]{7,15}$/.test(key)?key:'';
}
function fingerprint(candidate){return hash(JSON.stringify([candidate.source.system,candidate.source.id,candidate.source.raw,candidate.lead]));}
function provenance(candidate){return {kind:'espo-lead-v1',system:candidate.source.system,id:candidate.source.id,fingerprint:fingerprint(candidate),raw:JSON.parse(candidate.source.raw),mapped:candidate.lead};}
export function leadPayload(candidate){
 const {lead}=candidate,details=JSON.stringify({espo:provenance(candidate)});
 if(Buffer.byteLength(details)>65536)throw new Error('Provenance exceeds target field limit');
 return {name:lead.name,email:lead.email,phone:lead.phone,emailKey:lead.email.trim().toLowerCase(),phoneKey:phoneKey(lead.phone),service:lead.service,country:lead.country,source:lead.source,stage:lead.stage,owner:lead.owner,priority:'Normal',nextFollowUp:'',details,version:1};
}
export function sameSource(existing,candidate){
 try{const espo=JSON.parse(existing.details).espo;return espo.kind==='espo-lead-v1'&&espo.system===candidate.source.system&&espo.id===candidate.source.id&&espo.fingerprint===fingerprint(candidate)&&hash(JSON.stringify([espo.system,espo.id,JSON.stringify(espo.raw),espo.mapped]))===espo.fingerprint;}catch{return false;}
}
export function eligible(staff){return staff?.active===true&&!staff.revocationPending&&['owner','admin','manager','counselor'].includes(staff.role)&&!(staff.role==='manager'&&staff.managerScope&&staff.managerScope!=='global');}
async function assess(candidate,target,batch){
 const payload=leadPayload(candidate),existing=await target.getLead(candidate.id);
 if(existing)return {result:sameSource(existing,candidate)?'existing':'identity-conflict',payload};
 const [staff,emailMatches,phoneMatches]=await Promise.all([
  payload.owner?target.getStaff(payload.owner):null,
  payload.emailKey?target.findContacts('emailKey',payload.emailKey):[],
  payload.phoneKey?target.findContacts('phoneKey',payload.phoneKey):[],
 ]);
 if(payload.owner&&(!eligible(staff)||(candidate.source.system===sheetSource&&
    (staff.role!=='counselor'||staff.$id!==payload.owner))))return {result:'invalid-owner',payload};
 for(const contacts of [emailMatches,phoneMatches]){
  if(!Array.isArray(contacts))throw new Error('Contact review incomplete');
  if(contacts.some(contact=>!batch.has(contact.$id)||!sameSource(contact,batch.get(contact.$id))))return {result:'contact-conflict',payload};
 }
 return {result:'ready',payload};
}
// Bounded live scan accelerates review; writes still perform fresh scoped checks.
export async function snapshotTarget(target,{onDocument}={}){
 const documents=new Map(),emails=new Map(),phones=new Map(),staff=new Map();let cursor='',bytes=0,total;
 function add(index,key,document){if(!key)return;const matches=index.get(key)||[];if(!matches.includes(document))matches.push(document);index.set(key,matches);}
 while(true){
  const response=await target.scanLeadPage(cursor);
  const page=Array.isArray(response)?response:response?.documents;
  if(!Array.isArray(page)||page.length>100)throw Error('Target scan incomplete');
  if(!Array.isArray(response)){
   if(total===undefined)total=response.total;
   if(!Number.isSafeInteger(total)||total<0||total>10000||response.total!==total||page.length!==Math.min(100,total-documents.size))
    throw Error('Target count changed or incomplete page');
  }else if(total!==undefined)throw Error('Missing target count');
  for(const document of page){
   const id=document?.$id;if(typeof id!=='string'||!id||documents.has(id)||(cursor&&id<=cursor))throw Error('Target scan invalid');
   if(documents.size>=10000)throw Error('Target scan limit exceeded');
   bytes+=Buffer.byteLength(JSON.stringify(document));if(bytes>64*1024*1024)throw Error('Target scan limit exceeded');
   documents.set(id,document);cursor=id;
   onDocument?.(document);
   for(const value of [document.email,document.emailKey])if(typeof value==='string')add(emails,value.trim().toLowerCase(),document);
   if(typeof document.phone==='string')add(phones,phoneKey(document.phone),document);
   if(typeof document.phoneKey==='string')add(phones,document.phoneKey,document);
  }
  if(page.length<100)break;
 }
 return {
  getLead:async id=>documents.get(id)||null,
  getStaff:id=>{if(!staff.has(id))staff.set(id,target.getStaff(id));return staff.get(id);},
  findContacts:async(field,key)=>{if(field==='emailKey')return emails.get(key)||[];if(field==='phoneKey')return phones.get(key)||[];throw Error('Invalid contact field');},
 };
}
// A 409 is a definitive lock conflict; timeouts and other failures are not retried.
export async function acquireWhenAvailable(lock){
 for(let attempt=0;attempt<5;attempt++){
  try{await lock.acquire();return true;}catch(error){
   if(error?.status!==409)throw error;
   if(attempt===4)return false;
   await new Promise(resolve=>setTimeout(resolve,100*(attempt+1)));
  }
 }
 return false;
}
// Create only. Never retry an uncertain write without operator reconciliation.
export async function importEspoPlan(plan,target,{apply=false,journal,onProgress,shouldPause,onAssessment}={}){
 if(plan.summary.blocked||plan.candidates.length!==plan.summary.rows||plan.candidates.some(candidate=>!candidate.lead))throw new Error('The entire plan must be valid before import');
 if(apply&&(!journal||typeof journal.begin!=='function'||typeof journal.intent!=='function'||typeof journal.confirm!=='function'||typeof journal.finish!=='function'||typeof journal.assertClear!=='function'||typeof journal.owner!=='string'||typeof target.lockFor!=='function'))throw new Error('Durable journal and CRM locks required');
 const batch=new Map(plan.candidates.map(candidate=>[candidate.id,candidate]));
 if(batch.size!==plan.candidates.length)throw new Error('Duplicate target identity');
 const results={rows:plan.summary.rows,ready:0,existing:0,conflicts:0,created:0,uncertain:0,busy:0};
 let next=0,reviewed=0,lastReport=0;
 function report(phase,processed,force=false){
  const now=Date.now();if(!force&&processed%100!==0&&now-lastReport<30000)return;
  lastReport=now;try{onProgress?.({phase,processed,total:results.rows,created:results.created,existing:results.existing,conflicts:results.conflicts,uncertain:results.uncertain,busy:results.busy});}catch{}
 }
 report('review',0,true);
 const preflightTarget=typeof target.scanLeadPage==='function'?await snapshotTarget(target):target;
 async function preflight(){while(next<plan.candidates.length){const candidate=plan.candidates[next++],item=await assess(candidate,preflightTarget,batch);if(item.result==='ready')results.ready++;else if(item.result==='existing')results.existing++;else results.conflicts++;onAssessment?.(candidate.row,item.result);reviewed++;report('review',reviewed);}}
 await Promise.all(Array.from({length:Math.min(6,plan.candidates.length)},preflight));
 report('review',reviewed,true);
 if(!apply||results.conflicts)return results;
 await journal.assertClear();
 let processed=0;report('import',processed,true);
 for(const candidate of plan.candidates){
  if(shouldPause&&await shouldPause()){results.paused=true;break;}
  const hash=fingerprint(candidate);await journal.begin(candidate.id,hash);
  const leadLock=target.lockFor(`lead:${candidate.id}`,journal.owner),staffLock=target.lockFor('staff:access',journal.owner);
  if(!await acquireWhenAvailable(leadLock)){await journal.finish(candidate.id,hash);results.busy++;break;}
  if(!await acquireWhenAvailable(staffLock)){await leadLock.release();await journal.finish(candidate.id,hash);results.busy++;break;}
  let release=false,stop=false;
  try{
   const item=await assess(candidate,target,batch);
   if(item.result==='existing')release=true;
   else if(item.result!=='ready'){results.conflicts++;release=true;stop=true;}
   else try{await journal.intent(candidate.id,hash);await target.createLead(candidate.id,item.payload);await journal.confirm(candidate.id,hash);results.created++;release=true;}
   catch{results.uncertain++;stop=true;}
  }finally{if(release){await staffLock.release();await leadLock.release();await journal.finish(candidate.id,hash);}}
  if(stop)break;
  processed++;report('import',processed);
 }
 report(results.paused?'paused':'import',processed,true);

 return results;
}

// A retained target lock signals that an operator must reconcile an interrupted import.
export async function coordinatedImport(plan,target,journal,lock,{onProgress,shouldPause}={}){
 await lock.acquire();
 let release=false;
 try{
  const result=await importEspoPlan(plan,target,{apply:true,journal,onProgress,shouldPause});
  release=result.conflicts===0&&result.uncertain===0;
  return result;
 }finally{if(release)await lock.release();}
}
