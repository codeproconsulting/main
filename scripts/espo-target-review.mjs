import {createHash,randomUUID} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {planEspoCsv} from './espo-lead-plan.mjs';
import {readBounded} from './espo-lead-review.mjs';

// This comparison is advisory: the target can change between review and import.
export async function reviewTarget(plan, target) {
 const result={...plan.summary,existingId:0,matchingEmail:0,matchingPhone:0,invalidOwner:0,readyForReview:0};
 const owners=new Map(),emails=new Map(),phones=new Map();
 const cached=(map,key,load)=>{if(!map.has(key))map.set(key,load(key));return map.get(key);};
 const candidates=plan.candidates.filter(item=>item.lead);let next=0;
 async function worker(){
  while(next<candidates.length){
   const candidate=candidates[next++],{lead}=candidate;
   const email=lead.email.trim().toLowerCase(),value=lead.phone.normalize('NFKC').trim();
   const digits=/^\+?[0-9\s().-]+$/.test(value)?value.replace(/[^0-9]/g,''):'';
   const phone=digits?(value.startsWith('00')?digits.slice(2):digits):'';
   const key=/^[0-9]{7,15}$/.test(phone)?phone:'';
   const [existing,emailMatch,phoneMatch,owner]=await Promise.all([
    target.getLead(candidate.id),email?cached(emails,email,key=>target.hasContact('emailKey',key)):false,
    key?cached(phones,key,key=>target.hasContact('phoneKey',key)):false,
    lead.owner?cached(owners,lead.owner,key=>target.getStaff(key)):null,
   ]);
   const invalid=Boolean(lead.owner&&(!owner||owner.active!==true||owner.revocationPending||!['owner','admin','manager','counselor'].includes(owner.role)||(owner.role==='manager'&&owner.managerScope&&owner.managerScope!=='global')));
   if(existing)result.existingId++;if(emailMatch)result.matchingEmail++;if(phoneMatch)result.matchingPhone++;if(invalid)result.invalidOwner++;
   if(!existing&&!emailMatch&&!phoneMatch&&!invalid)result.readyForReview++;
  }
 }
 await Promise.all(Array.from({length:Math.min(6,candidates.length)},()=>worker()));
 return result;
}

export function appwriteTarget({endpoint,project,key,database,fetcher=fetch}){
 let url;try{url=new URL(endpoint);}catch{throw new Error('Invalid Appwrite configuration');}
 if(url.username||url.password||url.search||url.hash||(url.protocol!=='https:'&&!(['localhost','127.0.0.1'].includes(url.hostname)&&url.protocol==='http:'))||!project||!key||!database)throw new Error('Invalid Appwrite configuration');
 const base=`${endpoint.replace(/\/$/,'')}/databases/${encodeURIComponent(database)}/collections`;
 async function request(path,method='GET',body){
  const response=await fetcher(base+path,{method,body:body===undefined?undefined:JSON.stringify(body),headers:{'X-Appwrite-Project':project,'X-Appwrite-Key':key,'Content-Type':'application/json'},redirect:'error',signal:AbortSignal.timeout(15000)});
  if(response.status===404&&method==='GET'&&/^\/(leads|staff|locks)\/documents\/[^/?]+$/.test(path)){
   // A missing database, collection or proxy route is not an absent lead or lock.
   let problem;try{problem=await response.json();}catch{}
   if(problem?.type==='document_not_found'||problem?.type==='row_not_found')return null;
  }
  if(!response.ok){const error=new Error('Target request failed');error.status=response.status;throw error;}
  if(method!=='GET')return response.status===204?null:response.json();
  const data=await response.json();
  if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Invalid target response');
  return data;
 }
 const document=async(collection,id)=>{
  const row=await request(`/${collection}/documents/${encodeURIComponent(id)}`);
  if(row!==null&&row.$id!==id)throw Error('Unexpected document identity');
  return row;
 };
 return {
  getLead:id=>document('leads',id),getStaff:id=>document('staff',id),
  getLock(lockKey){
   if(typeof lockKey!=='string'||!lockKey||lockKey.length>256)throw new Error('Invalid lock key');
   return document('locks',createHash('sha256').update(lockKey).digest('hex').slice(0,32));
  },
  // Recovery requires an independently verified stopped owner and exclusive maintenance.
  async releaseOwnedLock(lockKey,lockOwner){
   if(typeof lockOwner!=='string'||!/^[a-f0-9-]{36}$/i.test(lockOwner)||typeof lockKey!=='string'||!lockKey||lockKey.length>256)throw new Error('Invalid lock identity');
   const id=createHash('sha256').update(lockKey).digest('hex').slice(0,32),current=await document('locks',id);
   if(!current)return 'absent';if(current.key!==lockKey||current.owner!==lockOwner)throw new Error('Lock ownership changed');
   await request(`/locks/documents/${id}`,'DELETE');return 'released';
  },
  lockFor(lockKey,lockOwner=randomUUID()){
   if(typeof lockOwner!=='string'||!/^[a-f0-9-]{36}$/i.test(lockOwner)||typeof lockKey!=='string'||!lockKey||lockKey.length>256)throw new Error('Invalid lock key');
   const id=createHash('sha256').update(lockKey).digest('hex').slice(0,32),owner=lockOwner;let held=false;
   return {
    async acquire(){if(held)throw new Error('Lock already held');await request('/locks/documents','POST',{documentId:id,data:{key:lockKey,owner,acquiredAt:new Date().toISOString()},permissions:[]});held=true;},
    async release(){if(!held)throw new Error('Lock not held');const current=await document('locks',id);if(!current||current.owner!==owner||current.key!==lockKey)throw new Error('Lock needs reconciliation');await request(`/locks/documents/${id}`,'DELETE');held=false;},
   };
  },
  importLock(sourceSystem,owner){
   if(typeof sourceSystem!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(sourceSystem))throw new Error('Invalid source identity');
   return this.lockFor(`espo-import:${sourceSystem}`,owner);
  },
  async scanLeadPage(cursor,includeWork=false){
   const q=new URLSearchParams();
   for(const item of [...(includeWork?[]:[{method:'select',values:['$id','email','phone','emailKey','phoneKey','details']}]),{method:'orderAsc',attribute:'$id'},{method:'limit',values:[100]},...(cursor?[{method:'cursorAfter',values:[cursor]}]:[])])q.append('queries[]',JSON.stringify(item));
   const result=await request(`/leads/documents?${q}`);
   if(!result||!Array.isArray(result.documents)||result.documents.length>100)throw new Error('Target scan incomplete');
   return includeWork?{documents:result.documents,total:result.total}:result.documents;
  },
  createLead:(id,data)=>request('/leads/documents','POST',{documentId:id,data,permissions:[]}),
  async refreshLead(id,data){
   const allowed=['details','version','name','email','emailKey','phone','phoneKey','stage','source','country','service'];
   if(!/^es[a-f0-9]{34}$/.test(id)||!data||typeof data.details!=='string'||!Number.isSafeInteger(data.version)||
      data.version<2||Object.keys(data).some(key=>!allowed.includes(key)))throw Error('Invalid Espo refresh');
   return request('/leads/documents/'+encodeURIComponent(id),'PATCH',{data});
  },
  async findContacts(field,value){
   if(!['emailKey','phoneKey'].includes(field))throw new Error('Invalid contact field');
   const q=new URLSearchParams();q.append('queries[]',JSON.stringify({method:'equal',attribute:field,values:[value]}));q.append('queries[]',JSON.stringify({method:'limit',values:[100]}));
   const result=await request(`/leads/documents?${q}`);
   if(!result||!Array.isArray(result.documents)||!Number.isSafeInteger(result.total)||result.total!==result.documents.length)throw new Error('Contact review incomplete');
   return result.documents;
  },
  async hasContact(field,value){
   const q=new URLSearchParams();q.append('queries[]',JSON.stringify({method:'equal',attribute:field,values:[value]}));q.append('queries[]',JSON.stringify({method:'limit',values:[1]}));
   const result=await request(`/leads/documents?${q}`);
   if(!result||!Array.isArray(result.documents))throw new Error('Target review failed');
   return result.documents.length>0;
  }
 };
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
 const decoder=new TextDecoder('utf-8',{fatal:true});
 const [csv,rawMapping]=await Promise.all([readBounded(file,50*1024*1024),readBounded(mappingPath,256*1024)]);
 const plan=planEspoCsv(decoder.decode(csv),JSON.parse(decoder.decode(rawMapping)),{delimiter});
 return reviewTarget(plan,appwriteTarget({endpoint:env.APPWRITE_ENDPOINT,project:env.APPWRITE_PROJECT_ID,key:env.APPWRITE_API_KEY,database:env.APPWRITE_DATABASE_ID}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main(process.argv.slice(2)).then(report=>console.log(JSON.stringify(report))).catch(()=>{console.error('Target review failed. Check the private inputs, target access and indexes. No data was imported.');process.exitCode=1;});
