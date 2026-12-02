import {createHash} from 'node:crypto';
import {AppwriteError,createDocument,getDocument,listDocuments,query} from '~/lib/appwrite.server';
import {allow,field,leadFor,serialized,staffAccessLock,UnconfirmedMutation} from './crm.server';
import {isRestrictedManager,type Activity,type Staff} from './domain';
const validId=(id:string)=>/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(id);
const revisionId=(noteId:string,version:number)=>createHash('sha256').update(`note-revision:${noteId}:${version}`).digest('hex').slice(0,36);
async function noteContext(staff:Staff,leadId:string,noteId:string){
 const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.active&&!actor.revocationPending&&!isRestrictedManager(actor));await leadFor(actor,leadId);
 const original=await getDocument<Activity>('activities',noteId);if(original.entityId!==leadId||original.entityType!=='lead'||original.event!=='Note added')throw new Response('Note not found.',{status:404});
 return {actor,original};
}
export async function noteHistory(staff:Staff,leadId:string,noteId:string){
 if(!validId(leadId)||!validId(noteId))throw new Response('Invalid note.',{status:400});
 const {original}=await noteContext(staff,leadId,noteId);let value;try{value=JSON.parse(original.details);}catch{throw new Response('Note requires review.',{status:409});}
 if(typeof value.note!=='string')throw new Response('Note requires review.',{status:409});
 const history=[{version:0,note:value.note,reason:'',actor:original.actor}];
 const records:(Activity|null)[]=[];
 for(let start=1;start<=100;start+=10){const ids=Array.from({length:10},(_,i)=>revisionId(noteId,start+i));const result=await listDocuments<Activity>('activities',[query('equal','$id',ids),query('limit',undefined,[10])]);const found=new Map(result.documents.map(item=>[item.$id,item]));if(result.total!==result.documents.length||found.size!==result.documents.length||result.documents.some(item=>!ids.includes(item.$id)))throw new Response('Note history query was incomplete. Reconciliation is required.',{status:503});records.push(...ids.map(id=>found.get(id)??null));}
 let gap=false;
 for(let version=1;version<=100;version++){const item=records[version-1];if(!item){gap=true;continue;}if(gap)throw new Response('Note history has a missing revision and requires reconciliation.',{status:503});let details;try{details=JSON.parse(item.details);}catch{throw new Response('Note history requires reconciliation.',{status:503});}if(item.entityId!==leadId||item.entityType!=='lead'||item.event!=='Note corrected'||details.noteId!==noteId||details.version!==version||typeof details.note!=='string'||typeof details.reason!=='string')throw new Response('Note history requires reconciliation.',{status:503});history.push({version,note:details.note,reason:details.reason,actor:item.actor});}
 const fresh=await noteContext(staff,leadId,noteId);
 if(fresh.original.details!==original.details||fresh.original.actor!==original.actor)throw new Response('The original note changed. Reload its history.',{status:409});
 return history;
}
export async function correctNote(staff:Staff,leadId:string,noteId:string,form:FormData){
 if(!validId(leadId)||!validId(noteId))throw new Response('Invalid note.',{status:400});
 const note=field(form,'note',5000),reason=field(form,'reason',1000),expected=field(form,'version',3);
 if(!note||!reason||!/^\d{1,3}$/.test(expected)||Number(expected)>=100)throw new Response('Enter a correction, reason and current note version.',{status:400});
 return serialized(`lead:${leadId}`,()=>serialized(staffAccessLock,()=>serialized(`note:${noteId}`,async()=>{
  const {actor}=await noteContext(staff,leadId,noteId),history=await noteHistory(actor,leadId,noteId),head=history.at(-1)!;
  if(head.version!==Number(expected))throw new Response('This note changed. Reload its history.',{status:409});
  const version=head.version+1,id=revisionId(noteId,version),data={actor:actor.$id,entityId:leadId,entityType:'lead',event:'Note corrected',details:JSON.stringify({noteId,version,note,reason})};
  try{return await createDocument('activities',data,id);}catch(error){
   try{const saved=await getDocument<Activity>('activities',id);if(saved.actor===data.actor&&saved.entityId===leadId&&saved.event===data.event&&saved.details===data.details)return saved;}catch{}
   if(error instanceof AppwriteError&&[400,401,403,404,422].includes(error.status))throw error;
   throw new UnconfirmedMutation('Note correction could not be confirmed. Ask an administrator to reconcile before retrying.');
  }
 })));
}
