import {pathToFileURL} from 'node:url';
import {readBounded} from './espo-lead-review.mjs';
import {planEspoCsv} from './espo-lead-plan.mjs';
import {leadPayload,sameSource} from './espo-lead-import.mjs';
import {appwriteTarget} from './espo-target-review.mjs';

export async function inspectJournal(text,plan,target){
 if(plan.summary.blocked||plan.candidates.length!==plan.summary.rows||plan.candidates.some(candidate=>!candidate.lead))throw Error('Invalid source plan');
 if(text&&!text.endsWith('\n'))throw Error('Incomplete journal');
 const batch=new Map(plan.candidates.map(candidate=>[candidate.id,candidate]));
 if(batch.size!==plan.candidates.length)throw Error('Duplicate source identity');
 let pending=null,confirmed=0;const seen=new Set();
 for(const line of text.split('\n').filter(Boolean)){
  let entry;try{entry=JSON.parse(line);}catch{throw Error('Invalid journal');}
  if(!entry||Object.keys(entry).sort().join(',')!=='event,fingerprint,id'||!batch.has(entry.id)||typeof entry.fingerprint!=='string')throw Error('Invalid journal');
  const candidate=batch.get(entry.id),expected=JSON.parse(leadPayload(candidate).details).espo.fingerprint;
  if(entry.fingerprint!==expected)throw Error('Journal source mismatch');
  if(entry.event==='intent'&&!pending&&!seen.has(entry.id)){pending=entry;seen.add(entry.id);}
  else if(entry.event==='confirmed'&&pending&&pending.id===entry.id&&pending.fingerprint===entry.fingerprint){pending=null;confirmed++;}
  else throw Error('Invalid journal sequence');
 }
 const result={sourceRows:plan.summary.rows,confirmed,pending:pending?1:0,pendingMatchesTarget:0,pendingAbsent:0,pendingConflict:0};
 if(pending){const current=await target.getLead(pending.id);if(!current)result.pendingAbsent++;else if(sameSource(current,batch.get(pending.id)))result.pendingMatchesTarget++;else result.pendingConflict++;}
 return result;
}
export async function main(args,env=process.env){
 let file='',mappingPath='',journalPath='';
 for(let i=0;i<args.length;i++){
  if(args[i]==='--file'&&args[i+1]&&!file)file=args[++i];
  else if(args[i]==='--mapping'&&args[i+1]&&!mappingPath)mappingPath=args[++i];
  else if(args[i]==='--journal'&&args[i+1]&&!journalPath)journalPath=args[++i];
  else throw Error('Invalid arguments');
 }
 if(!file||!mappingPath||!journalPath)throw Error('Invalid arguments');
 const decoder=new TextDecoder('utf-8',{fatal:true}),[csv,mapping,journal]=await Promise.all([readBounded(file,50*1024*1024),readBounded(mappingPath,256*1024),readBounded(journalPath,4*1024*1024)]);
 return inspectJournal(decoder.decode(journal),planEspoCsv(decoder.decode(csv),JSON.parse(decoder.decode(mapping))),appwriteTarget({endpoint:env.APPWRITE_ENDPOINT,project:env.APPWRITE_PROJECT_ID,key:env.APPWRITE_API_KEY,database:env.APPWRITE_DATABASE_ID}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main(process.argv.slice(2)).then(report=>console.log(JSON.stringify(report))).catch(()=>{console.error('Journal inspection failed. Stop the importer and verify the private inputs and target before recovery.');process.exitCode=1;});
