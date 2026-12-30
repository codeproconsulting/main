import {pathToFileURL} from 'node:url';
import {readBounded} from './espo-lead-review.mjs';
import {planEspoCsv} from './espo-lead-plan.mjs';
import {leadPayload,sameSource} from './espo-lead-import.mjs';
import {appwriteTarget} from './espo-target-review.mjs';

export function journalState(text,plan,{tracks}={}){
 if(plan.summary.blocked||plan.candidates.length!==plan.summary.rows||plan.candidates.some(candidate=>!candidate.lead))throw Error('Invalid source plan');
 if(!text||!text.endsWith('\n'))throw Error('Incomplete journal');
 const batch=new Map(plan.candidates.map(candidate=>[candidate.id,candidate]));
 if(batch.size!==plan.candidates.length)throw Error('Duplicate source identity');
 const lines=text.split('\n').filter(Boolean);let run;
 try{run=JSON.parse(lines.shift());}catch{throw Error('Invalid journal');}
 const bound=tracks&&run&&Object.hasOwn(run,'context');
 if(bound&&(typeof run.context!=='string'||!/^[a-f0-9]{64}$/.test(run.context)))throw Error('Invalid catch-up binding');
 if(!run||Object.keys(run).sort().join(',')!==(bound?'context,event,owner,sourceSystem':'event,owner,sourceSystem')||run.event!=='run'||typeof run.owner!=='string'||!/^[a-f0-9-]{36}$/i.test(run.owner)||typeof run.sourceSystem!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(run.sourceSystem)||plan.candidates.some(candidate=>candidate.source.system!==run.sourceSystem))throw Error('Invalid run identity');
 let pending=null;const confirmedIds=new Set(),seen=new Set(),confirmations=new Map();
 for(const line of lines){
  let entry;try{entry=JSON.parse(line);}catch{throw Error('Invalid journal');}
  const withProof=tracks&&entry?.event==='begin'&&Object.hasOwn(entry,'proof');
  if(!entry||Object.keys(entry).sort().join(',')!==(withProof?'event,fingerprint,id,proof':'event,fingerprint,id')||!batch.has(entry.id)||typeof entry.fingerprint!=='string')throw Error('Invalid journal');
  if(entry.event==='begin'&&Boolean(bound)!==Boolean(withProof))throw Error('Missing catch-up evidence');
  if(withProof){
   const p=entry.proof;
   if(!p||p.context!==run.context||Object.keys(p).sort().join(',')!=='action,after,before,context'||!['create','update'].includes(p.action)||
    ![p.before,p.after,p.context].every(x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x))||p.before===p.after)throw Error('Invalid write proof');
  }
  const expected=JSON.parse(leadPayload(batch.get(entry.id)).details).espo.fingerprint;
  const track=tracks?.get(entry.id);
  const prior=track&&[JSON.parse(leadPayload(track.base).details).espo.fingerprint,...track.updates.map(x=>x.fingerprint)];
  if(entry.fingerprint!==expected&&!prior?.includes(entry.fingerprint))throw Error('Journal source mismatch');
  if(entry.event==='begin'&&!pending&&!seen.has(entry.id)){pending={...entry,stage:'begin'};seen.add(entry.id);}
  else if(pending&&pending.id===entry.id&&pending.fingerprint===entry.fingerprint){
   if(entry.event==='intent'&&pending.stage==='begin')pending.stage='intent';
   else if(entry.event==='confirmed'&&pending.stage==='intent'){pending.stage='confirmed';confirmedIds.add(entry.id);confirmations.set(entry.id,entry.fingerprint);}
   else if(entry.event==='finished'&&(pending.stage==='begin'||pending.stage==='confirmed'))pending=null;
   else throw Error('Invalid journal sequence');
  }else throw Error('Invalid journal sequence');
 }
 return {run,batch,pending,confirmedIds,confirmations};
}

export async function inspectJournal(text,plan,target,matches=sameSource,options){
 const {run,batch,pending,confirmedIds}=journalState(text,plan,options);
 const result={sourceRows:plan.summary.rows,confirmed:confirmedIds.size,pending:pending?1:0,pendingPhase:pending?.stage??'none',pendingMatchesTarget:0,pendingAbsent:0,pendingConflict:0,importLock:'absent',leadLock:'absent',staffLock:'absent'};
 async function lockState(key){const current=await target.getLock(key);if(!current)return 'absent';return current.key===key&&current.owner===run.owner?'this-run':'other';}
 result.importLock=await lockState(`espo-import:${run.sourceSystem}`);
 if(pending){
  const [current,leadLock,staffLock]=await Promise.all([target.getLead(pending.id),lockState(`lead:${pending.id}`),lockState('staff:access')]);
  result.leadLock=leadLock;result.staffLock=staffLock;
  if(!current)result.pendingAbsent++;else if(matches(current,batch.get(pending.id)))result.pendingMatchesTarget++;else result.pendingConflict++;
 }
 return result;
}
export async function main(args,env=process.env){
 let file='',mappingPath='',journalPath='',delimiter=',';
 for(let i=0;i<args.length;i++){
  if(args[i]==='--file'&&args[i+1]&&!file)file=args[++i];
  else if(args[i]==='--mapping'&&args[i+1]&&!mappingPath)mappingPath=args[++i];
  else if(args[i]==='--journal'&&args[i+1]&&!journalPath)journalPath=args[++i];
  else if(args[i]==='--delimiter'&&args[i+1]){const value=args[++i];delimiter=value==='comma'?',':value==='semicolon'?';':value==='tab'?'\t':'';if(!delimiter)throw Error('Invalid arguments');}
  else throw Error('Invalid arguments');
 }
 if(!file||!mappingPath||!journalPath)throw Error('Invalid arguments');
 const decoder=new TextDecoder('utf-8',{fatal:true}),[csv,mapping,journal]=await Promise.all([readBounded(file,50*1024*1024),readBounded(mappingPath,256*1024),readBounded(journalPath,4*1024*1024)]);
 return inspectJournal(decoder.decode(journal),planEspoCsv(decoder.decode(csv),JSON.parse(decoder.decode(mapping)),{delimiter}),appwriteTarget({endpoint:env.APPWRITE_ENDPOINT,project:env.APPWRITE_PROJECT_ID,key:env.APPWRITE_API_KEY,database:env.APPWRITE_DATABASE_ID}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main(process.argv.slice(2)).then(report=>console.log(JSON.stringify(report))).catch(()=>{console.error('Journal inspection failed. Stop the importer and verify the private inputs and target before recovery.');process.exitCode=1;});
