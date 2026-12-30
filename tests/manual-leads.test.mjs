import test, { before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
import { phoneKey } from '../app/lib/lead-contact.ts';

const root=fileURLToPath(new URL('../',import.meta.url));
const originalFetch=globalThis.fetch;
const originalEnv={...process.env};
const manager={$id:'synthetic-manager',role:'manager',active:true};
const counselor={$id:'synthetic-counselor',role:'counselor',active:true};
const errorStatus=status=>error=>error instanceof Response&&error.status===status;
const token='d21265d0-363f-4a4c-b777-0e67b36930da';
let reminders, noteRevisions,claimService,bookingService,firstContact,contactAttempt;
let vite,manual,entryReview,crm,views,bulk,bulkFollowUps,offlineFollowUp,routing,worker,teamQueues,operations,consultations,documentWorkflow,leads,activities,profiles,queries,options,dependencies;

function form(changes={}){
 const fields=new FormData();
 for(const [key,value] of Object.entries({
  submissionId:token,name:'Synthetic lead',email:'Lead@Example.Invalid',
  phone:'+44 (20) 1234-5678',service:'Education',...changes,
 }))fields.set(key,value);
 return fields;
}

before(async()=>{
 Object.assign(process.env,{NODE_ENV:'test',APPWRITE_ENDPOINT:'http://127.0.0.1/v1',APPWRITE_PROJECT_ID:'synthetic',APPWRITE_DATABASE_ID:'synthetic',APPWRITE_API_KEY:'synthetic'});
 vite=await createServer({configFile:false,root,resolve:{alias:{'~':root+'app'}},server:{middlewareMode:true,hmr:false,ws:false},logLevel:'error'});
 manual=await vite.ssrLoadModule('/app/admin/manual-leads.server.ts');
 entryReview=await vite.ssrLoadModule('/app/admin/manual-review.server.ts');
 crm=await vite.ssrLoadModule('/app/admin/crm.server.ts');
 reminders=await vite.ssrLoadModule('/app/admin/enquiry-reminders.server.ts');
 noteRevisions=await vite.ssrLoadModule('/app/admin/note-revisions.server.ts');
 claimService=await vite.ssrLoadModule('/app/admin/lead-claim.server.ts');
 bookingService=await vite.ssrLoadModule('/app/admin/appointment-booking.server.ts');
 firstContact=await vite.ssrLoadModule('/app/admin/first-contact.server.ts');
 contactAttempt=await vite.ssrLoadModule('/app/admin/contact-attempt.server.ts');
 views=await vite.ssrLoadModule('/app/admin/lead-views.server.ts');
 bulk=await vite.ssrLoadModule('/app/admin/bulk-leads.server.ts');
 bulkFollowUps=await vite.ssrLoadModule('/app/admin/bulk-follow-ups.server.ts');
 offlineFollowUp=await vite.ssrLoadModule('/app/admin/offline-follow-up.server.ts');
 routing=await vite.ssrLoadModule('/app/admin/lead-routing.server.ts');
 worker=await vite.ssrLoadModule('/app/admin/intake-routing.server.ts');
 teamQueues=await vite.ssrLoadModule('/app/admin/team-queues.server.ts');
 operations=await vite.ssrLoadModule('/app/admin/operations.server.ts');
 consultations=await vite.ssrLoadModule('/app/admin/consultations.server.ts');
 documentWorkflow=await vite.ssrLoadModule('/app/admin/documents.server.ts');
 globalThis.fetch=async(input,request)=>{
  const url=new URL(input);
  const [,collection,id]=url.pathname.match(/\/collections\/(\w+)\/documents(?:\/([^/]+))?$/)??[];
  const store={leads,activities,staff:profiles,...dependencies}[collection];
  assert.ok(store);
  if(options.pause && options.pause.collection===collection && options.pause.method===request.method){const pause=options.pause;options.pause=null;pause.enter();await pause.wait;}
  if(request.method==='GET'){
   if(id)return store.has(id)?Response.json(store.get(id)):Response.json({}, {status:404});
   queries=url.searchParams.getAll('queries[]').map(JSON.parse);
   const matchesQuery=(row,q)=>q.method==='or'?q.values.some(nested=>matchesQuery(row,nested)):q.method==='isNull'?row[q.attribute]==null:(q.method!=='search'||String(row[q.attribute]||'').toLowerCase().includes(String(q.values[0]).toLowerCase()))&&(q.method!=='equal'||q.values.includes(row[q.attribute]))&&(q.method!=='notEqual'||!q.values.includes(row[q.attribute]))&&(q.method!=='greaterThan'||row[q.attribute]>q.values[0])&&(q.method!=='greaterThanEqual'||row[q.attribute]>=q.values[0])&&(q.method!=='lessThanEqual'||row[q.attribute]<=q.values[0])&&(q.method!=='lessThan'||row[q.attribute]<q.values[0]);
   let matches=[...store.values()].filter(row=>queries.every(q=>matchesQuery(row,q)));
   const latest=queries.find(q=>q.method==='orderDesc'&&q.attribute==='routedAt');
   if(latest) matches.sort((a,b)=>(b.routedAt??'').localeCompare(a.routedAt??''));
   if(options.strictQueue){
    if(queries.some(q=>q.method==='orderDesc'&&q.attribute==='$createdAt')) matches.sort((a,b)=>(b.$createdAt||'').localeCompare(a.$createdAt||''));
    if(queries.some(q=>q.method==="orderAsc"&&q.attribute==="$id")) matches.sort((a,b)=>a.$id.localeCompare(b.$id));
    const cursor=queries.find(q=>q.method==="cursorAfter")?.values[0];
    if(cursor)matches=matches.filter(row=>row.$id>cursor);
    const selected=queries.find(q=>q.method==="select")?.values;
    if(selected)matches=matches.map(row=>Object.fromEntries(selected.filter(key=>key in row).map(key=>[key,row[key]])));
    if(collection==="tasks"&&options.moveParent) leads.get(options.moveParent).teamId="team-beta";
   }
   if(options.truncateNoteQuery&&queries.some(q=>q.method==='equal'&&q.attribute==='$id'))return Response.json({documents:[],total:1});
   if(options.changeClaimTeam&&collection==='leads'&&queries.some(q=>q.attribute==='teamId'||q.method==='or'&&q.values.some(v=>v.attribute==='teamId')))profiles.set(counselor.$id,{...counselor,teamId:'changed-team'});
   const limit=queries.find(q=>q.method==='limit')?.values[0];
   const offset=queries.find(q=>q.method==='offset')?.values[0]??0;
   return Response.json({documents:matches.slice(offset,offset+(limit??matches.length)),total:matches.length});
  }
  if(request.method==='DELETE')return new Response(null,{status:store.delete(id)?204:404});
  const {data,documentId,permissions}=JSON.parse(request.body);
  if(request.method==='POST'){
   if(collection==='education_profiles'&&options.failEducation)return Response.json({},{status:400});
   if(collection==='activities'&&options.failAudit)return Response.json({}, {status:options.auditStatus||503});
   if(collection==='tasks'&&options.failTaskCreate)return Response.json({}, {status:options.failTaskCreate});
   assert.deepEqual(permissions,[]);
   if(store.has(documentId))return Response.json({}, {status:409});
   const row={...data,$id:documentId,...(collection==='activities'&&['Contact attempt logged','Offline follow-up change requested'].includes(data.event)?{$createdAt:'2030-01-01T10:00:00.000Z'}:{})};
   store.set(documentId,row);
   if(collection==='education_profiles'&&options.loseIntakeAck)throw Error('Lost profile response');
   if(collection==='tasks'&&options.loseTaskCreateAck)throw new Error('Synthetic lost acknowledgement');
   if(collection==='leads'&&options.loseAck||collection==='activities'&&options.loseNoteAck&&data.event==='Note corrected'||collection==='activities'&&options.loseContactAck&&data.event==='Contact attempt logged')throw new Error('Synthetic lost acknowledgement');
   return Response.json(row);
  }
  if(collection==='tasks'&&options.failTaskActivation&&data.status==='Open')return Response.json({}, {status:503});
  if (options.failPatchEvent && collection==='activities' && data.event===options.failPatchEvent) return Response.json({}, {status:503});
  if (options.failPatch === collection && (!options.failPatchId || options.failPatchId===id)) return Response.json({}, {status:options.failPatchStatus||503});
  const row={...store.get(id),...data};
  store.set(id,row);
  if(collection==='leads'&&options.loseLeadUpdateAck)throw new Error('Synthetic lost lead update acknowledgement');
  if(collection==='tasks'&&options.loseOfflineAck&&data.offlineChangeId)throw new Error('Synthetic lost acknowledgement');
  return Response.json(row);
 };
});
beforeEach(()=>{
 leads=new Map();
 activities=new Map();
 profiles=new Map([[manager.$id,manager],[counselor.$id,counselor]]);
 queries=[];
 options={};
 dependencies=Object.fromEntries(["tasks","cases","appointments","documents","consultations","lead_views","crm_teams","message_templates","lead_communication","partner_directory","document_checklist_templates","case_document_checklists","inactivity_review_policy","worker_health","lead_next_action_exceptions"].map(name=>[name,new Map()]));
});
after(async()=>{
 globalThis.fetch=originalFetch;
 await vite.close();
 for(const key of Object.keys(process.env))if(!(key in originalEnv))delete process.env[key];
 Object.assign(process.env,originalEnv);
});

test('manual lead assigns only the current counselor, while manager intake is unassigned',async()=>{
 const managed=await manual.createManualLead(manager,form({owner:counselor.$id,stage:'Converted'}));
 const assigned=await manual.createManualLead(counselor,form({owner:manager.$id}));
 assert.equal(managed.owner,'');
 assert.equal(assigned.owner,counselor.$id);
 assert.equal(managed.stage,'New');
 assert.equal(assigned.emailKey,'lead@example.invalid');
 assert.equal(assigned.phoneKey,'442012345678');
 assert.equal(assigned.source,'Manual entry');
 assert.equal(activities.get(assigned.$id).event,'Manual lead created');
 assert.equal(activities.get(assigned.$id).actor,counselor.$id);
});

test('offline manual submission rejects a role change under the staff lock',async()=>{const input=form({expectedAssignment:'self'});profiles.set(counselor.$id,{...counselor,role:'manager'});await assert.rejects(()=>manual.createManualLead(counselor,input),errorStatus(409));assert.equal(leads.size,0);profiles.set(counselor.$id,counselor);const created=await manual.createManualLead(counselor,input);assert.equal(created.owner,counselor.$id);});

test('validation and current role checks prevent unauthorized or invalid writes',async()=>{
 await assert.rejects(()=>manual.createManualLead({...manager,role:'editor'},form()),errorStatus(403));
 for(const changes of [{phone:'invalid'},{email:'invalid'},{service:'Invalid'},{submissionId:'invalid'}]){
  await assert.rejects(()=>manual.createManualLead(manager,form(changes)),errorStatus(400));
 }
 profiles.set(manager.$id,{...manager,active:false});
 await assert.rejects(()=>manual.createManualLead(manager,form()),errorStatus(403));
 assert.equal(leads.size,0);
 assert.equal(activities.size,0);
});

test('audit failure blocks writes, and duplicate retries or lost acknowledgements do not duplicate leads',async()=>{
 options.failAudit=true;
 await assert.rejects(()=>manual.createManualLead(manager,form()),error=>error.status===503);
 assert.equal(leads.size,0);
 options.failAudit=false;
 options.loseAck=true;
 const result=await Promise.all([manual.createManualLead(manager,form()),manual.createManualLead(manager,form())]);
 assert.equal(result[0].$id,result[1].$id);
 assert.equal(leads.size,1);
 assert.equal(activities.size,1);
 await assert.rejects(()=>manual.createManualLead(manager,form({name:'Different synthetic name'})),errorStatus(409));
});

test('normalized contact searches preserve assignment and stage filters without broadening scope',async()=>{
 await manual.createManualLead(manager,form());
 const assigned=await manual.createManualLead(counselor,form());
 const byPhone=await crm.leadsFor(counselor,'0044 20 1234 5678','New',2);
 assert.deepEqual(byPhone.documents,[]);
 for(const [field,value] of [['phoneKey','442012345678'],['owner',counselor.$id],['stage','New']]){
  assert.ok(queries.some(q=>q.attribute===field&&q.values[0]===value));
 }
 assert.ok(queries.some(q=>q.method==='offset'&&q.values[0]===25));
 assert.deepEqual((await crm.leadsFor(counselor,'0044 20 1234 5678','New',1)).documents.map(row=>row.$id),[assigned.$id]);
 assert.equal((await crm.leadsFor(manager,'LEAD@EXAMPLE.INVALID')).total,2);
 assert.ok(queries.some(q=>q.attribute==='emailKey'&&q.values[0]==='lead@example.invalid'));
 await crm.leadsFor(manager,'Synthetic');
 assert.ok(queries.some(q=>q.method==='search'&&q.attribute==='name'));
 assert.equal(phoneKey('020 1234 5678'),'02012345678');
 assert.equal(phoneKey('555-0100 ext. 2'),'');
});

test('legacy backfill pages, previews safely, updates only keys, and can be rerun',async()=>{
 const {backfillLeadContact}=await import('../scripts/backfill-lead-contact.mjs');
 const records=Array.from({length:101},(_,i)=>({
  $id:'lead-'+i,email:'Legacy@Example.Invalid',phone:i===100?'bad':'+44 (20) 1234-5678',
 }));
 let writes=0;
 const request=async(path,method,body)=>{
  if(method==='PATCH'){
   writes++;
   assert.deepEqual(Object.keys(body.data).sort(),['emailKey','phoneKey']);
   Object.assign(records.find(row=>path.endsWith('/'+row.$id)),body.data);
   return;
  }
  const queries=new URL(path,'http://synthetic.invalid').searchParams.getAll('queries[]').map(JSON.parse);
  const cursor=queries.find(q=>q.method==='cursorAfter')?.values[0];
  const start=cursor?records.findIndex(row=>row.$id===cursor)+1:0;
  return {documents:records.slice(start,start+100)};
 };
 const options={database:'synthetic',request};
 assert.deepEqual(await backfillLeadContact(options),{scanned:101,changes:101,unsearchablePhones:1});
 assert.equal(writes,0);
 assert.equal((await backfillLeadContact({...options,apply:true})).changes,101);
 assert.equal(writes,101);
 assert.equal(records[0].phoneKey,'442012345678');
 assert.equal(records[100].phoneKey,'');
 assert.equal((await backfillLeadContact({...options,apply:true})).changes,0);
 assert.equal(writes,101);
});

test('related enquiries exclude self and other counselors without merging records',async()=>{
 const owned=await manual.createManualLead(counselor,form());
 const other=await manual.createManualLead(manager,form());
 const repeat=await manual.createManualLead(counselor,form({submissionId:'d21265d0-363f-4a4c-b777-0e67b36930db',country:'Italy'}));
 const matches=await crm.relatedEnquiries(counselor,owned.$id,'email',2);
 assert.deepEqual(matches.documents,[]);
 assert.equal(matches.total,1);
 assert.ok(queries.some(q=>q.method==='offset'&&q.values[0]===25));
 assert.ok(queries.some(q=>q.method==='limit'&&q.values[0]===25));
 assert.deepEqual((await crm.relatedEnquiries(counselor,owned.$id,'email',1)).documents.map(row=>row.$id),[repeat.$id]);
 assert.equal((await crm.relatedEnquiries(manager,owned.$id,'phone')).total,2);
 await assert.rejects(()=>crm.relatedEnquiries(counselor,other.$id,'email'),errorStatus(403));
 await assert.rejects(()=>crm.relatedEnquiries({...manager,active:false},owned.$id,'email'),errorStatus(403));
 await assert.rejects(()=>crm.relatedEnquiries(manager,owned.$id,'name'),errorStatus(400));
 leads.set(owned.$id,{...owned,phone:''});
 assert.equal((await crm.relatedEnquiries(manager,owned.$id,'phone')).total,0);
 assert.equal(leads.size,3);
 assert.equal(activities.size,3);
});


test('confirmed contact links are manager-only, versioned, reversible and preserve separate enquiries',async()=>{
 const first=await manual.createManualLead(manager,form());
 const second=await manual.createManualLead(counselor,form({country:'Italy'}));
 const change=(staff,id,operation,version,targetEnquiry='')=>crm.changeContactGroup(staff,id,form({contactOperation:operation,targetEnquiry,version:String(version)}));
 await assert.rejects(()=>change(counselor,second.$id,'create',1),errorStatus(403));
 await assert.rejects(()=>change(manager,second.$id,'join',1,first.$id),errorStatus(400));
 const anchor=await change(manager,first.$id,'create',1);
 await assert.rejects(()=>crm.changeContactGroup(manager,second.$id,form({
  contactOperation:'join',targetEnquiry:first.$id,version:'1',targetVersion:'1',
 })),errorStatus(409));
 options.failAudit=true;
 await assert.rejects(()=>change(manager,second.$id,'join',1,first.$id),error=>error.status===503);
 assert.equal(leads.get(second.$id).contactGroup,undefined);
 options.failAudit=false;
 const joined=await change(manager,second.$id,'join',1,first.$id);
 assert.deepEqual(joined,{...second,contactGroup:anchor.contactGroup,version:2});
 assert.deepEqual((await crm.contactEnquiries(manager,anchor,1)).documents.map(row=>row.$id),[second.$id]);
 assert.throws(()=>crm.contactEnquiries(counselor,joined,1),errorStatus(403));
 await assert.rejects(()=>change(manager,second.$id,'unlink',1),errorStatus(409));
 const unlinked=await change(manager,second.$id,'unlink',2);
 assert.equal(unlinked.contactGroup,'');
 assert.equal((await crm.contactEnquiries(manager,anchor,1)).total,0);
 assert.equal(leads.size,2);
});


test('duplicate decisions require confirmation and no dependent work, and restore the original stage',async()=>{
 const first=await manual.createManualLead(counselor,form());
 const second=await manual.createManualLead(manager,form());
 leads.set(first.$id,{...first,stage:'Contacted',contactGroup:'synthetic-group'});
 leads.set(second.$id,{...second,contactGroup:'synthetic-group',country:'Italy'});
 const mark=form({intent:'mark-duplicate',retainedEnquiry:second.$id,version:'1',targetVersion:'1',reason:'Same request'});
 const preview = (staff=manager) => crm.previewDuplicate(staff,first.$id,second.$id);
 await assert.rejects(()=>preview(counselor),errorStatus(403));
 await assert.rejects(()=>preview({...manager,managerScope:'team',teamId:'team-one'}),errorStatus(403));
 await assert.rejects(()=>crm.resolveDuplicate(counselor,first.$id,mark),errorStatus(403));
 await assert.rejects(()=>preview(),errorStatus(400));
 await assert.rejects(()=>crm.resolveDuplicate(manager,first.$id,mark),errorStatus(400));
 leads.set(second.$id,{...second,contactGroup:'synthetic-group'});
 const activityCount = activities.size;
 const clear = await preview();
 assert.equal(clear.source.version,1);
 assert.equal(clear.retained.$id,second.$id);
 assert.equal(clear.checks.length,8);
 assert.ok(clear.checks.every(check=>!check.blocked));
 assert.doesNotMatch(JSON.stringify(clear),/contactGroup|email|phone|owner|synthetic-group/);
 for (const [name,store] of Object.entries(dependencies)) {
  if(['lead_views','crm_teams','message_templates','lead_communication','partner_directory','document_checklist_templates','case_document_checklists','inactivity_review_policy','worker_health','lead_next_action_exceptions'].includes(name))continue;
  store.set('synthetic-dependent',{leadId:first.$id,status:'Open'});
  assert.equal((await preview()).checks.filter(check=>check.blocked).length,1,name);
  await assert.rejects(()=>crm.resolveDuplicate(manager,first.$id,mark),errorStatus(409),name);
  store.clear();
 }
 const source=leads.get(first.$id);
 source.nextFollowUp='2030-01-01T12:00:00Z';
 assert.equal((await preview()).checks.find(check=>check.label==='Next follow-up date').blocked,true);
 await assert.rejects(()=>crm.resolveDuplicate(manager,first.$id,mark),errorStatus(409));
 delete source.nextFollowUp;
 leads.set('synthetic-child',{$id:'synthetic-child',duplicateOf:first.$id});
 assert.equal((await preview()).checks.find(check=>check.label==='Existing duplicate references').blocked,true);
 await assert.rejects(()=>crm.resolveDuplicate(manager,first.$id,mark),errorStatus(409));
 leads.delete('synthetic-child');
 assert.equal(activities.size,activityCount);
 assert.equal(leads.get(first.$id).version,1);
 mark.set('targetVersion','2');
 await assert.rejects(()=>crm.resolveDuplicate(manager,first.$id,mark),errorStatus(409));
 mark.set('targetVersion','1');
 const archived=await crm.resolveDuplicate(manager,first.$id,mark);
 assert.equal(archived.stage,'Archived');
 assert.equal(archived.duplicateOf,second.$id);
 assert.equal(archived.owner,first.owner);
 await assert.rejects(()=>crm.createTask(counselor,first.$id,form()),errorStatus(409));
 await assert.rejects(()=>crm.resolveDuplicate(manager,second.$id,form({
  intent:'mark-duplicate',retainedEnquiry:first.$id,version:'1',targetVersion:'2',reason:'Same request',
 })),errorStatus(400));
 const restored=await crm.resolveDuplicate(manager,first.$id,form({
  intent:'restore-duplicate',version:'2',reason:'Keep both open',
 }));
 assert.equal(restored.stage,'Contacted');
 assert.equal(restored.duplicateOf,'');
 assert.equal(restored.version,3);
 assert.equal(leads.size,2);
});


test('saved lead views are private, idempotent and keep the current counselor scope',async()=>{
 await views.changeLeadView(manager,'save','New','Normal');
 await views.changeLeadView(manager,'save','New','Normal');
 await views.changeLeadView(counselor,'save','New','Normal');
 assert.equal((await views.leadViews(manager)).length,1);
 assert.equal((await views.leadViews(counselor)).length,1);
 await views.changeLeadView(counselor,'remove','New','Normal');
 await views.changeLeadView(counselor,'remove','New','Normal');
 assert.equal((await views.leadViews(counselor)).length,0);
 assert.equal((await views.leadViews(manager)).length,1);
 await assert.rejects(()=>views.changeLeadView(counselor,'save','lead@example.invalid',''),errorStatus(400));
 await assert.rejects(()=>views.changeLeadView({...manager,active:false},'remove','New','Normal'),errorStatus(403));
 await manual.createManualLead(manager,form());
 const assigned=await manual.createManualLead(counselor,form());
 assert.deepEqual((await crm.leadsFor(counselor,'','New',1,'Normal')).documents.map(row=>row.$id),[assigned.$id]);
 assert.equal((await crm.leadsFor(counselor,'','New',1,'Urgent')).total,0);
});


test('intake-filtered bulk changes recheck profiles and tags before mutating',async()=>{
 process.env.CRM_EDUCATION_PROFILE_ENABLED='true';process.env.CRM_INTAKE_FILTER_ENABLED='true';process.env.CRM_LEAD_TAG_FILTER_ENABLED='true';process.env.CRM_LEAD_TAG_INDEX_WRITE_ENABLED='true';
 try{
  for(const name of ['education_profiles','lead_tag_memberships','lead_tag_index_progress','lead_tag_index_verification','lead_tag_index_epoch'])dependencies[name]=new Map();
  const lead=await manual.createManualLead(manager,form()),fields=new FormData();fields.set('bulkPriority','Urgent');fields.set('intake','Autumn 2030');fields.set('tag','Priority');fields.append('selected',lead.$id+':1');
  assert.equal((await bulk.bulkUpdateLeads(manager,fields))[0].status,'skipped');assert.equal(leads.get(lead.$id).version,1);
  dependencies.education_profiles.set(lead.$id,{$id:lead.$id,leadId:lead.$id,intake:'Autumn 2030',version:1});
  assert.equal((await bulk.bulkUpdateLeads(manager,fields))[0].status,'review');assert.equal(leads.get(lead.$id).version,1);
  dependencies.lead_tag_index_progress.set('backfill',{status:'scan_complete'});dependencies.lead_tag_index_verification.set('verification',{phase:'complete',ready:true,missing:0,stale:0,orphaned:0});
  const {tagMembershipIdFromKey}=await vite.ssrLoadModule('/app/admin/lead-tag-membership.ts');const id=tagMembershipIdFromKey(lead.$id,'priority');dependencies.lead_tag_memberships.set(id,{$id:id,leadId:lead.$id,tag:'priority',active:true});
  assert.equal((await bulk.bulkUpdateLeads(manager,fields))[0].status,'saved');assert.equal(leads.get(lead.$id).version,2);
  fields.set('selected',lead.$id+':2');dependencies.education_profiles.get(lead.$id).intake='Spring 2031';assert.equal((await bulk.bulkUpdateLeads(manager,fields))[0].status,'skipped');assert.equal(leads.get(lead.$id).version,2);
  dependencies.education_profiles.get(lead.$id).intake='Autumn 2030';dependencies.lead_tag_memberships.get(id).active=false;assert.equal((await bulk.bulkUpdateLeads(manager,fields))[0].status,'skipped');assert.equal(leads.get(lead.$id).version,2);
  fields.delete('intake');assert.equal((await bulk.bulkUpdateLeads(manager,fields))[0].status,'skipped');assert.equal(leads.get(lead.$id).version,2);dependencies.lead_tag_memberships.get(id).active=true;assert.equal((await bulk.bulkUpdateLeads(manager,fields))[0].status,'saved');assert.equal(leads.get(lead.$id).version,3);
  const {requireIntakeSelection}=await vite.ssrLoadModule('/app/admin/intake-tag-match.server.ts');const routed=new FormData();routed.set('version','3');routed.set('reason','Synthetic handoff');dependencies.lead_tag_memberships.get(id).active=false;const auditCount=activities.size;await assert.rejects(()=>crm.updateLead(manager,lead.$id,routed,'bulk',async()=>({routedCounselor:counselor.$id,routedAt:'2030-01-01T00:00:00Z'}),row=>requireIntakeSelection(row.$id,'Autumn 2030','Priority')),errorStatus(409));assert.equal(activities.size,auditCount);assert.equal(leads.get(lead.$id).version,3);
 }finally{delete process.env.CRM_EDUCATION_PROFILE_ENABLED;delete process.env.CRM_INTAKE_FILTER_ENABLED;delete process.env.CRM_LEAD_TAG_FILTER_ENABLED;delete process.env.CRM_LEAD_TAG_INDEX_WRITE_ENABLED;}
});

test('mobile bulk changes stop after staff access changes and leave remaining enquiries untouched',async()=>{
 const records=[];for(let i=0;i<3;i++)records.push(await manual.createManualLead(manager,form({submissionId:`00000000-0000-4000-8000-00000000000${i}`})));const fields=new FormData();fields.set('bulkPriority','Urgent');for(const row of records)fields.append('selected',row.$id+':1');let checks=0;
 const result=await bulk.bulkUpdateLeads(manager,fields,{refresh:async()=>++checks===1?manager:{...manager,active:false}});
 assert.deepEqual(result.map(row=>row.status),['saved','skipped','not-attempted']);assert.deepEqual(records.map(row=>leads.get(row.$id).version),[2,1,1]);
});

test('permission-filtered bulk changes recheck preference before writing',async()=>{
 process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED='true';process.env.CRM_LEAD_PERMISSION_FILTER_ENABLED='true';
 try{const lead=await manual.createManualLead(manager,form()),fields=new FormData();fields.set('bulkPriority','Urgent');fields.set('permission','unknown');fields.append('selected',lead.$id+':1');
  dependencies.lead_communication.set(lead.$id,{$id:lead.$id,leadId:lead.$id,permission:'withdrawn',doNotContact:false,version:1});
  assert.equal((await bulk.bulkUpdateLeads(manager,fields))[0].status,'skipped');assert.equal(leads.get(lead.$id).version,1);
  dependencies.lead_communication.delete(lead.$id);assert.equal((await bulk.bulkUpdateLeads(manager,fields))[0].status,'saved');assert.equal(leads.get(lead.$id).version,2);
 }finally{delete process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED;delete process.env.CRM_LEAD_PERMISSION_FILTER_ENABLED;}
});

test('expanded saved views stay private and legacy clients never receive partial filters',async()=>{
 process.env.CRM_LEAD_VIEWS_EXTENDED_ENABLED='true';process.env.CRM_LEAD_SERVICE_DESTINATION_FILTERS_ENABLED='true';process.env.CRM_LEAD_SOURCE_DATE_FILTERS_ENABLED='true';
 try{
  const filters={service:'Education',destination:'Germany',source:'Manual',receivedFrom:'2030-01-01',receivedThrough:'2030-01-31'};
  await views.changeLeadView(manager,'save','New','Normal');await views.changeLeadView(manager,'save','New','Normal',filters);await views.changeLeadView(manager,'save','New','Normal',filters);
  assert.equal((await views.leadViews(manager)).length,1);const expanded=await views.leadViews(manager,true);assert.equal(expanded.length,2);assert.deepEqual(expanded.find(view=>view.filters.service).filters,filters);assert.equal((await views.leadViews(counselor,true)).length,0);
  await assert.rejects(()=>views.changeLeadView(counselor,'save','','',{owner:manager.$id}),errorStatus(403));await assert.rejects(()=>views.changeLeadView(manager,'save','','',{source:'x',unknown:'x'}),errorStatus(400));await assert.rejects(()=>views.changeLeadView(manager,'save','','',{receivedFrom:'2030-02-30'}),errorStatus(400));
  await assert.rejects(()=>views.changeLeadView(manager,'save','','',JSON.parse('{"constructor":"x"}')),errorStatus(400));
  delete process.env.CRM_LEAD_VIEWS_EXTENDED_ENABLED;assert.equal((await views.leadViews(manager,true)).length,1);process.env.CRM_LEAD_VIEWS_EXTENDED_ENABLED='true';
  await views.changeLeadView(manager,'remove','New','Normal',filters);assert.equal((await views.leadViews(manager,true)).length,1);
  delete process.env.CRM_LEAD_VIEWS_EXTENDED_ENABLED;await assert.rejects(()=>views.changeLeadView(manager,'save','','',filters),errorStatus(404));
 }finally{delete process.env.CRM_LEAD_VIEWS_EXTENDED_ENABLED;delete process.env.CRM_LEAD_SERVICE_DESTINATION_FILTERS_ENABLED;delete process.env.CRM_LEAD_SOURCE_DATE_FILTERS_ENABLED;}
});

test('communication saved views remain hidden from older clients and require enabled filters',async()=>{
 process.env.CRM_LEAD_VIEWS_EXTENDED_ENABLED='true';process.env.CRM_LEAD_PERMISSION_SAVED_VIEWS_ENABLED='true';process.env.CRM_LEAD_PERMISSION_FILTER_ENABLED='true';process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED='true';
 try{const filter={permission:'restricted'};await views.changeLeadView(manager,'save','New','',filter);assert.equal((await views.leadViews(manager,true)).length,0);assert.deepEqual((await views.leadViews(manager,true,true))[0].filters,filter);assert.equal((await views.leadViews(counselor,true,true)).length,0);await assert.rejects(()=>views.changeLeadView(manager,'save','','',{permission:'all'}),errorStatus(400));delete process.env.CRM_LEAD_PERMISSION_FILTER_ENABLED;assert.equal((await views.leadViews(manager,true,true)).length,0);await assert.rejects(()=>views.changeLeadView(manager,'save','New','',filter),errorStatus(404));process.env.CRM_LEAD_PERMISSION_FILTER_ENABLED='true';await views.changeLeadView(manager,'remove','New','',filter);assert.equal((await views.leadViews(manager,true,true)).length,0);
 }finally{delete process.env.CRM_LEAD_VIEWS_EXTENDED_ENABLED;delete process.env.CRM_LEAD_PERMISSION_SAVED_VIEWS_ENABLED;delete process.env.CRM_LEAD_PERMISSION_FILTER_ENABLED;delete process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED;}
});

test('bulk changes enforce manager access, bounds and versions and report partial results',async()=>{
 const first=await manual.createManualLead(manager,form());
 const second=await manual.createManualLead(counselor,form());
 const fields=new FormData();
 fields.set('bulkPriority','Urgent');
 fields.append('selected',first.$id+':1');
 fields.append('selected',second.$id+':2');
 await assert.rejects(()=>bulk.bulkUpdateLeads(counselor,fields),errorStatus(403));
 fields.append('selected',first.$id+':1');
 await assert.rejects(()=>bulk.bulkUpdateLeads(manager,fields),errorStatus(400));
 fields.delete('selected');
 for(let i=0;i<11;i++)fields.append('selected','synthetic-'+i+':1');
 await assert.rejects(()=>bulk.bulkUpdateLeads(manager,fields),errorStatus(400));
 fields.delete('selected');
 fields.append('selected',first.$id+':1');
 fields.append('selected',second.$id+':2');
 assert.deepEqual((await bulk.bulkUpdateLeads(manager,fields)).map(row=>row.status),['saved','skipped']);
 assert.deepEqual(leads.get(first.$id),{...first,priority:'Urgent',version:2});
 assert.deepEqual(leads.get(second.$id),second);
 fields.delete('selected');
 fields.append('selected',first.$id+':2');
 fields.set('bulkStage','Archived');
 assert.equal((await bulk.bulkUpdateLeads(manager,fields))[0].status,'skipped');
 assert.equal(leads.get(first.$id).stage,'New');
});


test('bulk handoff transfers linked work, reports calendar conflicts, and clears the unassigned queue',async()=>{
 const first=await manual.createManualLead(manager,form());
 const second=await manual.createManualLead(manager,form({submissionId:'d21265d0-363f-4a4c-b777-0e67b36930dc'}));
 const slot={status:'Booked',startsAt:'2030-01-01T10:00:00Z',endsAt:'2030-01-01T11:00:00Z',owner:'',version:1};
 dependencies.appointments.set('first-slot',{$id:'first-slot',leadId:first.$id,...slot});
 dependencies.appointments.set('second-slot',{$id:'second-slot',leadId:second.$id,...slot});
 dependencies.tasks.set('open',{$id:'open',leadId:first.$id,status:'Open',owner:'',version:1});
 dependencies.tasks.set('complete',{$id:'complete',leadId:first.$id,status:'Completed',owner:'',version:1});
 dependencies.tasks.set('pending-recurring',{$id:'pending-recurring',leadId:first.$id,status:'Pending recurrence',owner:'',version:1});
 dependencies.cases.set('case',{$id:'case',leadId:first.$id,owner:'',version:1});
 const fields=form({bulkOwner:counselor.$id,reason:'Capacity handoff'});
 fields.append('selected',first.$id+':1');
 fields.append('selected',second.$id+':1');
 assert.equal((await crm.leadsFor(manager,'','',1,'','-')).total,2);
 const results=await bulk.bulkUpdateLeads(manager,fields);
 assert.deepEqual(results.map(row=>row.status),['saved','skipped']);
 assert.match(results[1].message,/already has an appointment/);
 assert.equal(leads.get(first.$id).owner,counselor.$id);
 assert.equal(leads.get(second.$id).owner,'');
 assert.equal(dependencies.tasks.get('open').owner,counselor.$id);
 assert.equal(dependencies.tasks.get('complete').owner,'');
 assert.equal(dependencies.tasks.get('pending-recurring').owner,counselor.$id);assert.equal(dependencies.tasks.get('pending-recurring').version,2);
 assert.equal(dependencies.cases.get('case').owner,counselor.$id);
 assert.equal(dependencies.appointments.get('first-slot').owner,counselor.$id);
 assert.equal(dependencies.appointments.get('second-slot').owner,'');
 assert.deepEqual((await crm.leadsFor(manager,'','',1,'','-')).documents.map(row=>row.$id),[second.$id]);
 assert.deepEqual((await crm.leadsFor(counselor,'','',1,'','-')).documents.map(row=>row.$id),[first.$id]);
 const event=[...activities.values()].find(row=>row.event==='Lead updated');
 assert.equal(JSON.parse(event.details).reason,'Capacity handoff');
 fields.delete('selected');
 fields.append('selected',second.$id+':1');
 fields.set('reason','');
 await assert.rejects(()=>bulk.bulkUpdateLeads(manager,fields),errorStatus(400));
 fields.set('reason','Capacity handoff');
 fields.set('bulkOwner','synthetic-missing');
 assert.equal((await bulk.bulkUpdateLeads(manager,fields))[0].status,'skipped');
 fields.set('bulkOwner',manager.$id);
 options.failPatch='appointments';
 assert.equal((await bulk.bulkUpdateLeads(manager,fields))[0].status,'review');
 assert.equal(leads.get(second.$id).owner,'');
});


test('round robin persists turn order, respects capacity and pause, and audits assignment',async()=>{
 const alternate={...counselor,$id:'synthetic-second-counselor'};
 profiles.set(alternate.$id,alternate);
 const settings=id=>form({counselor:id,capacity:'1',availability:'available'});
 await assert.rejects(()=>routing.saveRoutingSettings(counselor,settings(counselor.$id)),errorStatus(403));
 await assert.rejects(()=>routing.saveRoutingSettings(manager,settings(manager.$id)),errorStatus(400));
 for(const id of [counselor.$id,alternate.$id])await routing.saveRoutingSettings(manager,settings(id));
 const first=await manual.createManualLead(manager,form());
 const second=await manual.createManualLead(manager,form({submissionId:'d21265d0-363f-4a4c-b777-0e67b36930dc'}));
 const third=await manual.createManualLead(manager,form({submissionId:'d21265d0-363f-4a4c-b777-0e67b36930dd'}));
 const batch=form({bulkOwner:'@round-robin',reason:'Distribute new enquiries'});
 for(const lead of [first,second,third])batch.append('selected',lead.$id+':1');
 assert.deepEqual((await bulk.bulkUpdateLeads(manager,batch)).map(row=>row.status),['saved','saved','skipped']);
 assert.equal(leads.get(first.$id).owner,counselor.$id);
 assert.equal(leads.get(second.$id).owner,alternate.$id);
 assert.equal(leads.get(second.$id).routedCounselor,alternate.$id);
 assert.ok(leads.get(second.$id).routedAt>leads.get(first.$id).routedAt);
 const paused=settings(counselor.$id);paused.set('availability','paused');
 await routing.saveRoutingSettings(manager,paused);
 leads.set(first.$id,{...leads.get(first.$id),stage:'Converted'});
 const retry=form({bulkOwner:'@round-robin',reason:'Distribute new enquiries',selected:third.$id+':1'});
 assert.equal((await bulk.bulkUpdateLeads(manager,retry))[0].status,'skipped');
 await routing.saveRoutingSettings(manager,settings(counselor.$id));
 assert.equal((await bulk.bulkUpdateLeads(manager,retry))[0].status,'saved');
 assert.equal(leads.get(third.$id).owner,counselor.$id);
 assert.equal([...activities.values()].filter(row=>row.event==='Lead assigned by round robin').length,3);
});


test('round robin respects configured working hours and leave without assigning unavailable counselors',async()=>{
 const originalNow=Date.now;Date.now=()=>Date.parse('2030-01-07T12:00:00Z');process.env.CRM_ROUTING_AVAILABILITY_ENABLED='true';process.env.CRM_COUNSELOR_AVAILABILITY_ENABLED='true';
 try{const alternate={...counselor,$id:'synthetic-alternate'};profiles.set(alternate.$id,alternate);for(const id of [counselor.$id,alternate.$id])await routing.saveRoutingSettings(manager,form({counselor:id,capacity:'10',availability:'available'}));
  const schedule=JSON.stringify({timezone:'UTC',windows:[{day:1,start:540,end:1020}]});profiles.set(counselor.$id,{...profiles.get(counselor.$id),availabilitySchedule:schedule,availabilityLeave:JSON.stringify([{start:'2030-01-07',end:'2030-01-07'}])});profiles.set(alternate.$id,{...profiles.get(alternate.$id),availabilitySchedule:schedule});
  const lead=await manual.createManualLead(manager,form());await routing.routeEnquiry(manager,lead.$id,form({version:'1',reason:'Synthetic routing'}));assert.equal(leads.get(lead.$id).owner,alternate.$id);
  profiles.set(alternate.$id,{...profiles.get(alternate.$id),availabilitySchedule:'invalid'});const deferred=await manual.createManualLead(manager,form({submissionId:'00000000-0000-4000-8000-000000000099'}));await assert.rejects(()=>routing.routeEnquiry(manager,deferred.$id,form({version:'1',reason:'Synthetic routing'})),errorStatus(409));assert.equal(leads.get(deferred.$id).owner,'');
  delete process.env.CRM_COUNSELOR_AVAILABILITY_ENABLED;await assert.rejects(()=>routing.routeEnquiry(manager,deferred.$id,form({version:'1',reason:'Synthetic routing'})),errorStatus(503));
 }finally{Date.now=originalNow;delete process.env.CRM_ROUTING_AVAILABILITY_ENABLED;delete process.env.CRM_COUNSELOR_AVAILABILITY_ENABLED;}
});

test('routing specialties preserve access, version and all matching criteria',async()=>{
 process.env.CRM_ROUTING_SPECIALTIES_ENABLED='true';try{
  const alternate={...counselor,$id:'synthetic-alternate'};profiles.set(alternate.$id,alternate);
  for(const id of [counselor.$id,alternate.$id])await routing.saveRoutingSettings(manager,form({counselor:id,capacity:'10',availability:'available'}));
  const first={services:['Education'],destinations:['Italy'],teams:[],languages:[]},second={services:['Education'],destinations:['Germany'],teams:['team-one'],languages:['English']};
  await assert.rejects(()=>routing.saveRoutingSpecialties(counselor,counselor.$id,{expected:'',value:first,reason:'Synthetic'}),errorStatus(403));
  await routing.saveRoutingSpecialties(manager,counselor.$id,{expected:'',value:first,reason:'Synthetic'});await routing.saveRoutingSpecialties(manager,alternate.$id,{expected:'',value:second,reason:'Synthetic'});const roster=await routing.routingStaff(manager);assert.equal(JSON.parse(roster.find(row=>row.$id===alternate.$id).routingSpecialties).destinations[0],'Germany');await assert.rejects(()=>routing.routingStaff(counselor),errorStatus(403));
  await assert.rejects(()=>routing.saveRoutingSpecialties(manager,alternate.$id,{expected:'',value:second,reason:'Synthetic'}),errorStatus(409));
  const lead=await manual.createManualLead(manager,form({country:'Germany'}));leads.set(lead.$id,{...leads.get(lead.$id),teamId:'team-one'});
  await assert.rejects(()=>routing.routeEnquiry(manager,lead.$id,form({version:'1',reason:'Synthetic'})),errorStatus(409));
  leads.set(lead.$id,{...leads.get(lead.$id),details:JSON.stringify({preferredLanguage:'English'})});
  dependencies.lead_communication.set(lead.$id,{$id:lead.$id,leadId:lead.$id,language:'',version:1});await assert.rejects(()=>routing.routeEnquiry(manager,lead.$id,form({version:'1',reason:'Synthetic'})),errorStatus(409));dependencies.lead_communication.delete(lead.$id);
  await routing.routeEnquiry(manager,lead.$id,form({version:'1',reason:'Synthetic'}));assert.equal(leads.get(lead.$id).owner,alternate.$id);
 }finally{delete process.env.CRM_ROUTING_SPECIALTIES_ENABLED;}
});

test('branch routing uses the active team and blocks old-client loss of branch rules',async()=>{
 process.env.CRM_ROUTING_SPECIALTIES_ENABLED='true';process.env.CRM_ROUTING_BRANCH_ENABLED='true';try{
  await routing.saveRoutingSettings(manager,form({counselor:counselor.$id,capacity:'10',availability:'available'}));
  const rules={services:[],destinations:[],teams:[],languages:[],branches:['London']};await routing.saveRoutingSpecialties(manager,counselor.$id,{expected:'',value:rules,reason:'Synthetic'});
  const expected=profiles.get(counselor.$id).routingSpecialties;await assert.rejects(()=>routing.saveRoutingSpecialties(manager,counselor.$id,{expected,value:{services:[],destinations:[],teams:[],languages:[]},reason:'Synthetic'}),errorStatus(409));
  const lead=await manual.createManualLead(manager,form());leads.set(lead.$id,{...leads.get(lead.$id),teamId:'team-one'});
  delete process.env.CRM_ROUTING_BRANCH_ENABLED;await assert.rejects(()=>routing.routeEnquiry(manager,lead.$id,form({version:'1',reason:'Synthetic'})),errorStatus(503));process.env.CRM_ROUTING_BRANCH_ENABLED='true';
  await assert.rejects(()=>routing.routeEnquiry(manager,lead.$id,form({version:'1',reason:'Synthetic'})),errorStatus(409));dependencies.crm_teams.set('team-one',{$id:'team-one',status:'inactive',branch:'London'});await assert.rejects(()=>routing.routeEnquiry(manager,lead.$id,form({version:'1',reason:'Synthetic'})),errorStatus(409));dependencies.crm_teams.set('team-one',{$id:'team-one',status:'active',branch:'London'});await routing.routeEnquiry(manager,lead.$id,form({version:'1',reason:'Synthetic'}));assert.equal(leads.get(lead.$id).owner,counselor.$id);
 }finally{delete process.env.CRM_ROUTING_SPECIALTIES_ENABLED;delete process.env.CRM_ROUTING_BRANCH_ENABLED;}
});

test('intake worker assigns only queued website enquiries and retries deferred capacity',async()=>{
 await routing.saveRoutingSettings(manager,form({counselor:counselor.$id,availability:'available',capacity:'1'}));
 const manualLead=await manual.createManualLead(manager,form());
 const second=await manual.createManualLead(manager,form({submissionId:'d21265d0-363f-4a4c-b777-0e67b36930dc'}));
 const third=await manual.createManualLead(manager,form({submissionId:'d21265d0-363f-4a4c-b777-0e67b36930dd'}));
 leads.set(second.$id,{...second,intakeRouting:'pending'});
 leads.set(third.$id,{...third,intakeRouting:'pending'});
 await assert.rejects(()=>worker.routeIntakePage(counselor.$id),errorStatus(403));
 const run=await worker.routeIntakePage(manager.$id);
 assert.deepEqual(run,{assigned:1,deferred:1,failed:0,cursor:undefined});
 assert.equal(leads.get(manualLead.$id).owner,'');
 assert.equal(leads.get(second.$id).owner,counselor.$id);
 assert.equal(leads.get(second.$id).intakeRouting,'');
 assert.equal(leads.get(third.$id).intakeRouting,'pending');
 const edit=form({version:'1',stage:'Contacted',priority:'Normal'});
 await crm.updateLead(manager,third.$id,edit,'bulk');
 assert.equal(leads.get(third.$id).intakeRouting,'');
 assert.equal((await worker.routeIntakePage(manager.$id)).assigned,0);
});


test('intake routing defers outside working hours and retries when a counselor becomes available',async()=>{
 const originalNow=Date.now;Date.now=()=>Date.parse('2030-01-07T12:00:00Z');process.env.CRM_ROUTING_AVAILABILITY_ENABLED='true';process.env.CRM_COUNSELOR_AVAILABILITY_ENABLED='true';try{await routing.saveRoutingSettings(manager,form({counselor:counselor.$id,availability:'available',capacity:'5'}));const lead=await manual.createManualLead(manager,form());leads.set(lead.$id,{...lead,intakeRouting:'pending'});const first=await worker.routeIntakePage(manager.$id);assert.equal(first.deferred,1);assert.equal(leads.get(lead.$id).owner,'');profiles.set(counselor.$id,{...profiles.get(counselor.$id),availabilitySchedule:JSON.stringify({timezone:'UTC',windows:[{day:1,start:540,end:1020}]})});const second=await worker.routeIntakePage(manager.$id);assert.equal(second.assigned,1);assert.equal(leads.get(lead.$id).owner,counselor.$id);}finally{Date.now=originalNow;delete process.env.CRM_ROUTING_AVAILABILITY_ENABLED;delete process.env.CRM_COUNSELOR_AVAILABILITY_ENABLED;}
});

test('restricted managers see and change only team enquiries and fail closed after team changes',async()=>{
 const unclassified=await manual.createManualLead(manager,form());
 const alpha=await manual.createManualLead(counselor,form());
 const beta=await manual.createManualLead(manager,form({submissionId:'d21265d0-363f-4a4c-b777-0e67b36930dc'}));
 leads.set(alpha.$id,{...alpha,teamId:'team-alpha'});
 leads.set(beta.$id,{...beta,teamId:'team-beta'});
 const scoped={...manager,managerScope:'team',teamId:'team-alpha'};
 profiles.set(scoped.$id,scoped);
 dependencies.crm_teams.set('team-alpha',{$id:'team-alpha',status:'active'});
 const listed=await crm.leadsFor(scoped,'','',1,'','-');
 assert.equal(listed.total,1);
 assert.deepEqual(listed.documents.map(row=>row.$id),[alpha.$id]);
 assert.equal((await crm.relatedEnquiries(scoped,alpha.$id,'email')).total,0);
 for(const id of [beta.$id,unclassified.$id]){
  await assert.rejects(()=>crm.leadFor(scoped,id),errorStatus(404));
  await assert.rejects(()=>crm.updateLead(scoped,id,form({version:'1',stage:'Contacted',priority:'High'}),'stage-priority'),errorStatus(404));
 }
 const update=form({version:'1',stage:'Contacted',priority:'High',owner:manager.$id});
 await assert.rejects(()=>crm.updateLead(scoped,alpha.$id,update,'full'),errorStatus(403));
 const changed=await crm.updateLead(scoped,alpha.$id,update,'stage-priority');
 assert.equal(changed.priority,'High');
 assert.equal(changed.owner,alpha.owner);
 assert.equal(changed.teamId,'team-alpha');
 update.set('version','2');
 profiles.set(scoped.$id,{...scoped,teamId:'team-beta'});
 await assert.rejects(()=>crm.updateLead(scoped,alpha.$id,update,'stage-priority'),errorStatus(403));
 profiles.set(scoped.$id,scoped);
 dependencies.crm_teams.get('team-alpha').status='inactive';
 await assert.rejects(()=>crm.updateLead(scoped,alpha.$id,update,'stage-priority'),errorStatus(403));
 await assert.rejects(()=>crm.leadsFor({...scoped,teamId:''}),errorStatus(403));
 assert.equal((await crm.leadsFor(manager)).total,3);
});


test('team queues paginate only matching parent teams and hide work after a team move',async()=>{
 options.strictQueue=true;
 const actor={...manager,managerScope:'team',teamId:'team-alpha'};
 dependencies.crm_teams.set('team-alpha',{$id:'team-alpha',status:'active'});
 leads.set('alpha',{$id:'alpha',teamId:'team-alpha'});
 leads.set('beta',{$id:'beta',teamId:'team-beta'});
 for(let i=1;i<=26;i++){
  const id='task-'+String(i).padStart(2,'0');
  dependencies.tasks.set(id,{$id:id,leadId:'alpha',owner:'synthetic-counselor',status:'Open',outcome:'Private'});
 }
 dependencies.tasks.set('task-00',{$id:'task-00',leadId:'beta',status:'Open'});
 dependencies.tasks.set('task-27',{$id:'task-27',leadId:'alpha',status:'Completed'});
 for(const name of ['cases','appointments']){
  dependencies[name].set('same',{$id:'same',leadId:'alpha',notes:'Private'});
  dependencies[name].set('outside',{$id:'outside',leadId:'beta',notes:'Private'});
  const result=await teamQueues.teamQueue(actor,name,'');
  assert.deepEqual(result,{records:[{$id:'same',leadId:'alpha'}],next:''});
 }
 const first=await teamQueues.teamQueue(actor,'tasks','');
 assert.equal(first.records.length,25);
 assert.equal(first.records[0].$id,'task-01');
 assert.equal(first.next,'task-25');
 assert.ok(first.records.every(row=>!('outcome' in row)));
 const second=await teamQueues.teamQueue(actor,'tasks',first.next);
 assert.deepEqual(second.records.map(row=>row.$id),['task-26']);
 assert.equal(second.next,'');
 process.env.CRM_TASK_DETAILS_ENABLED='true';
 try{Object.assign(dependencies.tasks.get('task-27'),{taskType:'Email',taskPriority:'High',completedAt:'2030-01-01T10:00Z',outcome:'Private'});const completed=await teamQueues.teamQueue(actor,'tasks','',[],'Completed');assert.deepEqual(completed.records.map(row=>row.$id),['task-27']);assert.equal(completed.records[0].taskType,'Email');assert.equal(completed.records[0].completedAt,'2030-01-01T10:00Z');assert.equal(completed.records[0].outcome,undefined);}finally{delete process.env.CRM_TASK_DETAILS_ENABLED;}
 await assert.rejects(()=>teamQueues.teamQueue(actor,'tasks','invalid/cursor'),errorStatus(400));
 options.moveParent='alpha';
 assert.deepEqual(await teamQueues.teamQueue(actor,'tasks',''),{records:[],next:'',incomplete:true});
 assert.deepEqual(await teamQueues.teamQueue(actor,'tasks','task-25'),{records:[],next:''});
});

test('team weekly schedule isolates team records and checks active manager and team',async()=>{
 options.strictQueue=true;const actor={...manager,managerScope:'team',teamId:'team-alpha'};profiles.set(actor.$id,actor);dependencies.crm_teams.set('team-alpha',{$id:'team-alpha',status:'active'});
 leads.set('alpha',{$id:'alpha',teamId:'team-alpha',owner:counselor.$id});leads.set('beta',{$id:'beta',teamId:'team-beta',owner:counselor.$id});
 for(let i=1;i<=26;i++){const id='meeting-'+String(i).padStart(2,'0');dependencies.appointments.set(id,{$id:id,leadId:'alpha',owner:counselor.$id,title:'Synthetic meeting',status:'Booked',startsAt:'2030-01-01T05:00:00.000Z',endsAt:'2030-01-01T06:00:00.000Z',notes:'PRIVATE_SYNTHETIC_NOTE'});}
 dependencies.appointments.set('outside',{$id:'outside',leadId:'beta',owner:counselor.$id,title:'Other team',status:'Booked',startsAt:'2030-01-01T05:00:00.000Z',endsAt:'2030-01-01T06:00:00.000Z'});
 const weekly=await vite.ssrLoadModule('/app/admin/appointment-week.server.ts');process.env.CRM_APPOINTMENT_WEEK_ENABLED='true';try{
 const first=await weekly.teamAppointmentWeek(actor,'2030-01-01','');assert.equal(first.appointments.length,25);assert.equal(first.next,'meeting-25');assert.ok(!JSON.stringify(first).includes('PRIVATE_SYNTHETIC_NOTE'));assert.ok(first.appointments.every(row=>row.id!=='outside'));
 const second=await weekly.teamAppointmentWeek(actor,'2030-01-01',first.next);assert.deepEqual(second.appointments.map(row=>row.id),['meeting-26']);assert.equal(second.next,'');
 let entered,release;const waiting=new Promise(resolve=>entered=resolve),gate=new Promise(resolve=>release=resolve);options.pause={collection:'appointments',method:'GET',enter:entered,wait:gate};const changing=weekly.teamAppointmentWeek(actor,'2030-01-01','');await waiting;leads.get('alpha').teamId='team-beta';release();assert.equal((await changing).appointments.length,0);leads.get('alpha').teamId='team-alpha';
 let enteredAgain,releaseAgain;const waitingAgain=new Promise(resolve=>enteredAgain=resolve),gateAgain=new Promise(resolve=>releaseAgain=resolve);options.pause={collection:'appointments',method:'GET',enter:enteredAgain,wait:gateAgain};const revoked=weekly.teamAppointmentWeek(actor,'2030-01-01','');await waitingAgain;profiles.set(actor.$id,{...actor,active:false});releaseAgain();await assert.rejects(()=>revoked,errorStatus(403));profiles.set(actor.$id,actor);
 await assert.rejects(()=>weekly.teamAppointmentWeek(actor,'2030-01-01','invalid/cursor'),errorStatus(400));profiles.set(actor.$id,{...actor,revocationPending:'pending'});await assert.rejects(()=>weekly.teamAppointmentWeek(actor,'2030-01-01',''),errorStatus(403));profiles.set(actor.$id,actor);dependencies.crm_teams.get('team-alpha').status='inactive';await assert.rejects(()=>weekly.teamAppointmentWeek(actor,'2030-01-01',''),errorStatus(403));
 }finally{delete process.env.CRM_APPOINTMENT_WEEK_ENABLED;}
});

test('team application tracking discovers only current team cases and rechecks scope',async()=>{
 options.strictQueue=true;dependencies.case_tracking_details=new Map();const actor={...manager,managerScope:'team',teamId:'team-alpha'};profiles.set(actor.$id,actor);dependencies.crm_teams.set('team-alpha',{$id:'team-alpha',status:'active'});leads.set('alpha',{$id:'alpha',teamId:'team-alpha',owner:counselor.$id});leads.set('beta',{$id:'beta',teamId:'team-beta',owner:counselor.$id});
 for(let i=1;i<=26;i++){const id='case-'+String(i).padStart(2,'0');dependencies.cases.set(id,{$id:id,leadId:'alpha',owner:counselor.$id,institution:'Synthetic institution',kind:'Education',country:'Germany',stage:'Submitted',version:1,notes:'PRIVATE_SYNTHETIC_NOTE'});}dependencies.cases.set('outside',{$id:'outside',leadId:'beta',owner:counselor.$id,institution:'Other team',version:1});
 const service=await vite.ssrLoadModule('/app/admin/case-tracking.server.ts');process.env.CRM_CASE_TRACKING_ENABLED='true';try{const first=await service.teamCasesForTracking(actor,'');assert.equal(first.applications.length,25);assert.equal(first.next,'case-25');assert.ok(!JSON.stringify(first).includes('PRIVATE_SYNTHETIC_NOTE'));assert.ok(first.applications.every(row=>row.id!=='outside'));assert.equal((await service.teamCasesForTracking(actor,first.next)).applications[0].id,'case-26');
 const value={reference:'Synthetic',conditions:'',decision:'',nextAction:''};assert.equal((await service.saveCaseTracking(actor,'case-01',1,0,value)).version,1);leads.get('alpha').teamId='team-beta';await assert.rejects(()=>service.loadCaseTracking(actor,'case-01'),errorStatus(404));leads.get('alpha').teamId='team-alpha';
 let entered,release;const waiting=new Promise(resolve=>entered=resolve),gate=new Promise(resolve=>release=resolve);options.pause={collection:'cases',method:'GET',enter:entered,wait:gate};const pending=service.teamCasesForTracking(actor,'');await waiting;leads.get('alpha').teamId='team-beta';release();assert.equal((await pending).applications.length,0);leads.get('alpha').teamId='team-alpha';profiles.set(actor.$id,{...actor,active:false});await assert.rejects(()=>service.teamCasesForTracking(actor,''),errorStatus(403));
 }finally{delete process.env.CRM_CASE_TRACKING_ENABLED;}
});

test('case follow-ups bind retry identity and preserve current application scope',async()=>{
 const lead={$id:'case-lead',owner:counselor.$id,stage:'New',version:1};leads.set(lead.$id,lead);dependencies.cases.set('case-one',{$id:'case-one',leadId:lead.$id,owner:counselor.$id,version:1});
 const fields=form({submissionId:token,title:'Synthetic case follow-up',dueAt:'2030-01-01T10:00:00Z',caseId:'case-one',caseVersion:'1'});await assert.rejects(()=>crm.createTask(counselor,lead.$id,fields),errorStatus(404));process.env.CRM_CASE_FOLLOWUPS_ENABLED='true';
 try{options.loseTaskCreateAck=true;const task=await crm.createTask(counselor,lead.$id,fields);options.loseTaskCreateAck=false;assert.equal(task.caseId,'case-one');assert.equal((await crm.createTask(counselor,lead.$id,fields)).$id,task.$id);assert.equal(dependencies.tasks.size,1);const changed=form({submissionId:token,title:'Changed',dueAt:'2030-01-01T10:00:00Z',caseId:'case-one',caseVersion:'1'});await assert.rejects(()=>crm.createTask(counselor,lead.$id,changed),errorStatus(409));
 const service=await vite.ssrLoadModule('/app/admin/case-followups.server.ts');const page=await service.caseFollowUps(counselor,'case-one',1);assert.equal(page.tasks[0].id,task.$id);assert.equal(page.caseVersion,1);dependencies.cases.get('case-one').version=2;await assert.rejects(()=>crm.createTask(counselor,lead.$id,fields),errorStatus(409));lead.owner='other';await assert.rejects(()=>service.caseFollowUps(counselor,'case-one',1),errorStatus(403));
 }finally{delete process.env.CRM_CASE_FOLLOWUPS_ENABLED;}
});

test('duplicate moves cannot split an application from its linked follow-up',async()=>{
 const common={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id};leads.set('source',{$id:'source',...common});leads.set('retained',{$id:'retained',...common});dependencies.cases.set('case-one',{$id:'case-one',leadId:'source',owner:counselor.$id,version:1});dependencies.tasks.set('task-one',{$id:'task-one',leadId:'source',caseId:'case-one',owner:counselor.$id,status:'Open',version:1});
 const taskFields=form({retainedEnquiry:'retained',taskId:'task-one',taskVersion:'1',version:'1',targetVersion:'1',reason:'Synthetic'}),caseFields=form({retainedEnquiry:'retained',applicationId:'case-one',applicationVersion:'1',version:'1',targetVersion:'1',reason:'Synthetic'});process.env.CRM_DUPLICATE_APPLICATION_MOVE_ENABLED='true';try{await assert.rejects(()=>crm.moveDuplicateTask(manager,'source',taskFields),errorStatus(409));await assert.rejects(()=>crm.moveDuplicateApplication(manager,'source',caseFields),errorStatus(409));assert.equal(dependencies.tasks.get('task-one').leadId,'source');assert.equal(dependencies.cases.get('case-one').leadId,'source');}finally{delete process.env.CRM_DUPLICATE_APPLICATION_MOVE_ENABLED;}
});

test('coordinated case move preserves linked recurring recovery and audit history',async()=>{
 const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id};leads.set('source',{...lead,$id:'source'});leads.set('retained',{...lead,$id:'retained'});dependencies.cases.set('case-one',{$id:'case-one',leadId:'source',owner:counselor.$id,version:1});
 const parent={$id:'parent',caseId:'case-one',leadId:'source',owner:counselor.$id,status:'Completed',version:2,recurrence:'weekly',recurrenceNext:'child'},child={$id:'child',caseId:'case-one',leadId:'source',owner:counselor.$id,status:'Open',version:2,recurrence:'weekly',recurrenceParent:'parent',recurrenceParentVersion:2};dependencies.tasks.set(parent.$id,parent);dependencies.tasks.set(child.$id,child);activities.set('child',{$id:'child',actor:manager.$id,entityId:'source',entityType:'lead',event:'Recurring follow-up completed',details:JSON.stringify({parentId:'parent',parentVersion:1,childId:'child',child:{leadId:'source',recurrenceParentVersion:2}})});
 const fields=form({retainedEnquiry:'retained',applicationId:'case-one',applicationVersion:'1',version:'1',targetVersion:'1',reason:'Synthetic'});process.env.CRM_DUPLICATE_APPLICATION_MOVE_ENABLED='true';process.env.CRM_DUPLICATE_CASE_TASK_MOVE_ENABLED='true';
 try{await crm.moveDuplicateApplication(manager,'source',fields);assert.equal(dependencies.cases.get('case-one').leadId,'retained');assert.equal(dependencies.tasks.get('parent').version,3);assert.equal(dependencies.tasks.get('child').recurrenceParentVersion,3);assert.equal(dependencies.tasks.get('child').leadId,'retained');const journal=activities.get('child'),saved=JSON.parse(journal.details);assert.equal(journal.entityId,'retained');assert.equal(saved.parentVersion,2);assert.equal(saved.child.leadId,'retained');assert.deepEqual(saved.relocations,[{from:'source',to:'retained',parentVersion:1}]);const recurrence=await vite.ssrLoadModule('/app/admin/task-recurrence.server.ts');assert.equal((await recurrence.activateRecurringSuccessor('parent',counselor.$id)).$id,'child');assert.ok([...activities.values()].some(row=>row.event==='Coordinated application moved'));await assert.rejects(()=>crm.moveDuplicateApplication(manager,'source',fields),errorStatus(409));}
 finally{delete process.env.CRM_DUPLICATE_APPLICATION_MOVE_ENABLED;delete process.env.CRM_DUPLICATE_CASE_TASK_MOVE_ENABLED;}
});
test('coordinated case move refuses unresolved recurrence and retains locks on partial writes',async()=>{
 const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id};leads.set('source',{...lead,$id:'source'});leads.set('retained',{...lead,$id:'retained'});dependencies.cases.set('case-one',{$id:'case-one',leadId:'source',owner:counselor.$id,version:1});dependencies.tasks.set('task-one',{$id:'task-one',caseId:'case-one',leadId:'source',owner:counselor.$id,status:'Pending recurrence',version:1});dependencies.locks=new Map();const fields=form({retainedEnquiry:'retained',applicationId:'case-one',applicationVersion:'1',version:'1',targetVersion:'1',reason:'Synthetic'});process.env.CRM_DUPLICATE_APPLICATION_MOVE_ENABLED='true';process.env.CRM_DUPLICATE_CASE_TASK_MOVE_ENABLED='true';process.env.NODE_ENV='production';
 try{const {pendingRecurrenceStatus}=await vite.ssrLoadModule('/app/admin/task-recurrence.ts');dependencies.tasks.get('task-one').status=pendingRecurrenceStatus;await assert.rejects(()=>crm.moveDuplicateApplication(manager,'source',fields),errorStatus(409));assert.equal(dependencies.locks.size,0);dependencies.tasks.get('task-one').status='Open';options.failPatch='cases';await assert.rejects(()=>crm.moveDuplicateApplication(manager,'source',fields),error=>error instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,3);assert.equal(dependencies.tasks.get('task-one').leadId,'retained');assert.equal(dependencies.cases.get('case-one').leadId,'source');assert.ok([...activities.values()].some(row=>row.event==='Coordinated application move requested'));}
 finally{delete process.env.CRM_DUPLICATE_APPLICATION_MOVE_ENABLED;delete process.env.CRM_DUPLICATE_CASE_TASK_MOVE_ENABLED;process.env.NODE_ENV='test';}
});

test('synthetic operator forward reconciliation restores each interrupted coordinated move',async()=>{
 const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id};const fields=form({retainedEnquiry:'retained',applicationId:'case-one',applicationVersion:'1',version:'1',targetVersion:'1',reason:'Synthetic'});process.env.CRM_DUPLICATE_APPLICATION_MOVE_ENABLED='true';process.env.CRM_DUPLICATE_CASE_TASK_MOVE_ENABLED='true';process.env.NODE_ENV='production';
 try{for(const phase of ['task','journal','case','audit']){
  leads=new Map([['source',{...lead,$id:'source'}],['retained',{...lead,$id:'retained'}]]);dependencies.tasks=new Map();dependencies.cases=new Map([['case-one',{$id:'case-one',leadId:'source',owner:counselor.$id,version:1}]]);dependencies.locks=new Map();activities=new Map();options={};
  const parent={$id:'parent',caseId:'case-one',leadId:'source',owner:counselor.$id,status:'Completed',version:2,recurrence:'weekly',recurrenceNext:'child'},child={$id:'child',caseId:'case-one',leadId:'source',owner:counselor.$id,status:'Open',version:2,recurrence:'weekly',recurrenceParent:'parent',recurrenceParentVersion:2};dependencies.tasks.set('parent',parent);dependencies.tasks.set('child',child);activities.set('child',{$id:'child',actor:manager.$id,entityId:'source',entityType:'lead',event:'Recurring follow-up completed',details:JSON.stringify({parentId:'parent',parentVersion:1,childId:'child',child:{leadId:'source',recurrenceParentVersion:2}})});
  if(phase==='task'){options.failPatch='tasks';options.failPatchId='child';}if(phase==='journal'){options.failPatch='activities';options.failPatchId='child';}if(phase==='case')options.failPatch='cases';if(phase==='audit')options.failPatchEvent='Coordinated application moved';
  await assert.rejects(()=>crm.moveDuplicateApplication(manager,'source',fields),error=>error instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,3,phase);const event=[...activities.values()].find(row=>row.event==='Coordinated application move requested');assert.ok(event,phase);const plan=JSON.parse(event.details);assert.equal(plan.state,'pending');
  // Simulates the documented operator procedure while all synthetic writers are stopped.
  for(const original of plan.tasks){const task=dependencies.tasks.get(original.id);assert.ok(task.leadId==='source'&&task.version===original.version||task.leadId==='retained'&&task.version===original.version+1);if(task.leadId==='source')Object.assign(task,{leadId:'retained',version:original.version+1,...(original.recurrenceParentVersion?{recurrenceParentVersion:original.recurrenceParentVersion+1}:{})});}
  const journal=activities.get(plan.journals[0]),saved=JSON.parse(journal.details);if(journal.entityId==='source'){saved.relocations=[...(saved.relocations||[]),{from:'source',to:'retained',parentVersion:saved.parentVersion}];saved.parentVersion++;saved.child.leadId='retained';saved.child.recurrenceParentVersion++;journal.entityId='retained';journal.details=JSON.stringify(saved);}else{assert.equal(journal.entityId,'retained');assert.equal(saved.relocations.length,1);}
  const application=dependencies.cases.get(plan.applicationId);if(application.leadId==='source')Object.assign(application,{leadId:'retained',version:plan.caseVersion+1});else assert.equal(application.version,plan.caseVersion+1);event.event='Coordinated application moved';event.details=JSON.stringify({...plan,state:'completed'});
  assert.equal(dependencies.tasks.get('child').recurrenceParentVersion,dependencies.tasks.get('parent').version);assert.equal(JSON.parse(journal.details).parentVersion+1,dependencies.tasks.get('parent').version);assert.equal(dependencies.locks.size,3);dependencies.locks.clear();options={};const recurrence=await vite.ssrLoadModule('/app/admin/task-recurrence.server.ts');assert.equal((await recurrence.activateRecurringSuccessor('parent',counselor.$id)).$id,'child');await assert.rejects(()=>crm.moveDuplicateApplication(manager,'source',fields),errorStatus(409));
 }}finally{delete process.env.CRM_DUPLICATE_APPLICATION_MOVE_ENABLED;delete process.env.CRM_DUPLICATE_CASE_TASK_MOVE_ENABLED;process.env.NODE_ENV='test';}
});

test('team case follow-up actions recheck case binding, team and revocation',async()=>{
 const actor={...manager,managerScope:'team',teamId:'team-alpha'};profiles.set(actor.$id,actor);dependencies.crm_teams.set('team-alpha',{$id:'team-alpha',status:'active'});leads.set('case-lead',{$id:'case-lead',teamId:'team-alpha',owner:counselor.$id,stage:'New'});dependencies.cases.set('case-one',{$id:'case-one',leadId:'case-lead',owner:counselor.$id,version:1});dependencies.tasks.set('task-one',{$id:'task-one',leadId:'case-lead',caseId:'case-one',owner:counselor.$id,title:'Synthetic task',dueAt:'2030-01-01T10:00:00Z',status:'Open',outcome:'',version:1});process.env.CRM_CASE_FOLLOWUPS_ENABLED='true';
 try{const service=await vite.ssrLoadModule('/app/admin/case-followups.server.ts');assert.equal((await service.teamCaseFollowUp(actor,'case-one','task-one')).writable,true);await assert.rejects(()=>crm.changeTask(actor,'task-one','complete','1','Synthetic','',undefined,undefined,{id:'case-one',version:2}),errorStatus(409));profiles.set(actor.$id,{...actor,revocationPending:'pending'});await assert.rejects(()=>crm.changeTask(actor,'task-one','complete','1','Synthetic','',undefined,undefined,{id:'case-one',version:1}),errorStatus(403));profiles.set(actor.$id,actor);const result=await crm.changeTask(actor,'task-one','complete','1','Synthetic','',undefined,undefined,{id:'case-one',version:1});assert.equal(result.status,'Completed');assert.equal(result.caseId,'case-one');leads.get('case-lead').teamId='team-beta';await assert.rejects(()=>service.teamCaseFollowUp(actor,'case-one','task-one'),errorStatus(404));}finally{delete process.env.CRM_CASE_FOLLOWUPS_ENABLED;}
});


test('team follow-up mutations honor current parent, staff scope, version, and handoff consistency',async()=>{
 const actor={...manager,managerScope:'team',teamId:'team-alpha'};
 profiles.set(actor.$id,actor);
 dependencies.crm_teams.set('team-alpha',{$id:'team-alpha',status:'active'});
 leads.set('alpha',{$id:'alpha',teamId:'team-alpha',owner:counselor.$id});
 leads.set('beta',{$id:'beta',teamId:'team-beta',owner:counselor.$id});
 const slot={$id:'inside',leadId:'alpha',owner:counselor.$id,status:'Open',version:1,dueAt:'2030-01-01T10:00:00Z'};
 const tasks=dependencies.tasks;
 tasks.set(slot.$id,slot);
 tasks.set('outside',{...slot,$id:'outside',leadId:'beta'});
 await assert.rejects(()=>crm.changeTask(actor,'outside','complete','1','Synthetic outcome'),errorStatus(404));
 await assert.rejects(()=>crm.changeTask(actor,'inside','complete','2','Synthetic outcome'),errorStatus(409));
 tasks.set(slot.$id,{...slot,owner:'previous-owner'});
 await assert.rejects(()=>crm.changeTask(actor,'inside','complete','1','Synthetic outcome'),errorStatus(409));
 tasks.set(slot.$id,slot);
 profiles.set(actor.$id,{...actor,teamId:'team-beta'});
 await assert.rejects(()=>crm.changeTask(actor,'inside','complete','1','Synthetic outcome'),errorStatus(403));
 profiles.set(actor.$id,actor);
 options.failPatch='tasks';
 await assert.rejects(()=>crm.changeTask(actor,'inside','complete','1','Synthetic outcome'),errorStatus(503));
 delete options.failPatch;
 const rescheduled=await crm.changeTask(actor,'inside','reschedule','1','Synthetic reschedule','2030-01-02T10:00:00+05:00');
 assert.equal(rescheduled.dueAt,'2030-01-02T05:00:00.000Z');
 assert.equal(rescheduled.owner,counselor.$id);
 leads.set('alpha',{...leads.get('alpha'),teamId:'team-beta'});
 await assert.rejects(()=>crm.changeTask(actor,'inside','complete','2','Synthetic outcome'),errorStatus(404));
 assert.equal(tasks.get('inside').status,'Open');
 assert.equal(tasks.get('outside').version,1);
});


test('team application edits preserve hidden fields and deny cross-team, stale and inconsistent writes',async()=>{
 const actor={...manager,managerScope:'team',teamId:'team-alpha'};
 profiles.set(actor.$id,actor);
 dependencies.crm_teams.set('team-alpha',{$id:'team-alpha',status:'active'});
 leads.set('alpha',{$id:'alpha',teamId:'team-alpha',owner:counselor.$id});
 leads.set('beta',{$id:'beta',teamId:'team-beta',owner:counselor.$id});
 const current={$id:'inside',leadId:'alpha',owner:counselor.$id,notes:'Synthetic hidden notes',kind:'Education',stage:'Shortlisted',version:1};
 dependencies.cases.set('inside',current);
 dependencies.cases.set('outside',{...current,$id:'outside',leadId:'beta'});
 const fields=form({version:'1',stage:'Submitted',deadline:'2031-01-02T10:00:00+05:00',notes:'Forged',owner:'Forged',leadId:'beta'});
 await assert.rejects(()=>operations.updateTeamCase(actor,'outside',fields),errorStatus(404));
 fields.set('version','2');
 await assert.rejects(()=>operations.updateTeamCase(actor,'inside',fields),errorStatus(409));
 fields.set('version','1');
 leads.get('alpha').owner='new-assignee';
 await assert.rejects(()=>operations.updateTeamCase(actor,'inside',fields),errorStatus(409));
 leads.get('alpha').owner=counselor.$id;
 profiles.set(actor.$id,{...actor,teamId:'team-beta'});
 await assert.rejects(()=>operations.updateTeamCase(actor,'inside',fields),errorStatus(403));
 profiles.set(actor.$id,actor);
 options.failPatch='cases';
 await assert.rejects(()=>operations.updateTeamCase(actor,'inside',fields),errorStatus(503));
 delete options.failPatch;
 await operations.updateTeamCase(actor,'inside',fields);
 assert.deepEqual(dependencies.cases.get('inside'),{...current,stage:'Submitted',deadline:'2031-01-02T05:00:00.000Z',version:2});
});


test('team appointment edits preserve hidden fields and use shared calendar and version checks',async()=>{
 const actor={...manager,managerScope:'team',teamId:'team-alpha'};
 profiles.set(actor.$id,actor);
 dependencies.crm_teams.set('team-alpha',{$id:'team-alpha',status:'active'});
 leads.set('alpha',{$id:'alpha',teamId:'team-alpha',owner:counselor.$id});
 leads.set('beta',{$id:'beta',teamId:'team-beta',owner:counselor.$id});
 const current={$id:'inside',leadId:'alpha',owner:counselor.$id,title:'Synthetic booking',status:'Booked',
  startsAt:'2030-01-01T10:00:00.000Z',endsAt:'2030-01-01T11:00:00.000Z',location:'Private fixture',notes:'Private notes',version:1};
 dependencies.appointments.set('inside',current);
 dependencies.appointments.set('outside',{...current,$id:'outside',leadId:'beta',startsAt:'2030-01-02T10:00:00.000Z',endsAt:'2030-01-02T11:00:00.000Z'});
 const fields=form({version:'1',status:'Booked',startsAt:'2030-01-02T15:00:00+05:00',endsAt:'2030-01-02T16:00:00+05:00',reason:'Synthetic reschedule',notes:'Forged',location:'Forged',leadId:'beta'});
 await assert.rejects(()=>operations.saveAppointment(actor,fields),errorStatus(403));
 await assert.rejects(()=>operations.saveAppointment(actor,fields,'outside'),errorStatus(404));
 await assert.rejects(()=>operations.saveAppointment(actor,fields,'inside'),errorStatus(409));
 fields.set('startsAt','2030-01-02T16:00:00+05:00');
 fields.set('endsAt','2030-01-02T17:00:00+05:00');
 fields.set('version','2');
 await assert.rejects(()=>operations.saveAppointment(actor,fields,'inside'),errorStatus(409));
 fields.set('version','1');
 options.failPatch='appointments';
 await assert.rejects(()=>operations.saveAppointment(actor,fields,'inside'),errorStatus(503));
 delete options.failPatch;
 const updated=await operations.saveAppointment(actor,fields,'inside');
 assert.deepEqual(updated,{...current,startsAt:'2030-01-02T11:00:00.000Z',endsAt:'2030-01-02T12:00:00.000Z',version:2});
});


test('consultation summary groups filtered counts, enforces team scope and rechecks access',async()=>{
 process.env.CRM_CONSULTATION_SUMMARY_ENABLED='true';options.strictQueue=true;try{const actor={...manager,managerScope:'team',teamId:'team-alpha'};dependencies.crm_teams.set('team-alpha',{$id:'team-alpha',status:'active'});leads.set('alpha',{$id:'alpha',teamId:'team-alpha'});leads.set('beta',{$id:'beta',teamId:'team-beta'});const row={leadId:'alpha',counselor:counselor.$id,counselorName:'Synthetic counselor',destination:'Italy',destinationKey:'italy',heldOn:'2026-11-01'};for(const [id,changes] of [['one',{}],['two',{destination:'ITALY'}],['outside',{leadId:'beta'}],['germany',{destination:'Germany',destinationKey:'germany'}]])dependencies.consultations.set(id,{$id:id,...row,...changes});const params=new URLSearchParams({destination:'Italy'}),report=await consultations.consultationSummary(actor,params,async()=>actor);assert.equal(report.matched,2);assert.ok(!('scanned' in report));assert.deepEqual(report.rows,[{counselorId:counselor.$id,counselor:'Synthetic counselor',destination:'Italy',count:2}]);await assert.rejects(()=>consultations.consultationSummary(actor,params,async()=>({...actor,teamId:'team-beta'})),errorStatus(403));await assert.rejects(()=>consultations.consultationSummary(counselor,params,async()=>counselor),errorStatus(403));delete process.env.CRM_CONSULTATION_SUMMARY_ENABLED;await assert.rejects(()=>consultations.consultationSummary(actor,params,async()=>actor),errorStatus(404));}finally{delete process.env.CRM_CONSULTATION_SUMMARY_ENABLED;}
});

test('consultation summary pages the full filtered set and fails closed on revoked access',async()=>{
 process.env.CRM_CONSULTATION_SUMMARY_ENABLED='true';options.strictQueue=true;try{for(let i=0;i<101;i++){const id='consult-'+String(i).padStart(3,'0');dependencies.consultations.set(id,{$id:id,leadId:'lead',counselor:'counselor',counselorName:'Synthetic counselor',destination:'Germany',destinationKey:'germany'});}const report=await consultations.consultationSummary(manager,new URLSearchParams(),async()=>manager);assert.equal(report.matched,101);assert.equal(report.rows[0].count,101);assert.equal(report.truncated,false);let reads=0;await assert.rejects(()=>consultations.consultationSummary(manager,new URLSearchParams(),async()=>++reads>=3?{...manager,active:false}:manager),errorStatus(403));}finally{delete process.env.CRM_CONSULTATION_SUMMARY_ENABLED;}
});

test('consultation summary CSV is scoped, formula safe and audited',async()=>{
 process.env.CRM_CONSULTATION_SUMMARY_ENABLED='true';options.strictQueue=true;try{dependencies.consultations.set('one',{$id:'one',leadId:'lead',counselor:'counselor',counselorName:'=Synthetic',destination:'Italy',destinationKey:'italy'});const response=await consultations.exportConsultationSummary(manager,new URLSearchParams(),async()=>manager),csv=await response.text();assert.match(response.headers.get('Cache-Control'),/no-store/);assert.ok(csv.includes('\"\'=Synthetic\"'));assert.ok(csv.includes('\"Italy\"'));assert.ok([...activities.values()].some(row=>row.event==='Consultation summary export requested'));await assert.rejects(()=>consultations.exportConsultationSummary(counselor,new URLSearchParams(),async()=>counselor),errorStatus(403));}finally{delete process.env.CRM_CONSULTATION_SUMMARY_ENABLED;}
});

test('personal consultations exclude reassigned enquiries and protect cursors and access',async()=>{
 process.env.CRM_PERSONAL_CONSULTATIONS_ENABLED='true';options.strictQueue=true;try{leads.set('owned',{$id:'owned',owner:counselor.$id,name:'Synthetic owned'});leads.set('foreign',{$id:'foreign',owner:'other',name:'Synthetic foreign'});for(let i=0;i<60;i++){const id='consult-'+String(i).padStart(3,'0');dependencies.consultations.set(id,{$id:id,leadId:i%3===0?'foreign':'owned',counselor:counselor.$id,destination:'Italy',destinationKey:'italy',heldOn:'2026-11-01'});}const first=await consultations.personalConsultations(counselor,new URLSearchParams(),async()=>counselor);assert.equal(first.history.length,25);assert.ok(first.next);assert.ok(first.history.every(row=>row.leadId==='owned'));const second=await consultations.personalConsultations(counselor,new URLSearchParams({after:first.next}),async()=>counselor);assert.equal(second.history.length,15);assert.ok(second.history.every(row=>!first.history.some(old=>old.id===row.id)));assert.ok(!JSON.stringify(first).includes('Synthetic foreign'));process.env.CRM_PERSONAL_CONSULTATION_SUMMARY_ENABLED='true';const summary=await consultations.personalConsultationSummary(counselor,new URLSearchParams(),async()=>counselor);assert.equal(summary.count,40);assert.deepEqual(summary.rows,[{destination:'Italy',count:40}]);assert.equal(summary.incomplete,false);process.env.CRM_PERSONAL_CONSULTATION_SUMMARY_EXPORT_ENABLED='true';dependencies.consultations.set('z-formula',{$id:'z-formula',leadId:'owned',counselor:counselor.$id,destination:'=Formula',destinationKey:'=formula',heldOn:'2026-11-01'});const download=await consultations.exportPersonalConsultationSummary(counselor,new URLSearchParams(),async()=>counselor);assert.match(download.headers.get('Cache-Control'),/no-store/);assert.match(await download.text(),/"'=Formula"/);assert.ok([...activities.values()].some(row=>row.event==='Personal consultation summary export requested'));let checks=0;await assert.rejects(()=>consultations.exportPersonalConsultationSummary(counselor,new URLSearchParams(),async()=>{if(++checks===6)leads.get('owned').owner='other';return counselor;}),errorStatus(409));leads.get('owned').owner=counselor.$id;options.failAudit=true;await assert.rejects(()=>consultations.exportPersonalConsultationSummary(counselor,new URLSearchParams(),async()=>counselor));options.failAudit=false;delete process.env.CRM_PERSONAL_CONSULTATION_SUMMARY_EXPORT_ENABLED;await assert.rejects(()=>consultations.personalConsultationSummary(manager,new URLSearchParams(),async()=>manager),errorStatus(403));delete process.env.CRM_PERSONAL_CONSULTATION_SUMMARY_ENABLED;await assert.rejects(()=>consultations.personalConsultations(counselor,new URLSearchParams({counselor:'other'}),async()=>counselor),errorStatus(403));await assert.rejects(()=>consultations.personalConsultations(counselor,new URLSearchParams({after:'bad/id'}),async()=>counselor),errorStatus(400));await assert.rejects(()=>consultations.personalConsultations(counselor,new URLSearchParams(),async()=>({...counselor,active:false})),errorStatus(403));}finally{delete process.env.CRM_PERSONAL_CONSULTATIONS_ENABLED;}
});

test('personal consultation paging hides a lead reassigned while the page is loading',async()=>{
 process.env.CRM_PERSONAL_CONSULTATIONS_ENABLED='true';options.strictQueue=true;try{leads.set('owned',{$id:'owned',owner:counselor.$id,name:'Synthetic owned'});dependencies.consultations.set('one',{$id:'one',leadId:'owned',counselor:counselor.$id,destination:'Italy',destinationKey:'italy',heldOn:'2026-11-01'});let enter,release;const reached=new Promise(resolve=>enter=resolve),gate=new Promise(resolve=>release=resolve);options.pause={collection:'consultations',method:'GET',enter,wait:gate};const loading=consultations.personalConsultations(counselor,new URLSearchParams(),async()=>counselor);await reached;leads.set('owned',{...leads.get('owned'),owner:'other'});release();assert.deepEqual((await loading).history,[]);}finally{delete process.env.CRM_PERSONAL_CONSULTATIONS_ENABLED;}
});

test('team consultations filter date, counselor and destination without returning outside records',async()=>{
 options.strictQueue=true;
 const actor={...manager,managerScope:'team',teamId:'team-alpha'};
 profiles.set(actor.$id,{...actor,name:'Synthetic manager'});
 dependencies.crm_teams.set('team-alpha',{$id:'team-alpha',status:'active'});
 leads.set('alpha',{$id:'alpha',teamId:'team-alpha',name:'Synthetic Alpha'});
 leads.set('beta',{$id:'beta',teamId:'team-beta',name:'Synthetic Beta'});
 profiles.set(counselor.$id,{...counselor,name:'Synthetic counselor',teamId:'team-alpha'});
 const row={$id:'one',leadId:'alpha',counselor:counselor.$id,counselorName:'Synthetic counselor',destination:'Italy',destinationKey:'italy',heldOn:'2026-11-01',recordedBy:'private-reference'};
 for(const [id,changes] of [['one',{}],['outside',{leadId:'beta'}],['later',{heldOn:'2026-11-02'}],['other',{destinationKey:'germany'}],['different',{counselor:'different'}]]){
  dependencies.consultations.set(id,{...row,...changes,$id:id});
 }
 const params=new URLSearchParams({destination:'ITALY',counselor:counselor.$id,from:'2026-11-01',through:'2026-11-01'});
 const report=await consultations.consultationReport(actor,params);
 assert.deepEqual(report.history.map(row=>row.$id),['one']);
 assert.deepEqual(report.people.map(row=>row.id),[counselor.$id]);
 assert.equal(report.history[0].leadName,'Synthetic Alpha');
 assert.ok(!('recordedBy' in report.history[0]));
 assert.ok((await consultations.leadConsultations(actor,'alpha',1)).history.documents.every(row=>!('recordedBy' in row)));
 await assert.rejects(()=>consultations.leadConsultations(actor,'beta',1),errorStatus(404));

 profiles.set(actor.$id,manager);
 await assert.rejects(()=>consultations.leadConsultations(actor,'alpha',1),errorStatus(403));
 await assert.rejects(()=>consultations.consultationReport(actor,params),errorStatus(403));
 profiles.set(actor.$id,{...actor,name:'Synthetic manager',teamId:'team-beta'});
 await assert.rejects(()=>consultations.leadConsultations(actor,'alpha',1),errorStatus(403));
 params.set('from','2026-11-03');
 await assert.rejects(()=>consultations.consultationReport(actor,params),errorStatus(400));
});


test('team consultation writes require current manager scope and a same-team counselor and deduplicate retries',async()=>{
 const actor={...manager,managerScope:'team',teamId:'team-alpha'};
 profiles.set(actor.$id,actor);
 profiles.set(counselor.$id,{...counselor,teamId:'team-alpha',name:'Synthetic counselor'});
 profiles.set('outside-counselor',{...counselor,$id:'outside-counselor',teamId:'team-beta'});
 dependencies.crm_teams.set('team-alpha',{$id:'team-alpha',status:'active'});
 leads.set('alpha',{$id:'alpha',teamId:'team-alpha'});
 leads.set('beta',{$id:'beta',teamId:'team-beta'});
 const fields=form({destination:'Italy',heldOn:'2020-11-01',counselor:counselor.$id});
 await assert.rejects(()=>consultations.recordConsultation(actor,'beta',fields),errorStatus(404));
 fields.set('counselor','outside-counselor');
 await assert.rejects(()=>consultations.recordConsultation(actor,'alpha',fields),errorStatus(400));
 fields.set('counselor',counselor.$id);
 profiles.set(actor.$id,{...actor,teamId:'team-beta'});
 await assert.rejects(()=>consultations.recordConsultation(actor,'alpha',fields),errorStatus(403));
 profiles.set(actor.$id,actor);
 const first=await consultations.recordConsultation(actor,'alpha',fields);
 const retry=await consultations.recordConsultation(actor,'alpha',fields);
 assert.equal(first.$id,retry.$id);
 assert.equal(first.counselor,counselor.$id);
 assert.equal(first.recordedBy,actor.$id);
 assert.equal(dependencies.consultations.size,1);
});


test('team document reads project checklist metadata and deny private operations',async()=>{
 options.strictQueue=true;
 const actor={...manager,managerScope:'team',teamId:'team-alpha'};
 leads.set('alpha',{$id:'alpha',teamId:'team-alpha'});
 leads.set('beta',{$id:'beta',teamId:'team-beta'});
 dependencies.documents.set('inside',{$id:'inside',leadId:'alpha',fileId:'hidden',name:'hidden.pdf',reviewNotes:'hidden',category:'Passport',status:'Accepted',scannedAt:'2030-01-01'});
 const {documents}=await documentWorkflow.documentsFor(actor,'alpha');
 assert.deepEqual(documents,[{$id:'inside',category:'Passport',status:'Accepted',scannedAt:'2030-01-01'}]);
 await assert.rejects(()=>documentWorkflow.documentsFor(actor,'beta'),errorStatus(404));
 await assert.rejects(()=>documentWorkflow.downloadClientDocument(actor,'inside'),errorStatus(403));
 await assert.rejects(()=>documentWorkflow.uploadClientDocument(actor,'alpha',null,'Passport',''),errorStatus(403));

});


test('team document reviews preserve private notes and enforce current team and version',async()=>{
 const actor={...manager,managerScope:'team',teamId:'team-alpha'};
 profiles.set(actor.$id,actor);
 dependencies.crm_teams.set('team-alpha',{$id:'team-alpha',status:'active'});
 leads.set('alpha',{$id:'alpha',teamId:'team-alpha'});
 leads.set('beta',{$id:'beta',teamId:'team-beta'});
 const record={$id:'inside',leadId:'alpha',scannedAt:'2026-11-01T00:00:00Z',reviewVersion:1,status:'Pending review',reviewNotes:'Synthetic private'};
 dependencies.documents.set('inside',record);
 dependencies.documents.set('outside',{...record,$id:'outside',leadId:'beta'});
 const review=(id,version)=>documentWorkflow.reviewClientDocument(actor,'alpha',id,'Accepted','2031-01-02','Forged',version);
 await assert.rejects(()=>review('outside','1'),errorStatus(404));
 await assert.rejects(()=>review('inside','2'),errorStatus(409));
 profiles.set(actor.$id,{...actor,teamId:'team-beta'});
 await assert.rejects(()=>review('inside','1'),errorStatus(403));
 profiles.set(actor.$id,actor);
 await review('inside','1');
 assert.deepEqual(dependencies.documents.get('inside'),{...record,status:'Accepted',expiresAt:'2031-01-02T18:59:59.999Z',reviewVersion:2});
});

test('linked contact profile scopes access and returns only confirmed enquiries across pages', async () => {
 options.strictQueue = true;
 const anchor = {$id:'contact-00',contactGroup:'synthetic-group',owner:counselor.$id,name:'Synthetic contact',
  email:'contact@example.invalid',phone:'',details:'hidden fixture detail'};
 for (let i=0; i<26; i++) {
  const id = 'contact-'+String(i).padStart(2,'0');
  leads.set(id,{...anchor,$id:id,country:i%2?'Germany':'Italy'});
 }
 leads.set('outside',{...anchor,$id:'outside',contactGroup:'other-group'});
 profiles.set(counselor.$id,{...counselor,name:'Synthetic counselor'});
 await assert.rejects(crm.linkedContactProfile(counselor,anchor.$id,1),errorStatus(403));
 await assert.rejects(crm.linkedContactProfile({...manager,managerScope:'team',teamId:'team-one'},anchor.$id,1),errorStatus(403));
 const first = await crm.linkedContactProfile(manager,anchor.$id,1);
 const second = await crm.linkedContactProfile(manager,anchor.$id,2);
 assert.equal(first.total,26);
 assert.equal(first.enquiries.length,25);
 assert.equal(first.enquiries[0].$id,anchor.$id);
 assert.equal(first.enquiries[0].counselor,'Synthetic counselor');
 assert.deepEqual(second.enquiries.map(row=>row.$id),['contact-25']);
 assert.doesNotMatch(JSON.stringify(first),/hidden fixture detail|synthetic-group|contactGroup|outside/);
 assert.ok(first.enquiries.every(row=>!Object.hasOwn(row,'email') && !Object.hasOwn(row,'owner')));
 delete leads.get(anchor.$id).contactGroup;
 await assert.rejects(crm.linkedContactProfile(manager,anchor.$id,1),errorStatus(404));
});

test('duplicate merge planning compares both sides and keeps historical records distinct', async()=>{
 const base={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New'};
 leads.set('source', {...base,$id:'source',owner:counselor.$id,teamId:'team-one',nextFollowUp:'2030-01-01T12:00:00Z'});
 leads.set('retained', {...base,$id:'retained',owner:manager.$id,teamId:'team-two'});
 dependencies.tasks.set('open',{$id:'open',leadId:'source',status:'Open',title:'Hidden title'});
 dependencies.tasks.set('closed',{$id:'closed',leadId:'source',status:'Completed'});
 dependencies.tasks.set('retained-task',{$id:'retained-task',leadId:'retained',status:'Open'});
 dependencies.documents.set('retained-doc',{$id:'retained-doc',leadId:'retained',fileId:'private-file'});
 activities.set('original-audit',{$id:'original-audit',entityId:'source',details:'Hidden audit content'});
 assert.equal((await crm.previewDuplicate(manager,'source','retained')).mergePlan,null);
 await assert.rejects(()=>crm.previewDuplicate(counselor,'source','retained',true),errorStatus(403));
 const {mergePlan}=await crm.previewDuplicate(manager,'source','retained',true);
 const counts = label => {
  const {sourceCount,retainedCount}=mergePlan.rows.find(row=>row.label===label);
  return [sourceCount,retainedCount];
 };
 assert.deepEqual(counts('Open follow-up tasks'),[1,1]);
 assert.deepEqual(counts('Closed follow-up tasks'),[1,0]);
 assert.deepEqual(counts('Private documents'),[0,1]);
 assert.deepEqual(counts('Activity and audit history'),[1,0]);
 assert.equal(mergePlan.sourceFollowUp,true);
 assert.equal(mergePlan.retainedFollowUp,false);
 assert.equal(mergePlan.differentCounselors,true);
 assert.equal(mergePlan.differentTeams,true);
 assert.doesNotMatch(JSON.stringify(mergePlan),/Hidden|private-file|team-one|synthetic-counselor/);
 assert.equal(dependencies.tasks.get('closed').leadId,'source');
 assert.equal(activities.size,1);
});

test('duplicate follow-up moves preserve the task, reject stale or mixed work and allow a separate archive', async () => {
 const owner = counselor.$id;
 const lead = {contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner};
 leads.set('source', {...lead,$id:'source'});
 leads.set('retained', {...lead,$id:'retained'});
 const task = {$id:'task',leadId:'source',owner,version:1,status:'Open',title:'Synthetic follow-up',dueAt:'2030-01-01T12:00:00Z'};
 dependencies.tasks.set(task.$id,task);
 dependencies.tasks.set('closed',{...task,$id:'closed',status:'Completed'});
 const fields = form({retainedEnquiry:'retained',taskId:'task',reason:'Confirmed duplicate',version:'1',targetVersion:'1',taskVersion:'1'});
 const move = (staff=manager) => crm.moveDuplicateTask(staff,'source',fields);
 assert.deepEqual((await crm.previewDuplicate(manager,'source','retained',true)).movableTasks.map(row=>row.$id),['task']);
 await assert.rejects(()=>move(counselor),errorStatus(403));
 await assert.rejects(()=>move({...manager,managerScope:'team',teamId:'team-one'}),errorStatus(403));
 leads.get('retained').teamId='other-team';
 await assert.rejects(()=>move(),errorStatus(409));
 delete leads.get('retained').teamId;
 for (const key of ['version','targetVersion','taskVersion']) {
  fields.set(key,'2');
  await assert.rejects(()=>move(),errorStatus(409));
  fields.set(key,'1');
 }
 dependencies.cases.set('case',{$id:'case',leadId:'source'});
 await assert.rejects(()=>move(),errorStatus(409));
 dependencies.cases.clear();
 dependencies.tasks.set('pending',{...task,$id:'pending',status:'Pending recurrence'});
 const pendingPreview=await crm.previewDuplicate(manager,'source','retained',true);assert.equal(pendingPreview.checks.find(row=>row.label==='Pending recurring follow-ups').blocked,true);assert.deepEqual(pendingPreview.movableTasks,[]);
 await assert.rejects(()=>move(),errorStatus(409));dependencies.tasks.delete('pending');
 options.failAudit=true;
 await assert.rejects(()=>move(),error=>error instanceof crm.UnconfirmedMutation);
 assert.deepEqual(dependencies.tasks.get('task'),task);
 options.failAudit=false;
 await move();
 assert.deepEqual(dependencies.tasks.get('task'),{...task,leadId:'retained',version:2});
 assert.equal(dependencies.tasks.get('closed').leadId,'source');
 assert.equal(leads.get('source').stage,'New');
 assert.equal([...activities.values()][0].event,'Duplicate follow-up moved');
 await assert.rejects(()=>move(),errorStatus(409));
 assert.equal(activities.size,1);
 await crm.resolveDuplicate(manager,'source',form({
  intent:'mark-duplicate',retainedEnquiry:'retained',version:'1',targetVersion:'1',reason:'Confirmed duplicate',
 }));
 assert.equal(leads.get('source').duplicateOf,'retained');
});

test('unconfirmed audit after task transfer requires reconciliation and leaves the archived decision untouched', async () => {
 const owner=counselor.$id;
 const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner};
 leads.set('source',{...lead,$id:'source'});
 leads.set('retained',{...lead,$id:'retained'});
 dependencies.tasks.set('task',{$id:'task',leadId:'source',owner,status:'Open',version:1});
 options.failPatch='activities';
 await assert.rejects(()=>crm.moveDuplicateTask(manager,'source',form({
  retainedEnquiry:'retained',taskId:'task',reason:'Confirmed duplicate',version:'1',targetVersion:'1',taskVersion:'1',
 })), error=>error instanceof crm.UnconfirmedMutation);
 assert.equal(dependencies.tasks.get('task').leadId,'retained');
 assert.equal(leads.get('source').duplicateOf,undefined);
 assert.equal([...activities.values()][0].event,'Duplicate follow-up move requested');
});

test('closure and handoff revoke open/pending delegation without altering completed recurrence parent versions',async()=>{
 for(const mode of ['closure','handoff']){
  const taskKey=status=>mode+'-'+status.replaceAll(' ','-');
  const id='delegation-'+mode;leads.set(id,{$id:id,owner:counselor.$id,stage:'New',priority:'Normal',nextFollowUp:'',version:1});
  for(const status of ['Open','Pending recurrence','Completed'])dependencies.tasks.set(taskKey(status),{$id:taskKey(status),leadId:id,owner:'synthetic-delegate',status,version:2,delegatedFrom:counselor.$id,delegatedTeam:'',delegatedBy:manager.$id,delegatedAt:'2030-01-01T10:00Z'});
  const change=(version,owner,stage)=>crm.updateLead(manager,id,form({version:String(version),owner,stage,priority:'Normal',nextFollowUp:'',reason:'Synthetic assignment review'}));
  await change(1,mode==='handoff'?manager.$id:counselor.$id,mode==='closure'?'Lost':'New');
  for(const status of ['Open','Pending recurrence']){const task=dependencies.tasks.get(taskKey(status));assert.equal(task.owner,mode==='handoff'?manager.$id:counselor.$id);assert.equal(task.delegatedFrom,'');assert.equal(task.delegatedAt,'');assert.equal(task.version,3);}
  assert.equal(dependencies.tasks.get(taskKey('Completed')).version,2);
  await change(2,counselor.$id,'New');assert.equal(dependencies.tasks.get(taskKey('Open')).delegatedFrom,'');assert.equal(dependencies.tasks.get(taskKey('Open')).owner,counselor.$id);
 }
});

test('personal task queues and detail accept only explicit current delegation, not general lead access',async()=>{
 const delegate={...counselor,$id:'synthetic-delegate'};profiles.set(delegate.$id,delegate);leads.set('delegated-lead',{$id:'delegated-lead',owner:counselor.$id,stage:'New'});
 const task={$id:'delegated-task',leadId:'delegated-lead',owner:delegate.$id,status:'Open',version:2,delegatedFrom:counselor.$id,delegatedTeam:'',delegatedBy:manager.$id,delegatedAt:'2030-01-01T10:00Z'};dependencies.tasks.set(task.$id,task);dependencies.tasks.set('unbound',{...task,$id:'unbound',delegatedFrom:''});
 process.env.CRM_TASK_DELEGATION_ENABLED='true';try{
  assert.deepEqual((await crm.taskPage(delegate,1)).records.map(row=>row.$id),['delegated-task']);assert.equal((await crm.followUpFor(delegate,task.$id)).$id,task.$id);await assert.rejects(()=>crm.leadFor(delegate,'delegated-lead'),errorStatus(403));
  delete process.env.CRM_TASK_DELEGATION_ENABLED;assert.deepEqual((await crm.taskPage(delegate,1)).records,[]);await assert.rejects(()=>crm.followUpFor(delegate,task.$id),errorStatus(403));
 }finally{delete process.env.CRM_TASK_DELEGATION_ENABLED;}
});

test('delegated pending successor recovers to new lead owner after a handoff without reopening old grant',async()=>{
 const delegate={...counselor,$id:'synthetic-delegate'};profiles.set(delegate.$id,delegate);const id='recurrence-handoff';leads.set(id,{$id:id,owner:counselor.$id,stage:'New',priority:'Normal',version:1,nextFollowUp:''});
 const delegation=await vite.ssrLoadModule('/app/admin/task-delegation.server.ts');process.env.CRM_TASK_DELEGATION_ENABLED=process.env.CRM_TASK_RECURRENCE_ENABLED='true';
 try{
  const task=await crm.createTask(manager,id,form({title:'Synthetic delegated recurrence',dueAt:'2030-01-01T10:00Z',recurrence:'daily'}));await delegation.delegateTask(manager,task.$id,1,delegate.$id,'Synthetic delegation');options.failTaskActivation=true;
  await assert.rejects(()=>crm.changeTask(delegate,task.$id,'complete','2','Synthetic completed call'),error=>error instanceof crm.UnconfirmedMutation);
  const parent=dependencies.tasks.get(task.$id),child=dependencies.tasks.get(parent.recurrenceNext);assert.equal(parent.version,3);assert.equal(child.status,'Pending recurrence');
  options.failTaskActivation=false;await crm.updateLead(manager,id,form({version:'1',owner:manager.$id,stage:'New',priority:'Normal',reason:'Synthetic handoff'}));assert.equal(child.status,'Pending recurrence');assert.equal(dependencies.tasks.get(child.$id).owner,manager.$id);assert.equal(dependencies.tasks.get(task.$id).version,3);
  const recovered=await crm.recoverRecurringTask(manager,task.$id,3);assert.equal(recovered.status,'Open');assert.equal(recovered.owner,manager.$id);assert.equal(recovered.delegatedFrom,'');await assert.rejects(()=>crm.followUpFor(delegate,recovered.$id),errorStatus(403));
 }finally{delete process.env.CRM_TASK_DELEGATION_ENABLED;delete process.env.CRM_TASK_RECURRENCE_ENABLED;}
});

test('duplicate follow-up review paginates eligible tasks without widening access',async()=>{
 const owner=counselor.$id,lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner};
 leads.set('source',{...lead,$id:'source'});leads.set('retained',{...lead,$id:'retained'});
 for(let i=0;i<30;i++){const id=`task-${String(i).padStart(2,'0')}`;dependencies.tasks.set(id,{$id:id,leadId:'source',owner,status:'Open',title:'Synthetic follow-up',version:1,dueAt:'2030-01-01T00:00:00Z'});}
 dependencies.tasks.set('other-owner',{$id:'other-owner',leadId:'source',owner:'other',status:'Open',title:'Not movable',version:1});
 const first=await crm.previewDuplicate(manager,'source','retained',true,1),second=await crm.previewDuplicate(manager,'source','retained',true,2);
 assert.equal(first.taskTotal,30);assert.equal(first.movableTasks.length,25);assert.equal(second.taskPage,2);assert.equal(second.movableTasks.length,5);assert.equal(new Set([...first.movableTasks,...second.movableTasks].map(row=>row.$id)).size,30);assert.ok(!second.movableTasks.some(row=>row.$id==='other-owner'));
 assert.equal((await crm.previewDuplicate(manager,'source','retained',true,-1)).taskPage,1);await assert.rejects(()=>crm.previewDuplicate(counselor,'source','retained',true,2),errorStatus(403));
});

test('duplicate move retains production locks when audit acknowledgement is uncertain',async()=>{
 const owner=counselor.$id,lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner};leads.set('source',{...lead,$id:'source'});leads.set('retained',{...lead,$id:'retained'});dependencies.tasks.set('task',{$id:'task',leadId:'source',owner,status:'Open',version:1});const fields=form({retainedEnquiry:'retained',taskId:'task',reason:'Synthetic correction',version:'1',targetVersion:'1',taskVersion:'1'});
 dependencies.locks=new Map();process.env.NODE_ENV='production';try{options.failAudit=true;await assert.rejects(()=>crm.moveDuplicateTask(manager,'source',fields),e=>e instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,3);assert.equal(dependencies.tasks.get('task').leadId,'source');dependencies.locks.clear();options.auditStatus=400;await assert.rejects(()=>crm.moveDuplicateTask(manager,'source',fields),e=>e.status===400);assert.equal(dependencies.locks.size,0);assert.equal(dependencies.tasks.get('task').leadId,'source');}finally{process.env.NODE_ENV='test';}
});

test('contact links and duplicate decisions retain production locks on uncertain audit',async()=>{
 const owner=counselor.$id,base={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner};
 leads.set('source',{...base,$id:'source'});leads.set('retained',{...base,$id:'retained'});dependencies.locks=new Map();process.env.NODE_ENV='production';
 try{
  options.failAudit=true;
  const unlink=()=>crm.changeContactGroup(manager,'source',form({contactOperation:'unlink',version:'1'}));
  await assert.rejects(unlink,e=>e instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,2);assert.equal(leads.get('source').contactGroup,'synthetic-group');
  dependencies.locks.clear();options.auditStatus=400;await assert.rejects(unlink,e=>e.status===400);assert.equal(dependencies.locks.size,0);
  options.auditStatus=503;const mark=()=>crm.resolveDuplicate(manager,'source',form({intent:'mark-duplicate',retainedEnquiry:'retained',version:'1',targetVersion:'1',reason:'Synthetic decision'}));
  await assert.rejects(mark,e=>e instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,3);assert.equal(leads.get('source').stage,'New');assert.equal(leads.get('source').duplicateOf,undefined);
  dependencies.locks.clear();options.auditStatus=400;await assert.rejects(mark,e=>e.status===400);assert.equal(dependencies.locks.size,0);
 }finally{process.env.NODE_ENV='test';}
});

test('note corrections preserve original text and reject stale edits and unauthorized staff',async()=>{
 leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',version:1});activities.set('note',{$id:'note',actor:counselor.$id,entityId:'lead',entityType:'lead',event:'Note added',details:JSON.stringify({note:'Synthetic original'})});
 const correction=form({note:'Synthetic corrected',reason:'Synthetic correction',version:'0'});await noteRevisions.correctNote(counselor,'lead','note',correction);const history=await noteRevisions.noteHistory(counselor,'lead','note');assert.ok(queries.some(q=>q.method==='equal'&&q.attribute==='$id'&&q.values.length===10));assert.deepEqual(history.map(x=>x.note),['Synthetic original','Synthetic corrected']);assert.equal(JSON.parse(activities.get('note').details).note,'Synthetic original');await assert.rejects(()=>noteRevisions.correctNote(counselor,'lead','note',correction),errorStatus(409));profiles.set('other',{...counselor,$id:'other'});await assert.rejects(()=>noteRevisions.noteHistory({...counselor,$id:'other'},'lead','note'),errorStatus(403));
});

test('note revisions serialize concurrent edits and confirm a lost create acknowledgement',async()=>{
 leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',version:1});activities.set('note',{$id:'note',actor:counselor.$id,entityId:'lead',entityType:'lead',event:'Note added',details:JSON.stringify({note:'Synthetic original'})});
 options.loseNoteAck=true;const input=form({note:'Synthetic correction',reason:'Correction',version:'0'});await noteRevisions.correctNote(counselor,'lead','note',input);assert.equal((await noteRevisions.noteHistory(counselor,'lead','note')).length,2);options.loseNoteAck=false;
 const results=await Promise.allSettled([noteRevisions.correctNote(counselor,'lead','note',form({note:'Version two A',reason:'Correction',version:'1'})),noteRevisions.correctNote(counselor,'lead','note',form({note:'Version two B',reason:'Correction',version:'1'}))]);assert.equal(results.filter(x=>x.status==='fulfilled').length,1);assert.equal(results.find(x=>x.status==='rejected').reason.status,409);assert.equal((await noteRevisions.noteHistory(counselor,'lead','note')).length,3);
});

test('note correction rejects corrupt history and retains locks after uncertain write',async()=>{
 leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',version:1});activities.set('note',{$id:'note',actor:counselor.$id,entityId:'lead',entityType:'lead',event:'Note added',details:JSON.stringify({note:'Synthetic original'})});
 const correction=form({note:'Synthetic corrected',reason:'Correction',version:'0'});await noteRevisions.correctNote(counselor,'lead','note',correction);
 const revision=[...activities.values()].find(row=>row.event==='Note corrected');revision.details='{invalid';await assert.rejects(()=>noteRevisions.noteHistory(counselor,'lead','note'),errorStatus(503));await assert.rejects(()=>noteRevisions.correctNote(counselor,'lead','note',form({note:'Another',reason:'Correction',version:'1'})),errorStatus(503));
 activities.delete(revision.$id);dependencies.locks=new Map();process.env.NODE_ENV='production';options.failAudit=true;
 try{await assert.rejects(()=>noteRevisions.correctNote(counselor,'lead','note',correction),e=>e instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,3);assert.equal(activities.size,1);}finally{process.env.NODE_ENV='test';}
});

test('note history rejects corrections attached to another enquiry or malformed revision metadata',async()=>{
 leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',version:1});activities.set('note',{$id:'note',actor:counselor.$id,entityId:'lead',entityType:'lead',event:'Note added',details:JSON.stringify({note:'Synthetic original'})});
 await noteRevisions.correctNote(counselor,'lead','note',form({note:'Synthetic correction',reason:'Reason',version:'0'}));const revision=[...activities.values()].find(row=>row.event==='Note corrected');revision.entityId='other';await assert.rejects(()=>noteRevisions.noteHistory(counselor,'lead','note'),errorStatus(503));revision.entityId='lead';revision.details=JSON.stringify({noteId:'other',version:1,note:'Synthetic correction',reason:'Reason'});await assert.rejects(()=>noteRevisions.noteHistory(counselor,'lead','note'),errorStatus(503));
});

test('note history fails closed if a later revision survives a deleted intermediate version',async()=>{
 leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',version:1});activities.set('note',{$id:'note',actor:counselor.$id,entityId:'lead',entityType:'lead',event:'Note added',details:JSON.stringify({note:'Synthetic original'})});
 await noteRevisions.correctNote(counselor,'lead','note',form({note:'First',reason:'Correction',version:'0'}));await noteRevisions.correctNote(counselor,'lead','note',form({note:'Second',reason:'Correction',version:'1'}));const first=[...activities.values()].find(row=>row.event==='Note corrected'&&JSON.parse(row.details).version===1);activities.delete(first.$id);await assert.rejects(()=>noteRevisions.noteHistory(counselor,'lead','note'),errorStatus(503));await assert.rejects(()=>noteRevisions.correctNote(counselor,'lead','note',form({note:'Replacement',reason:'Correction',version:'0'})),errorStatus(503));
});

test('note history rejects incomplete batch responses rather than hiding revisions',async()=>{
 leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',version:1});activities.set('note',{$id:'note',actor:counselor.$id,entityId:'lead',entityType:'lead',event:'Note added',details:JSON.stringify({note:'Synthetic original'})});options.truncateNoteQuery=true;await assert.rejects(()=>noteRevisions.noteHistory(counselor,'lead','note'),errorStatus(503));
});

test('unassigned claims disclose minimal queue and serialize competing assignments',async()=>{
 process.env.CRM_LEAD_CLAIM_ENABLED='true';try{const other={...counselor,$id:'other'};profiles.set('other',other);leads.set('unassigned',{$id:'unassigned',$createdAt:'2030-01-01T00:00:00Z',owner:'',teamId:'',name:'Private name',email:'hidden@example.invalid',service:'Education',country:'Italy',stage:'New',version:1});leads.set('other-team',{$id:'other-team',owner:'',teamId:'private-team',name:'Other private',service:'Education',stage:'New',version:1});leads.set('missing-team',{$id:'missing-team',owner:'',stage:'New',version:1,service:'Education'});leads.set('null-team',{$id:'null-team',owner:'',teamId:null,stage:'New',version:1,service:'Education'});await assert.rejects(()=>claimService.claimEnquiry(counselor,'other-team',1),errorStatus(409));const q=await claimService.unassignedClaimQueue(counselor,1);assert.deepEqual(q.items.map(item=>item.id).sort(),['missing-team','null-team','unassigned']);assert.doesNotMatch(JSON.stringify(q),/Private name|hidden@example/);await assert.rejects(()=>claimService.unassignedClaimQueue(manager,1),errorStatus(403));
 const r=await Promise.allSettled([claimService.claimEnquiry(counselor,'unassigned',1),claimService.claimEnquiry(other,'unassigned',1)]);assert.equal(r.filter(x=>x.status==='fulfilled').length,1);assert.equal(r.find(x=>x.status==='rejected').reason.status,409);assert.equal(leads.get('unassigned').version,2);
 }finally{delete process.env.CRM_LEAD_CLAIM_ENABLED;}
});

test('claim queue rejects changed team and ambiguous audit holds production locks',async()=>{
 process.env.CRM_LEAD_CLAIM_ENABLED='true';leads.set('available',{$id:'available',owner:'',teamId:'',stage:'New',version:1,service:'Education'});options.changeClaimTeam=true;await assert.rejects(()=>claimService.unassignedClaimQueue(counselor,1),errorStatus(409));options.changeClaimTeam=false;profiles.set(counselor.$id,counselor);dependencies.locks=new Map();process.env.NODE_ENV='production';options.failAudit=true;
 try{await assert.rejects(()=>claimService.claimEnquiry(counselor,'available',1),e=>e instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,2);assert.equal(leads.get('available').owner,'');dependencies.locks.clear();options.auditStatus=400;await assert.rejects(()=>claimService.claimEnquiry(counselor,'available',1),e=>e.status===400);assert.equal(dependencies.locks.size,0);}finally{process.env.NODE_ENV='test';delete process.env.CRM_LEAD_CLAIM_ENABLED;}
});

test('self-claim and automatic routing serialize on the same enquiry lock',async()=>{
 process.env.CRM_LEAD_CLAIM_ENABLED='true';try{
 await routing.saveRoutingSettings(manager,form({counselor:counselor.$id,availability:'available',capacity:'5'}));
 const lead=await manual.createManualLead(manager,form());leads.set(lead.$id,{...lead,teamId:'',intakeRouting:'pending'});
 const results=await Promise.allSettled([claimService.claimEnquiry(counselor,lead.$id,1),worker.routeIntakePage(manager.$id)]);
 assert.equal(results[0].status,'fulfilled');assert.equal(leads.get(lead.$id).owner,counselor.$id);assert.equal(leads.get(lead.$id).version,2);assert.equal(leads.get(lead.$id).intakeRouting,'');assert.equal([...activities.values()].filter(a=>a.event==='Enquiry claim requested').length,1);
 const next=await manual.createManualLead(manager,form({submissionId:'d21265d0-363f-4a4c-b777-0e67b36930ee'}));leads.set(next.$id,{...next,teamId:'',intakeRouting:'pending'});
 const reverse=await Promise.allSettled([routing.routeEnquiry(manager,next.$id,form({version:'1',reason:'Synthetic routing'}),true),claimService.claimEnquiry(counselor,next.$id,1)]);assert.equal(reverse[1].status,'rejected');assert.equal(reverse[1].reason.status,409);assert.equal(leads.get(next.$id).owner,counselor.$id);assert.equal(leads.get(next.$id).version,2);
 }finally{delete process.env.CRM_LEAD_CLAIM_ENABLED;}
});

test('duplicate consultation move preserves attribution, enforces scope and survives races safely',async()=>{
 const owner=counselor.$id,lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner};
 leads.set('source',{...lead,$id:'source'});leads.set('retained',{...lead,$id:'retained'});
 const consultation={$id:'consultation',leadId:'source',counselor:owner,counselorName:'Synthetic counselor',destination:'Italy',destinationKey:'italy',heldOn:'2030-01-01',recordedBy:'synthetic-manager'};
 dependencies.consultations.set('consultation',consultation);
 const fields=form({retainedEnquiry:'retained',consultationId:'consultation',reason:'Confirmed duplicate',version:'1',targetVersion:'1'});
 await assert.rejects(()=>crm.moveDuplicateConsultation(manager,'source',fields),errorStatus(404));
 process.env.CRM_DUPLICATE_CONSULTATION_MOVE_ENABLED='true';
 try {
  await assert.rejects(()=>crm.moveDuplicateConsultation(counselor,'source',fields),errorStatus(403));
  const preview=await crm.previewDuplicate(manager,'source','retained',true);assert.equal(preview.consultationTotal,1);assert.equal(preview.consultations[0].$id,'consultation');
  leads.get('retained').teamId='other';await assert.rejects(()=>crm.moveDuplicateConsultation(manager,'source',fields),errorStatus(409));leads.get('retained').teamId='';
  const attempts=await Promise.allSettled([crm.moveDuplicateConsultation(manager,'source',fields),crm.moveDuplicateConsultation(manager,'source',fields)]);
  assert.equal(attempts.filter(result=>result.status==='fulfilled').length,1);assert.equal(attempts.find(result=>result.status==='rejected').reason.status,409);
  assert.deepEqual(dependencies.consultations.get('consultation'),{...consultation,leadId:'retained'});
 } finally {delete process.env.CRM_DUPLICATE_CONSULTATION_MOVE_ENABLED;}
});

test('uncertain duplicate consultation audit retains locks and does not move the record',async()=>{
 const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id};
 leads.set('source',{...lead,$id:'source'});leads.set('retained',{...lead,$id:'retained'});dependencies.consultations.set('consultation',{$id:'consultation',leadId:'source'});dependencies.locks=new Map();
 process.env.CRM_DUPLICATE_CONSULTATION_MOVE_ENABLED='true';process.env.NODE_ENV='production';options.failAudit=true;
 try {await assert.rejects(()=>crm.moveDuplicateConsultation(manager,'source',form({retainedEnquiry:'retained',consultationId:'consultation',reason:'Review',version:'1',targetVersion:'1'})),e=>e instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,3);assert.equal(dependencies.consultations.get('consultation').leadId,'source');}
 finally {delete process.env.CRM_DUPLICATE_CONSULTATION_MOVE_ENABLED;process.env.NODE_ENV='test';}
});


test('consultation move write and final audit failures retain locks unless rejection is definite',async()=>{
 const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id};
 leads.set('source',{...lead,$id:'source'});leads.set('retained',{...lead,$id:'retained'});dependencies.consultations.set('consultation',{$id:'consultation',leadId:'source'});dependencies.locks=new Map();
 const fields=form({retainedEnquiry:'retained',consultationId:'consultation',reason:'Review',version:'1',targetVersion:'1'});
 process.env.CRM_DUPLICATE_CONSULTATION_MOVE_ENABLED='true';process.env.NODE_ENV='production';
 try {
  options.failPatch='consultations';await assert.rejects(()=>crm.moveDuplicateConsultation(manager,'source',fields),e=>e instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,3);assert.equal(dependencies.consultations.get('consultation').leadId,'source');
  dependencies.locks.clear();options.failPatchStatus=400;await assert.rejects(()=>crm.moveDuplicateConsultation(manager,'source',fields),e=>e.status===400);assert.equal(dependencies.locks.size,0);
  options.failPatch='activities';delete options.failPatchStatus;await assert.rejects(()=>crm.moveDuplicateConsultation(manager,'source',fields),e=>e instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,3);assert.equal(dependencies.consultations.get('consultation').leadId,'retained');
 } finally {delete process.env.CRM_DUPLICATE_CONSULTATION_MOVE_ENABLED;process.env.NODE_ENV='test';}
});

test('duplicate application transfer preserves details, increments version and rejects stale or concurrent moves',async()=>{
 const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id};leads.set('source',{...lead,$id:'source'});leads.set('retained',{...lead,$id:'retained'});
 const application={$id:'application',leadId:'source',owner:counselor.$id,version:3,kind:'Education',institution:'Synthetic school',course:'Engineering',stage:'New',deadline:'2030-01-01'};dependencies.cases.set('application',application);
 const fields=form({retainedEnquiry:'retained',applicationId:'application',applicationVersion:'3',reason:'Confirmed duplicate',version:'1',targetVersion:'1'});
 await assert.rejects(()=>crm.moveDuplicateApplication(manager,'source',fields),errorStatus(404));process.env.CRM_DUPLICATE_APPLICATION_MOVE_ENABLED='true';
 try {
  await assert.rejects(()=>crm.moveDuplicateApplication(counselor,'source',fields),errorStatus(403));
  const preview=await crm.previewDuplicate(manager,'source','retained',true);assert.equal(preview.applicationTotal,1);assert.equal(preview.applications[0].$id,'application');
  fields.set('applicationVersion','2');await assert.rejects(()=>crm.moveDuplicateApplication(manager,'source',fields),errorStatus(409));fields.set('applicationVersion','3');
  leads.get('retained').teamId='other';await assert.rejects(()=>crm.moveDuplicateApplication(manager,'source',fields),errorStatus(409));leads.get('retained').teamId='';
  const results=await Promise.allSettled([crm.moveDuplicateApplication(manager,'source',fields),crm.moveDuplicateApplication(manager,'source',fields)]);assert.equal(results.filter(x=>x.status==='fulfilled').length,1);assert.equal(results.find(x=>x.status==='rejected').reason.status,409);assert.deepEqual(dependencies.cases.get('application'),{...application,leadId:'retained',version:4});
 }finally{delete process.env.CRM_DUPLICATE_APPLICATION_MOVE_ENABLED;}
});

test('uncertain application transfer and final audit retain the duplicate locks',async()=>{
 const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id};leads.set('source',{...lead,$id:'source'});leads.set('retained',{...lead,$id:'retained'});dependencies.cases.set('application',{$id:'application',leadId:'source',owner:counselor.$id,version:1});dependencies.locks=new Map();const fields=form({retainedEnquiry:'retained',applicationId:'application',applicationVersion:'1',reason:'Review',version:'1',targetVersion:'1'});process.env.CRM_DUPLICATE_APPLICATION_MOVE_ENABLED='true';process.env.NODE_ENV='production';
 try {options.failPatch='cases';await assert.rejects(()=>crm.moveDuplicateApplication(manager,'source',fields),e=>e instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,3);assert.equal(dependencies.cases.get('application').leadId,'source');dependencies.locks.clear();options.failPatchStatus=400;await assert.rejects(()=>crm.moveDuplicateApplication(manager,'source',fields),e=>e.status===400);assert.equal(dependencies.locks.size,0);delete options.failPatchStatus;options.failPatch='activities';await assert.rejects(()=>crm.moveDuplicateApplication(manager,'source',fields),e=>e instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,3);assert.equal(dependencies.cases.get('application').leadId,'retained');assert.equal(dependencies.cases.get('application').version,2);}
 finally{delete process.env.CRM_DUPLICATE_APPLICATION_MOVE_ENABLED;process.env.NODE_ENV='test';}
});

test('application transfer rejects ambiguous audit before changing the application',async()=>{
 const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id};leads.set('source',{...lead,$id:'source'});leads.set('retained',{...lead,$id:'retained'});dependencies.cases.set('application',{$id:'application',leadId:'source',owner:counselor.$id,version:1});dependencies.locks=new Map();const fields=form({retainedEnquiry:'retained',applicationId:'application',applicationVersion:'1',reason:'Review',version:'1',targetVersion:'1'});process.env.CRM_DUPLICATE_APPLICATION_MOVE_ENABLED='true';process.env.NODE_ENV='production';options.failAudit=true;
 try{await assert.rejects(()=>crm.moveDuplicateApplication(manager,'source',fields),e=>e instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,3);assert.equal(dependencies.cases.get('application').leadId,'source');assert.equal(dependencies.cases.get('application').version,1);}
 finally{delete process.env.CRM_DUPLICATE_APPLICATION_MOVE_ENABLED;process.env.NODE_ENV='test';}
});

test('duplicate appointment move preserves slot and serializes stale or concurrent requests',async()=>{
 const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id};leads.set('source',{...lead,$id:'source'});leads.set('retained',{...lead,$id:'retained'});
 const booking={$id:'booking',leadId:'source',owner:counselor.$id,version:3,title:'Synthetic',startsAt:'2030-01-02T10:00:00Z',endsAt:'2030-01-02T11:00:00Z',status:'Booked',location:'Office',notes:'Synthetic'};dependencies.appointments.set('booking',booking);
 const fields=form({retainedEnquiry:'retained',appointmentId:'booking',appointmentVersion:'3',reason:'Review',version:'1',targetVersion:'1'});await assert.rejects(()=>crm.moveDuplicateAppointment(manager,'source',fields),errorStatus(404));process.env.CRM_DUPLICATE_APPOINTMENT_MOVE_ENABLED='true';
 try {await assert.rejects(()=>crm.moveDuplicateAppointment(counselor,'source',fields),errorStatus(403));const preview=await crm.previewDuplicate(manager,'source','retained',true);assert.equal(preview.appointmentTotal,1);assert.equal(preview.appointments[0].$id,'booking');fields.set('appointmentVersion','2');await assert.rejects(()=>crm.moveDuplicateAppointment(manager,'source',fields),errorStatus(409));fields.set('appointmentVersion','3');leads.get('retained').teamId='other';await assert.rejects(()=>crm.moveDuplicateAppointment(manager,'source',fields),errorStatus(409));leads.get('retained').teamId='';const outcomes=await Promise.allSettled([crm.moveDuplicateAppointment(manager,'source',fields),crm.moveDuplicateAppointment(manager,'source',fields)]);assert.equal(outcomes.filter(x=>x.status==='fulfilled').length,1);assert.equal(outcomes.find(x=>x.status==='rejected').reason.status,409);assert.deepEqual(dependencies.appointments.get('booking'),{...booking,leadId:'retained',version:4});}
 finally{delete process.env.CRM_DUPLICATE_APPOINTMENT_MOVE_ENABLED;}
});

test('uncertain duplicate appointment writes retain both enquiry, staff and calendar locks',async()=>{
 const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id};leads.set('source',{...lead,$id:'source'});leads.set('retained',{...lead,$id:'retained'});dependencies.appointments.set('booking',{$id:'booking',leadId:'source',owner:counselor.$id,version:1});dependencies.locks=new Map();const fields=form({retainedEnquiry:'retained',appointmentId:'booking',appointmentVersion:'1',reason:'Review',version:'1',targetVersion:'1'});process.env.CRM_DUPLICATE_APPOINTMENT_MOVE_ENABLED='true';process.env.NODE_ENV='production';
 try {options.failAudit=true;await assert.rejects(()=>crm.moveDuplicateAppointment(manager,'source',fields),e=>e instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,4);assert.equal(dependencies.appointments.get('booking').leadId,'source');dependencies.locks.clear();options.failAudit=false;options.failPatch='appointments';await assert.rejects(()=>crm.moveDuplicateAppointment(manager,'source',fields),e=>e instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,4);dependencies.locks.clear();options.failPatchStatus=400;await assert.rejects(()=>crm.moveDuplicateAppointment(manager,'source',fields),e=>e.status===400);assert.equal(dependencies.locks.size,0);delete options.failPatchStatus;options.failPatch='activities';await assert.rejects(()=>crm.moveDuplicateAppointment(manager,'source',fields),e=>e instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,4);assert.equal(dependencies.appointments.get('booking').leadId,'retained');assert.equal(dependencies.appointments.get('booking').version,2);}
 finally{delete process.env.CRM_DUPLICATE_APPOINTMENT_MOVE_ENABLED;process.env.NODE_ENV='test';}
});


test('duplicate appointment move and competing booking serialize without overlapping reservations',async()=>{
 process.env.CRM_DUPLICATE_APPOINTMENT_MOVE_ENABLED='true';
 try {
  for(const first of ['move','booking']){
   const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id};leads=new Map([['source',{...lead,$id:'source'}],['retained',{...lead,$id:'retained'}],['other',{...lead,$id:'other'}]]);activities=new Map();dependencies.appointments=new Map([['booking',{$id:'booking',leadId:'source',owner:counselor.$id,version:1,title:'Synthetic',startsAt:'2030-01-02T10:00:00.000Z',endsAt:'2030-01-02T11:00:00.000Z',status:'Booked'}]]);
   const moveFields=form({retainedEnquiry:'retained',appointmentId:'booking',appointmentVersion:'1',reason:'Review',version:'1',targetVersion:'1'});
   const bookingFields=form({title:'Synthetic conflicting booking',startsAt:'2030-01-02T10:30:00Z',endsAt:'2030-01-02T11:30:00Z',location:'Office'});
   let release,entered;const wait=new Promise(r=>release=r),hit=new Promise(r=>entered=r);
   options.pause=first==='move'?{collection:'appointments',method:'PATCH',enter:entered,wait}:{collection:'appointments',method:'GET',enter:entered,wait};
   const moving=()=>crm.moveDuplicateAppointment(manager,'source',moveFields);const booking=()=>bookingService.bookAppointment(manager,'other',bookingFields);
   const initial=first==='move'?moving():booking();await hit;const concurrent=first==='move'?booking():moving();await new Promise(r=>setImmediate(r));release();
   const results=await Promise.allSettled([initial,concurrent]);const moveResult=results[first==='move'?0:1],bookingResult=results[first==='move'?1:0];
   assert.equal(moveResult.status,'fulfilled');assert.equal(bookingResult.status,'rejected');assert.equal(bookingResult.reason.status,409);assert.equal(dependencies.appointments.size,1);assert.equal(dependencies.appointments.get('booking').leadId,'retained');assert.equal(dependencies.appointments.get('booking').startsAt,'2030-01-02T10:00:00.000Z');
  }
 } finally{delete process.env.CRM_DUPLICATE_APPOINTMENT_MOVE_ENABLED;}
});

test('duplicate document transfer preserves private metadata and rejects stale or competing moves',async()=>{
 const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id};leads.set('source',{...lead,$id:'source'});leads.set('retained',{...lead,$id:'retained'});
 const document={$id:'document',leadId:'source',fileId:'private-file',name:'Synthetic.pdf',mime:'application/pdf',category:'Passport',status:'Accepted',scannedAt:'2030-01-01T00:00:00Z',checksum:'synthetic',reviewVersion:1,reviewNotes:'Synthetic'};dependencies.documents.set('document',document);
 const fields=form({retainedEnquiry:'retained',documentId:'document',documentVersion:'1',reason:'Review',version:'1',targetVersion:'1'});await assert.rejects(()=>crm.moveDuplicateDocument(manager,'source',fields),errorStatus(404));process.env.CRM_DUPLICATE_DOCUMENT_MOVE_ENABLED='true';
 try {await assert.rejects(()=>crm.moveDuplicateDocument(counselor,'source',fields),errorStatus(403));const preview=await crm.previewDuplicate(manager,'source','retained',true);assert.equal(preview.documentTotal,1);assert.equal(preview.documents[0].$id,'document');fields.set('documentVersion','0');await assert.rejects(()=>crm.moveDuplicateDocument(manager,'source',fields),errorStatus(409));fields.set('documentVersion','1');leads.get('retained').teamId='other';await assert.rejects(()=>crm.moveDuplicateDocument(manager,'source',fields),errorStatus(409));leads.get('retained').teamId='';const outcomes=await Promise.allSettled([crm.moveDuplicateDocument(manager,'source',fields),crm.moveDuplicateDocument(manager,'source',fields)]);assert.equal(outcomes.filter(x=>x.status==='fulfilled').length,1);assert.equal(outcomes.find(x=>x.status==='rejected').reason.status,409);assert.deepEqual(dependencies.documents.get('document'),{...document,leadId:'retained',reviewVersion:2});}
 finally{delete process.env.CRM_DUPLICATE_DOCUMENT_MOVE_ENABLED;}
});

test('uncertain duplicate document mutation retains locks and leaves private file metadata intact',async()=>{
 const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id};leads.set('source',{...lead,$id:'source'});leads.set('retained',{...lead,$id:'retained'});dependencies.documents.set('document',{$id:'document',leadId:'source',fileId:'private-file',reviewVersion:0});dependencies.locks=new Map();const fields=form({retainedEnquiry:'retained',documentId:'document',documentVersion:'0',reason:'Review',version:'1',targetVersion:'1'});process.env.CRM_DUPLICATE_DOCUMENT_MOVE_ENABLED='true';process.env.NODE_ENV='production';
 try {options.failAudit=true;await assert.rejects(()=>crm.moveDuplicateDocument(manager,'source',fields),e=>e instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,3);assert.equal(dependencies.documents.get('document').leadId,'source');dependencies.locks.clear();options.failAudit=false;options.failPatch='documents';await assert.rejects(()=>crm.moveDuplicateDocument(manager,'source',fields),e=>e instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,3);dependencies.locks.clear();options.failPatchStatus=400;await assert.rejects(()=>crm.moveDuplicateDocument(manager,'source',fields),e=>e.status===400);assert.equal(dependencies.locks.size,0);delete options.failPatchStatus;options.failPatch='activities';await assert.rejects(()=>crm.moveDuplicateDocument(manager,'source',fields),e=>e instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,3);assert.equal(dependencies.documents.get('document').fileId,'private-file');assert.equal(dependencies.documents.get('document').leadId,'retained');}
 finally{delete process.env.CRM_DUPLICATE_DOCUMENT_MOVE_ENABLED;process.env.NODE_ENV='test';}
});

test('duplicate document movement and review reject the stale competing operation',async()=>{
 process.env.CRM_DUPLICATE_DOCUMENT_MOVE_ENABLED='true';
 try {for(const first of ['move','review']){
  const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id};leads=new Map([['source',{...lead,$id:'source'}],['retained',{...lead,$id:'retained'}]]);activities=new Map();dependencies.documents=new Map([['document',{$id:'document',leadId:'source',fileId:'private-file',status:'Pending review',expiresAt:'',scannedAt:'2030-01-01T00:00:00Z',reviewVersion:0,reviewNotes:''}]]);
  const fields=form({retainedEnquiry:'retained',documentId:'document',documentVersion:'0',reason:'Review',version:'1',targetVersion:'1'});let release,entered;const wait=new Promise(r=>release=r),hit=new Promise(r=>entered=r);options.pause={collection:'documents',method:'PATCH',enter:entered,wait};
  const move=()=>crm.moveDuplicateDocument(manager,'source',fields),review=()=>documentWorkflow.reviewClientDocument(manager,'source','document','Accepted','','Synthetic','0');const initial=first==='move'?move():review();await hit;const concurrent=first==='move'?review():move();await new Promise(r=>setImmediate(r));release();const result=await Promise.allSettled([initial,concurrent]);assert.equal(result[0].status,'fulfilled');assert.equal(result[1].status,'rejected');assert.ok([403,409].includes(result[1].reason.status));assert.equal(dependencies.documents.get('document').reviewVersion,1);
 }}finally{delete process.env.CRM_DUPLICATE_DOCUMENT_MOVE_ENABLED;}
});

test('duplicate reference repoint preserves history and rejects mismatched or cyclic choices',async()=>{
 const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id};leads.set('source',{...lead,$id:'source'});leads.set('retained',{...lead,$id:'retained'});leads.set('reference',{...lead,$id:'reference',stage:'Archived',duplicateOf:'source',duplicatePriorStage:'New',version:2});const fields=form({retainedEnquiry:'retained',referenceId:'reference',referenceVersion:'2',reason:'Review',version:'1',targetVersion:'1'});
 await assert.rejects(()=>crm.repointDuplicateReference(manager,'source',fields),errorStatus(404));process.env.CRM_DUPLICATE_REFERENCE_MOVE_ENABLED='true';
 try {await assert.rejects(()=>crm.repointDuplicateReference(counselor,'source',fields),errorStatus(403));const preview=await crm.previewDuplicate(manager,'source','retained',true);assert.equal(preview.referenceTotal,1);assert.equal(preview.references[0].$id,'reference');fields.set('referenceVersion','1');await assert.rejects(()=>crm.repointDuplicateReference(manager,'source',fields),errorStatus(409));fields.set('referenceVersion','2');leads.get('reference').teamId='other';await assert.rejects(()=>crm.repointDuplicateReference(manager,'source',fields),errorStatus(409));leads.get('reference').teamId='';fields.set('referenceId','retained');await assert.rejects(()=>crm.repointDuplicateReference(manager,'source',fields),errorStatus(400));fields.set('referenceId','reference');const outcomes=await Promise.allSettled([crm.repointDuplicateReference(manager,'source',fields),crm.repointDuplicateReference(manager,'source',fields)]);assert.equal(outcomes.filter(x=>x.status==='fulfilled').length,1);assert.equal(outcomes.find(x=>x.status==='rejected').reason.status,409);assert.equal(leads.get('reference').duplicateOf,'retained');assert.equal(leads.get('reference').version,3);assert.equal(leads.get('reference').duplicatePriorStage,'New');assert.equal(leads.get('reference').stage,'Archived');await crm.resolveDuplicate(manager,'source',form({intent:'mark-duplicate',retainedEnquiry:'retained',version:'1',targetVersion:'1',reason:'Confirmed duplicate'}));assert.equal(leads.get('source').duplicateOf,'retained');assert.equal(leads.get('reference').duplicateOf,'retained');}
 finally{delete process.env.CRM_DUPLICATE_REFERENCE_MOVE_ENABLED;}
});

test('uncertain duplicate reference audit or write retains all enquiry and staff locks',async()=>{
 const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id};leads.set('source',{...lead,$id:'source'});leads.set('retained',{...lead,$id:'retained'});leads.set('reference',{...lead,$id:'reference',stage:'Archived',duplicateOf:'source'});dependencies.locks=new Map();const fields=form({retainedEnquiry:'retained',referenceId:'reference',referenceVersion:'1',reason:'Review',version:'1',targetVersion:'1'});process.env.CRM_DUPLICATE_REFERENCE_MOVE_ENABLED='true';process.env.NODE_ENV='production';
 try {options.failAudit=true;await assert.rejects(()=>crm.repointDuplicateReference(manager,'source',fields),e=>e instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,4);assert.equal(leads.get('reference').duplicateOf,'source');dependencies.locks.clear();options.failAudit=false;options.failPatch='leads';await assert.rejects(()=>crm.repointDuplicateReference(manager,'source',fields),e=>e instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,4);dependencies.locks.clear();options.failPatchStatus=400;await assert.rejects(()=>crm.repointDuplicateReference(manager,'source',fields),e=>e.status===400);assert.equal(dependencies.locks.size,0);delete options.failPatchStatus;options.failPatch='activities';await assert.rejects(()=>crm.repointDuplicateReference(manager,'source',fields),e=>e instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,4);assert.equal(leads.get('reference').duplicateOf,'retained');}
 finally{delete process.env.CRM_DUPLICATE_REFERENCE_MOVE_ENABLED;process.env.NODE_ENV='test';}
});


test('duplicate follow-up reconciliation requires explicit choice and preserves the selected date',async()=>{
 const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id};
 const sourceDate='2030-01-02T10:00:00.000Z',retainedDate='2030-01-03T10:00:00.000Z';
 for(const choice of ['source','retained']){leads=new Map([['source',{...lead,$id:'source',nextFollowUp:sourceDate}],['retained',{...lead,$id:'retained',nextFollowUp:retainedDate}]]);activities=new Map();const fields=form({retainedEnquiry:'retained',dateChoice:choice,reason:'Review dates',version:'1',targetVersion:'1'});
  if(!process.env.CRM_DUPLICATE_FOLLOWUP_DATE_ENABLED)await assert.rejects(()=>crm.reconcileDuplicateFollowUp(manager,'source',fields),errorStatus(404));process.env.CRM_DUPLICATE_FOLLOWUP_DATE_ENABLED='true';
  await assert.rejects(()=>crm.reconcileDuplicateFollowUp(counselor,'source',fields),errorStatus(403));fields.set('dateChoice','');await assert.rejects(()=>crm.reconcileDuplicateFollowUp(manager,'source',fields),errorStatus(400));fields.set('dateChoice',choice);
  await crm.reconcileDuplicateFollowUp(manager,'source',fields);assert.equal(leads.get('source').nextFollowUp,'');assert.equal(leads.get('source').version,2);assert.equal(leads.get('retained').nextFollowUp,choice==='source'?sourceDate:retainedDate);assert.equal(leads.get('retained').version,choice==='source'?2:1);await assert.rejects(()=>crm.reconcileDuplicateFollowUp(manager,'source',fields),errorStatus(409));
 }delete process.env.CRM_DUPLICATE_FOLLOWUP_DATE_ENABLED;
});

test('partly reconciled duplicate dates retain both enquiry locks and staff lock even after definite source rejection',async()=>{
 const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id};leads.set('source',{...lead,$id:'source',nextFollowUp:'2030-01-02T10:00:00Z'});leads.set('retained',{...lead,$id:'retained',nextFollowUp:'2030-01-03T10:00:00Z'});dependencies.locks=new Map();const fields=form({retainedEnquiry:'retained',dateChoice:'source',reason:'Review',version:'1',targetVersion:'1'});process.env.CRM_DUPLICATE_FOLLOWUP_DATE_ENABLED='true';process.env.NODE_ENV='production';
 try {options.failPatch='leads';options.failPatchId='source';options.failPatchStatus=400;await assert.rejects(()=>crm.reconcileDuplicateFollowUp(manager,'source',fields),e=>e instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,3);assert.equal(leads.get('retained').nextFollowUp,'2030-01-02T10:00:00Z');assert.equal(leads.get('source').nextFollowUp,'2030-01-02T10:00:00Z');assert.equal(leads.get('retained').version,2);assert.equal(leads.get('source').version,1);}
 finally{delete process.env.CRM_DUPLICATE_FOLLOWUP_DATE_ENABLED;process.env.NODE_ENV='test';}
});

test('duplicate date reconciliation retains locks for ambiguous audit and each write phase',async()=>{
 const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id};const sourceDate='2030-01-02T10:00:00Z',targetDate='2030-01-03T10:00:00Z';
 process.env.CRM_DUPLICATE_FOLLOWUP_DATE_ENABLED='true';process.env.NODE_ENV='production';
 try {for(const phase of ['audit','target','source-only','final-audit']){
  leads=new Map([['source',{...lead,$id:'source',nextFollowUp:sourceDate}],['retained',{...lead,$id:'retained',nextFollowUp:targetDate}]]);activities=new Map();dependencies.locks=new Map();options={};
  const choice=phase==='source-only'?'retained':'source',fields=form({retainedEnquiry:'retained',dateChoice:choice,reason:'Review',version:'1',targetVersion:'1'});
  if(phase==='audit')options.failAudit=true;else if(phase==='target'){options.failPatch='leads';options.failPatchId='retained';}else if(phase==='source-only'){options.failPatch='leads';options.failPatchId='source';}else options.failPatch='activities';
  await assert.rejects(()=>crm.reconcileDuplicateFollowUp(manager,'source',fields),e=>e instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,3);
  if(phase==='final-audit'){assert.equal(leads.get('source').nextFollowUp,'');assert.equal(leads.get('retained').nextFollowUp,sourceDate);}else{assert.equal(leads.get('source').nextFollowUp,sourceDate);assert.equal(leads.get('retained').nextFollowUp,targetDate);}
 }
 }finally{delete process.env.CRM_DUPLICATE_FOLLOWUP_DATE_ENABLED;process.env.NODE_ENV='test';}
});

test('duplicate date reconciliation and ordinary lead or reviewed reminder edits serialize in either order',async()=>{
 const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id,priority:'Normal'};const sourceDate='2030-01-02T10:00:00Z',targetDate='2030-01-03T10:00:00Z',editedDate='2030-01-04T10:00:00Z';process.env.CRM_DUPLICATE_FOLLOWUP_DATE_ENABLED='true';
 try {for(const profile of [false,true])for(const first of ['reconcile','edit']){
  leads=new Map([['source',{...lead,$id:'source',nextFollowUp:sourceDate}],['retained',{...lead,$id:'retained',nextFollowUp:targetDate}]]);activities=new Map();options={};
  const reconcileFields=form({retainedEnquiry:'retained',dateChoice:'source',reason:'Review',version:'1',targetVersion:'1'}),editFields={version:1,operation:'set',previous:new Date(sourceDate).toISOString(),dueAt:new Date(editedDate).toISOString(),reason:'Review'};
  let release,entered;const wait=new Promise(r=>release=r),hit=new Promise(r=>entered=r);options.pause={collection:'leads',method:'PATCH',enter:entered,wait};
  const reconcile=()=>crm.reconcileDuplicateFollowUp(manager,'source',reconcileFields),edit=()=>profile?crm.updateLead(counselor,'source',form({stage:'New',priority:'High',version:'1'})):reminders.changeReminder(counselor,'source',editFields);const initial=first==='reconcile'?reconcile():edit();await hit;const concurrent=first==='reconcile'?edit():reconcile();await new Promise(r=>setImmediate(r));release();const results=await Promise.allSettled([initial,concurrent]);assert.equal(results[0].status,'fulfilled');assert.equal(results[1].status,'rejected');assert.equal(results[1].reason.status,409);
  if(first==='reconcile'){assert.equal(leads.get('source').nextFollowUp,'');assert.equal(leads.get('retained').nextFollowUp,sourceDate);}else{assert.equal(leads.get('source').priority,profile?'High':'Normal');assert.equal(leads.get('source').nextFollowUp,profile?sourceDate:'2030-01-04T10:00:00.000Z');assert.equal(leads.get('retained').nextFollowUp,targetDate);}
 }
 }finally{delete process.env.CRM_DUPLICATE_FOLLOWUP_DATE_ENABLED;}
});

test('duplicate date reconciliation avoids unnecessary target writes and refuses an empty retained choice',async()=>{
 const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id},date='2030-01-02T10:00:00Z';leads.set('source',{...lead,$id:'source',nextFollowUp:date});leads.set('retained',{...lead,$id:'retained',nextFollowUp:''});const fields=form({retainedEnquiry:'retained',dateChoice:'retained',reason:'Review',version:'1',targetVersion:'1'});process.env.CRM_DUPLICATE_FOLLOWUP_DATE_ENABLED='true';
 try{await assert.rejects(()=>crm.reconcileDuplicateFollowUp(manager,'source',fields),errorStatus(409));leads.get('retained').nextFollowUp=date;fields.set('dateChoice','source');options.failPatch='leads';options.failPatchId='retained';await crm.reconcileDuplicateFollowUp(manager,'source',fields);assert.equal(leads.get('retained').version,1);assert.equal(leads.get('retained').nextFollowUp,date);assert.equal(leads.get('source').nextFollowUp,'');}
 finally{delete process.env.CRM_DUPLICATE_FOLLOWUP_DATE_ENABLED;}
});

test('duplicate field review and priority choice preserve original enquiry attribution',async()=>{
 const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id,name:'Synthetic',email:'synthetic@example.invalid',phone:'',source:'Synthetic source'};
 for(const choice of ['source','retained']){
  leads=new Map([['source',{...lead,$id:'source',priority:'Urgent'}],['retained',{...lead,$id:'retained',priority:'Normal',source:'Synthetic retained'}]]);activities=new Map();const fields=form({retainedEnquiry:'retained',priorityChoice:choice,reason:'Review',version:'1',targetVersion:'1'});
  if(!process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED)await assert.rejects(()=>crm.reconcileDuplicatePriority(manager,'source',fields),errorStatus(404));process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED='true';
  await assert.rejects(()=>crm.reconcileDuplicatePriority(counselor,'source',fields),errorStatus(403));const preview=await crm.previewDuplicate(manager,'source','retained',true);assert.equal(preview.fieldReview.source.priority,'Urgent');assert.equal(preview.fieldReview.retained.attribution,'Synthetic retained');
  fields.set('priorityChoice','');await assert.rejects(()=>crm.reconcileDuplicatePriority(manager,'source',fields),errorStatus(400));fields.set('priorityChoice',choice);await crm.reconcileDuplicatePriority(manager,'source',fields);assert.equal(leads.get('source').priority,'Urgent');assert.equal(leads.get('source').source,'Synthetic source');assert.equal(leads.get('retained').source,'Synthetic retained');assert.equal(leads.get('retained').priority,choice==='source'?'Urgent':'Normal');assert.equal(leads.get('retained').version,choice==='source'?2:1);
 }
 delete process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED;
});

test('duplicate stage decisions preserve the source and reject unsafe states',async()=>{
 const base={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,owner:counselor.$id};
 const fields=form({retainedEnquiry:'retained',stageChoice:'source',reason:'Review',version:'1',targetVersion:'1'});
 process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED='true';
 try {
  leads=new Map([['source',{...base,$id:'source',stage:'Contacted'}],['retained',{...base,$id:'retained',stage:'New',intakeRouting:'pending'}]]);activities=new Map();
  await assert.rejects(()=>crm.reconcileDuplicateStage(manager,'source',fields),errorStatus(404));process.env.CRM_DUPLICATE_STAGE_REVIEW_ENABLED='true';
  await assert.rejects(()=>crm.reconcileDuplicateStage(counselor,'source',fields),errorStatus(403));
  leads.get('source').stage='Lost';await assert.rejects(()=>crm.reconcileDuplicateStage(manager,'source',fields),errorStatus(409));
  leads.get('source').stage='Converted';await assert.rejects(()=>crm.reconcileDuplicateStage(manager,'source',fields),errorStatus(409));
  leads.get('source').stage='Contacted';leads.get('source').version=2;await assert.rejects(()=>crm.reconcileDuplicateStage(manager,'source',fields),errorStatus(409));leads.get('source').version=1;
  leads.get('retained').teamId='other';await assert.rejects(()=>crm.reconcileDuplicateStage(manager,'source',fields),errorStatus(409));leads.get('retained').teamId='';
  await crm.reconcileDuplicateStage(manager,'source',fields);assert.equal(leads.get('source').stage,'Contacted');assert.equal(leads.get('retained').stage,'Contacted');assert.equal(leads.get('retained').version,2);assert.equal(leads.get('retained').intakeRouting,'');
  fields.set('targetVersion','2');fields.set('stageChoice','retained');await crm.reconcileDuplicateStage(manager,'source',fields);assert.equal(leads.get('retained').version,2);
 } finally {delete process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED;delete process.env.CRM_DUPLICATE_STAGE_REVIEW_ENABLED;}
});

test('uncertain duplicate stage writes retain both enquiry and staff locks',async()=>{
 const base={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,owner:counselor.$id};
 process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED='true';process.env.CRM_DUPLICATE_STAGE_REVIEW_ENABLED='true';process.env.NODE_ENV='production';
 try {for(const phase of ['audit','write','final-audit']){leads=new Map([['source',{...base,$id:'source',stage:'Contacted'}],['retained',{...base,$id:'retained',stage:'New'}]]);activities=new Map();dependencies.locks=new Map();options={};if(phase==='audit')options.failAudit=true;else options.failPatch=phase==='write'?'leads':'activities';await assert.rejects(()=>crm.reconcileDuplicateStage(manager,'source',form({retainedEnquiry:'retained',stageChoice:'source',reason:'Review',version:'1',targetVersion:'1'})),e=>e instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,3);assert.equal(leads.get('retained').stage,phase==='final-audit'?'Contacted':'New');}}
 finally{delete process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED;delete process.env.CRM_DUPLICATE_STAGE_REVIEW_ENABLED;process.env.NODE_ENV='test';}
});

test('duplicate priority ambiguity retains enquiry and staff locks',async()=>{
 const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id};process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED='true';process.env.NODE_ENV='production';
 try {for(const phase of ['audit','write','final-audit']){leads=new Map([['source',{...lead,$id:'source',priority:'Urgent'}],['retained',{...lead,$id:'retained',priority:'Normal'}]]);activities=new Map();dependencies.locks=new Map();options={};if(phase==='audit')options.failAudit=true;else options.failPatch=phase==='write'?'leads':'activities';await assert.rejects(()=>crm.reconcileDuplicatePriority(manager,'source',form({retainedEnquiry:'retained',priorityChoice:'source',reason:'Review',version:'1',targetVersion:'1'})),e=>e instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,3);assert.equal(leads.get('retained').priority,phase==='final-audit'?'Urgent':'Normal');}}
 finally{delete process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED;process.env.NODE_ENV='test';}
});

test('duplicate priority choice rejects stale or mismatched enquiries and leaves a no-op target untouched',async()=>{
 const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id,priority:'Urgent'};leads.set('source',{...lead,$id:'source'});leads.set('retained',{...lead,$id:'retained'});const fields=form({retainedEnquiry:'retained',priorityChoice:'source',reason:'Review',version:'1',targetVersion:'1'});process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED='true';
 try {leads.get('source').version=2;await assert.rejects(()=>crm.reconcileDuplicatePriority(manager,'source',fields),errorStatus(409));leads.get('source').version=1;leads.get('retained').teamId='other';await assert.rejects(()=>crm.reconcileDuplicatePriority(manager,'source',fields),errorStatus(409));leads.get('retained').teamId='';leads.get('source').priority='unknown';await assert.rejects(()=>crm.reconcileDuplicatePriority(manager,'source',fields),errorStatus(409));leads.get('source').priority='Urgent';options.failPatch='leads';await crm.reconcileDuplicatePriority(manager,'source',fields);assert.equal(leads.get('retained').version,1);assert.equal(leads.get('retained').priority,'Urgent');}
 finally{delete process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED;}
});

test('duplicate priority definite rejection releases enquiry and staff locks',async()=>{
 const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id};leads.set('source',{...lead,$id:'source',priority:'Urgent'});leads.set('retained',{...lead,$id:'retained',priority:'Normal'});dependencies.locks=new Map();options.failPatch='leads';options.failPatchStatus=400;process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED='true';process.env.NODE_ENV='production';
 try {await assert.rejects(()=>crm.reconcileDuplicatePriority(manager,'source',form({retainedEnquiry:'retained',priorityChoice:'source',reason:'Review',version:'1',targetVersion:'1'})),e=>e.status===400);assert.equal(dependencies.locks.size,0);assert.equal(leads.get('retained').priority,'Normal');}
 finally{delete process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED;process.env.NODE_ENV='test';}
});

test('priority reconciliation and ordinary lead edits reject stale work in both lock orders',async()=>{
 const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id,nextFollowUp:''};process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED='true';
 try {for(const first of ['reconcile','edit']){
  leads=new Map([['source',{...lead,$id:'source',priority:'Urgent'}],['retained',{...lead,$id:'retained',priority:'Normal'}]]);activities=new Map();options={};
  const fields=form({retainedEnquiry:'retained',priorityChoice:'source',reason:'Review',version:'1',targetVersion:'1'}),editFields=form({stage:'New',priority:'High',nextFollowUp:'',version:'1'});
  let release,entered;const wait=new Promise(r=>release=r),hit=new Promise(r=>entered=r);options.pause={collection:'leads',method:'PATCH',enter:entered,wait};
  const reconcile=()=>crm.reconcileDuplicatePriority(manager,'source',fields),edit=()=>crm.updateLead(counselor,'retained',editFields);const initial=first==='reconcile'?reconcile():edit();await hit;const concurrent=first==='reconcile'?edit():reconcile();await new Promise(r=>setImmediate(r));release();const results=await Promise.allSettled([initial,concurrent]);assert.equal(results[0].status,'fulfilled');assert.equal(results[1].status,'rejected');assert.equal(results[1].reason.status,409);assert.equal(leads.get('retained').priority,first==='reconcile'?'Urgent':'High');assert.equal(leads.get('retained').version,2);
 }}finally{delete process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED;}
});

test('guided duplicate reconciliation preserves submissions and history through final archive',async()=>{
 const flags=['CRM_DUPLICATE_CONSULTATION_MOVE_ENABLED','CRM_DUPLICATE_APPLICATION_MOVE_ENABLED','CRM_DUPLICATE_APPOINTMENT_MOVE_ENABLED','CRM_DUPLICATE_DOCUMENT_MOVE_ENABLED','CRM_DUPLICATE_REFERENCE_MOVE_ENABLED','CRM_DUPLICATE_FOLLOWUP_DATE_ENABLED','CRM_DUPLICATE_FIELD_REVIEW_ENABLED'];for(const flag of flags)process.env[flag]='true';
 const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id,priority:'Normal',nextFollowUp:'',name:'Synthetic',email:'synthetic@example.invalid',phone:'',source:'Synthetic original',details:'Synthetic original enquiry'};
 leads.set('source',{...lead,$id:'source',priority:'Urgent',nextFollowUp:'2030-01-02T10:00:00Z'});leads.set('retained',{...lead,$id:'retained',source:'Synthetic retained',nextFollowUp:'2030-01-03T10:00:00Z'});leads.set('reference',{...lead,$id:'reference',stage:'Archived',duplicateOf:'source',duplicatePriorStage:'New'});
 dependencies.tasks.set('open',{$id:'open',leadId:'source',owner:counselor.$id,status:'Open',version:1,title:'Synthetic task',dueAt:'2030-01-04T10:00:00Z'});dependencies.tasks.set('closed',{$id:'closed',leadId:'source',owner:counselor.$id,status:'Completed',version:1});
 dependencies.consultations.set('consultation',{$id:'consultation',leadId:'source',counselor:counselor.$id,counselorName:'Synthetic',destination:'Italy',heldOn:'2030-01-01'});dependencies.cases.set('application',{$id:'application',leadId:'source',owner:counselor.$id,version:1,kind:'Education',institution:'Synthetic school',course:'Synthetic course',stage:'Submitted'});dependencies.appointments.set('appointment',{$id:'appointment',leadId:'source',owner:counselor.$id,version:1,title:'Synthetic meeting',startsAt:'2030-01-05T10:00:00Z',endsAt:'2030-01-05T11:00:00Z',status:'Booked'});dependencies.documents.set('document',{$id:'document',leadId:'source',fileId:'synthetic-file',reviewVersion:0,name:'Synthetic.pdf',category:'Passport',status:'Accepted',scannedAt:'2030-01-01T00:00:00Z'});activities.set('original',{$id:'original',entityId:'source',entityType:'lead',event:'Note added',details:'Synthetic historical activity'});
 const current=()=>({retainedEnquiry:'retained',version:String(leads.get('source').version),targetVersion:String(leads.get('retained').version),reason:'Synthetic duplicate review'});
 try {
  const initial=await crm.previewDuplicate(manager,'source','retained',true);assert.equal(initial.readiness.filter(item=>item.blocked).length,7);assert.ok(initial.readiness.find(item=>item.kind==='date').webEnabled);assert.ok(initial.readiness.find(item=>item.kind==='task').webEnabled);delete process.env.CRM_DUPLICATE_APPLICATION_MOVE_ENABLED;const unavailable=await crm.previewDuplicate(manager,'source','retained',true);assert.equal(unavailable.readiness.find(item=>item.kind==='application').webEnabled,false);process.env.CRM_DUPLICATE_APPLICATION_MOVE_ENABLED='true';
  await assert.rejects(()=>crm.resolveDuplicate(manager,'source',form({...current(),intent:'mark-duplicate'})),errorStatus(409));
  await crm.reconcileDuplicatePriority(manager,'source',form({...current(),priorityChoice:'source'}));await crm.reconcileDuplicateFollowUp(manager,'source',form({...current(),dateChoice:'source'}));
  await crm.repointDuplicateReference(manager,'source',form({...current(),referenceId:'reference',referenceVersion:'1'}));
  await crm.moveDuplicateConsultation(manager,'source',form({...current(),consultationId:'consultation'}));
  await crm.moveDuplicateApplication(manager,'source',form({...current(),applicationId:'application',applicationVersion:'1'}));
  await crm.moveDuplicateAppointment(manager,'source',form({...current(),appointmentId:'appointment',appointmentVersion:'1'}));
  await crm.moveDuplicateDocument(manager,'source',form({...current(),documentId:'document',documentVersion:'0'}));
  await crm.moveDuplicateTask(manager,'source',form({...current(),taskId:'open',taskVersion:'1'}));
  const ready=await crm.previewDuplicate(manager,'source','retained',true);assert.equal(ready.readiness.some(item=>item.blocked),false);
  await crm.resolveDuplicate(manager,'source',form({...current(),intent:'mark-duplicate'}));
  assert.equal(leads.get('source').duplicateOf,'retained');assert.equal(leads.get('source').details,'Synthetic original enquiry');assert.equal(leads.get('source').source,'Synthetic original');assert.equal(leads.get('retained').source,'Synthetic retained');assert.equal(leads.get('retained').priority,'Urgent');assert.equal(leads.get('retained').nextFollowUp,'2030-01-02T10:00:00Z');assert.equal(leads.get('reference').duplicateOf,'retained');
  for(const [collection,id] of [['tasks','open'],['consultations','consultation'],['cases','application'],['appointments','appointment'],['documents','document']])assert.equal(dependencies[collection].get(id).leadId,'retained');
  assert.equal(dependencies.tasks.get('closed').leadId,'source');assert.equal(dependencies.documents.get('document').fileId,'synthetic-file');assert.equal(dependencies.appointments.get('appointment').startsAt,'2030-01-05T10:00:00Z');assert.equal(activities.get('original').entityId,'source');
 }finally{for(const flag of flags)delete process.env[flag];}
});


test('first-contact tasks defer unassigned enquiries and create exactly once after assignment',async()=>{
 const base={$id:'new-lead',$createdAt:'2030-01-01T10:00:00.000Z',owner:'',stage:'New',version:1,firstContactState:'pending'};leads.set('new-lead',base);const previous=process.env.ENABLE_FIRST_CONTACT_TASKS;process.env.ENABLE_FIRST_CONTACT_TASKS='true';
 try{assert.equal(await firstContact.createFirstContactTask(manager.$id,'new-lead'),'deferred');assert.equal(dependencies.tasks.size,0);leads.get('new-lead').owner=counselor.$id;const outcomes=await Promise.all([firstContact.createFirstContactTask(manager.$id,'new-lead'),firstContact.createFirstContactTask(manager.$id,'new-lead')]);assert.deepEqual(outcomes.sort(),['already-handled','created']);assert.equal(dependencies.tasks.size,1);const task=[...dependencies.tasks.values()][0];assert.equal(task.owner,counselor.$id);assert.equal(task.dueAt,'2030-01-01T11:00:00.000Z');assert.equal(task.leadId,'new-lead');assert.equal(leads.get('new-lead').firstContactState,'created');assert.equal(leads.get('new-lead').version,2);assert.equal([...activities.values()][0].event,'First-contact task created');}
 finally{if(previous===undefined)delete process.env.ENABLE_FIRST_CONTACT_TASKS;else process.env.ENABLE_FIRST_CONTACT_TASKS=previous;}
});

test('first-contact worker skips advanced enquiries and pages assigned and unassigned markers',async()=>{
 process.env.ENABLE_FIRST_CONTACT_TASKS='true';const base={$createdAt:'2030-01-01T10:00:00.000Z',owner:counselor.$id,stage:'New',version:1,firstContactState:'pending'};leads.set('a',{$id:'a',...base});leads.set('b',{$id:'b',...base,owner:''});leads.set('c',{$id:'c',...base,stage:'Contacted'});
 try{await assert.rejects(()=>firstContact.firstContactPage(counselor.$id),errorStatus(403));const page=await firstContact.firstContactPage(manager.$id);assert.equal(page.created,1);assert.equal(page.deferred,1);assert.equal(page.skipped,1);assert.equal(leads.get('c').firstContactState,'skipped');assert.equal(dependencies.tasks.size,1);assert.equal(leads.get('b').firstContactState,'pending');}
 finally{delete process.env.ENABLE_FIRST_CONTACT_TASKS;}
});

test('first-contact task retries a lost creation acknowledgement and reuses audit across worker actors',async()=>{
 process.env.ENABLE_FIRST_CONTACT_TASKS='true';leads.set('source',{$id:'source',$createdAt:'2030-01-01T10:00:00.000Z',owner:counselor.$id,stage:'New',version:1,firstContactState:'pending'});const alternate={...manager,$id:'other-manager'};profiles.set(alternate.$id,alternate);
 try{options.failTaskCreate=400;await assert.rejects(()=>firstContact.createFirstContactTask(manager.$id,'source'),e=>e.status===400);assert.equal(dependencies.tasks.size,0);delete options.failTaskCreate;options.loseTaskCreateAck=true;assert.equal(await firstContact.createFirstContactTask(alternate.$id,'source'),'created');assert.equal(dependencies.tasks.size,1);assert.equal(activities.size,1);assert.equal(leads.get('source').firstContactState,'created');}
 finally{delete process.env.ENABLE_FIRST_CONTACT_TASKS;}
});

test('first-contact partial writes retain locks for operator reconciliation',async()=>{
 process.env.ENABLE_FIRST_CONTACT_TASKS='true';process.env.NODE_ENV='production';leads.set('source',{$id:'source',$createdAt:'2030-01-01T10:00:00.000Z',owner:counselor.$id,stage:'New',version:1,firstContactState:'pending'});dependencies.locks=new Map();options.failPatch='activities';
 try{await assert.rejects(()=>firstContact.createFirstContactTask(manager.$id,'source'),e=>e instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,2);assert.equal(dependencies.tasks.size,1);assert.equal(leads.get('source').firstContactState,'pending');}
 finally{delete process.env.ENABLE_FIRST_CONTACT_TASKS;process.env.NODE_ENV='test';}
});

test('manual intake records a first-contact marker only when explicitly enabled',async()=>{
 try{delete process.env.ENABLE_FIRST_CONTACT_TASKS;const first=await manual.createManualLead(counselor,form());assert.equal(first.firstContactState,undefined);process.env.ENABLE_FIRST_CONTACT_TASKS='true';const second=await manual.createManualLead(counselor,form({submissionId:'d21265d0-363f-4a4c-b777-0e67b36930dd'}));assert.equal(second.firstContactState,'pending');}
 finally{delete process.env.ENABLE_FIRST_CONTACT_TASKS;}
});

test('first-contact generation and reassignment serialize in both orders',async()=>{
 process.env.ENABLE_FIRST_CONTACT_TASKS='true';const other={...counselor,$id:'other-counselor'};profiles.set(other.$id,other);
 try{for(const first of ['task','assignment']){
  leads=new Map([['source',{$id:'source',$createdAt:'2030-01-01T10:00:00.000Z',owner:counselor.$id,stage:'New',priority:'Normal',nextFollowUp:'',version:1,firstContactState:'pending'}]]);activities=new Map();dependencies.tasks=new Map();dependencies.cases=new Map();dependencies.appointments=new Map();options={};
  const assign=form({version:'1',stage:'New',priority:'Normal',owner:other.$id,nextFollowUp:'',reason:'Synthetic assignment'});let release,entered;const wait=new Promise(r=>release=r),hit=new Promise(r=>entered=r);options.pause={collection:first==='task'?'tasks':'leads',method:first==='task'?'POST':'PATCH',enter:entered,wait};
  const task=()=>firstContact.createFirstContactTask(manager.$id,'source'),assignment=()=>crm.updateLead(manager,'source',assign);const initial=first==='task'?task():assignment();await hit;const concurrent=first==='task'?assignment():task();await new Promise(r=>setImmediate(r));release();const outcomes=await Promise.allSettled([initial,concurrent]);assert.equal(outcomes[0].status,'fulfilled');
  if(first==='task'){assert.equal(outcomes[1].status,'rejected');assert.equal(outcomes[1].reason.status,409);assert.equal([...dependencies.tasks.values()][0].owner,counselor.$id);}else{assert.equal(outcomes[1].status,'fulfilled');assert.equal([...dependencies.tasks.values()][0].owner,other.$id);}
  assert.equal(dependencies.tasks.size,1);assert.equal(leads.get('source').firstContactState,'created');
 }}finally{delete process.env.ENABLE_FIRST_CONTACT_TASKS;}
});

test('first-contact rejects inconsistent audit state without creating a task',async()=>{
 process.env.ENABLE_FIRST_CONTACT_TASKS='true';leads.set('source',{$id:'source',$createdAt:'2030-01-01T10:00:00.000Z',owner:counselor.$id,stage:'New',version:1,firstContactState:'pending'});
 try{options.failTaskCreate=400;await assert.rejects(()=>firstContact.createFirstContactTask(manager.$id,'source'));delete options.failTaskCreate;const audit=[...activities.values()][0];audit.event='First-contact task created';await assert.rejects(()=>firstContact.createFirstContactTask(manager.$id,'source'),e=>e instanceof crm.UnconfirmedMutation);assert.equal(dependencies.tasks.size,0);assert.equal(leads.get('source').firstContactState,'pending');}
 finally{delete process.env.ENABLE_FIRST_CONTACT_TASKS;}
});

test('first-contact marker failures retain locks and reconcile without another task',async()=>{
 process.env.ENABLE_FIRST_CONTACT_TASKS='true';process.env.NODE_ENV='production';dependencies.locks=new Map();leads.set('source',{$id:'source',$createdAt:'2030-01-01T10:00:00.000Z',owner:counselor.$id,stage:'New',version:1,firstContactState:'pending'});options.failPatch='leads';
 try{await assert.rejects(()=>firstContact.createFirstContactTask(manager.$id,'source'),e=>e instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,2);assert.equal(dependencies.tasks.size,1);assert.equal([...activities.values()][0].event,'First-contact task created');assert.equal(leads.get('source').firstContactState,'pending');
  delete options.failPatch;dependencies.locks.clear();assert.equal(await firstContact.createFirstContactTask(manager.$id,'source'),'created');assert.equal(dependencies.tasks.size,1);assert.equal(activities.size,1);assert.equal(leads.get('source').firstContactState,'created');assert.equal(dependencies.locks.size,0);
 }finally{delete process.env.ENABLE_FIRST_CONTACT_TASKS;process.env.NODE_ENV='test';}
});

test('first-contact skip failures preserve evidence and require reconciliation',async()=>{
 process.env.ENABLE_FIRST_CONTACT_TASKS='true';process.env.NODE_ENV='production';dependencies.locks=new Map();leads.set('source',{$id:'source',$createdAt:'2030-01-01T10:00:00.000Z',owner:counselor.$id,stage:'Contacted',version:1,firstContactState:'pending'});
 try{options.failAudit=true;options.auditStatus=400;await assert.rejects(()=>firstContact.createFirstContactTask(manager.$id,'source'),e=>e.status===400);assert.equal(dependencies.locks.size,0);assert.equal(activities.size,0);
  options.auditStatus=503;await assert.rejects(()=>firstContact.createFirstContactTask(manager.$id,'source'),e=>e instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,2);assert.equal(dependencies.tasks.size,0);
  delete options.failAudit;dependencies.locks.clear();options.failPatch='leads';await assert.rejects(()=>firstContact.createFirstContactTask(manager.$id,'source'),e=>e instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,2);assert.equal([...activities.values()][0].event,'First-contact task skipped');assert.equal(leads.get('source').firstContactState,'pending');assert.equal(dependencies.tasks.size,0);
 }finally{delete process.env.ENABLE_FIRST_CONTACT_TASKS;process.env.NODE_ENV='test';}
});

test('first-contact task remains pending through attempts and is created after assignment',async()=>{
 process.env.ENABLE_FIRST_CONTACT_TASKS='true';leads.set('attempt',{$id:'attempt',$createdAt:'2030-01-01T10:00:00.000Z',owner:'',stage:'Attempting contact',version:1,firstContactState:'pending'});
 try{assert.equal(await firstContact.createFirstContactTask(manager.$id,'attempt'),'deferred');assert.equal(leads.get('attempt').firstContactState,'pending');leads.get('attempt').owner=counselor.$id;assert.equal(await firstContact.createFirstContactTask(manager.$id,'attempt'),'created');assert.equal(dependencies.tasks.size,1);assert.equal([...dependencies.tasks.values()][0].owner,counselor.$id);assert.equal(await firstContact.createFirstContactTask(manager.$id,'attempt'),'already-handled');}
 finally{delete process.env.ENABLE_FIRST_CONTACT_TASKS;}
});

test('first-contact retries a pending audit after an enquiry enters attempting contact',async()=>{
 process.env.ENABLE_FIRST_CONTACT_TASKS='true';leads.set('attempt',{$id:'attempt',$createdAt:'2030-01-01T10:00:00.000Z',owner:counselor.$id,stage:'New',version:1,firstContactState:'pending'});
 try{options.failTaskCreate=400;await assert.rejects(()=>firstContact.createFirstContactTask(manager.$id,'attempt'));delete options.failTaskCreate;leads.get('attempt').stage='Attempting contact';assert.equal(await firstContact.createFirstContactTask(manager.$id,'attempt'),'created');assert.equal(dependencies.tasks.size,1);assert.equal(activities.size,1);}
 finally{delete process.env.ENABLE_FIRST_CONTACT_TASKS;}
});

test('no-first-contact discovery respects counselor and team scope, pagination and saved views',async()=>{
 const base={priority:'High',owner:counselor.$id,teamId:'alpha',name:'Synthetic',emailKey:'',phoneKey:''};for(const [id,stage,owner,teamId] of [['new','New',counselor.$id,'alpha'],['attempt','Attempting contact',counselor.$id,'alpha'],['contacted','Contacted',counselor.$id,'alpha'],['other','New','other','beta']])leads.set(id,{$id:id,...base,stage,owner,teamId});
 const own=await crm.leadsFor(counselor,'','@first-contact',1,'High');assert.deepEqual(own.documents.map(row=>row.$id).sort(),['attempt','new']);assert.ok(queries.some(q=>q.attribute==='stage'&&q.values.join(',')==='New,Attempting contact'));assert.ok(queries.some(q=>q.attribute==='owner'&&q.values[0]===counselor.$id));
 const team={...manager,managerScope:'team',teamId:'alpha'};const scoped=await crm.leadsFor(team,'','@first-contact',2,'High');assert.equal(scoped.documents.length,0);assert.ok(queries.some(q=>q.attribute==='teamId'&&q.values[0]==='alpha'));assert.ok(queries.some(q=>q.method==='offset'&&q.values[0]===25));
 await views.changeLeadView(counselor,'save','@first-contact','High');assert.ok([...dependencies.lead_views.values()].some(row=>row.stage==='@first-contact'&&row.staffId===counselor.$id));await views.changeLeadView(counselor,'remove','@first-contact','High');assert.equal(dependencies.lead_views.size,0);
});
test('reference search is exact, scoped and fails closed on malformed references',async()=>{
 for(const [id,owner,teamId] of [['abc-123',counselor.$id,'alpha'],['foreign','other','beta']])leads.set(id,{$id:id,name:'Synthetic',owner,teamId,stage:'New',priority:'High'});
 const found=await crm.leadsFor(counselor,'ref:abc-123','New',1,'High');assert.deepEqual(found.documents.map(row=>row.$id),['abc-123']);assert.ok(queries.some(q=>q.method==='equal'&&q.attribute==='$id'&&q.values[0]==='abc-123'));assert.ok(queries.some(q=>q.method==='orderAsc'&&q.attribute==='$id'));assert.ok(queries.some(q=>q.attribute==='owner'&&q.values[0]===counselor.$id));assert.equal((await crm.leadsFor(counselor,'REF:foreign')).documents.length,0);
 const scoped={...manager,managerScope:'team',teamId:'alpha'};assert.equal((await crm.leadsFor(scoped,'ref:foreign')).documents.length,0);assert.ok(queries.some(q=>q.attribute==='teamId'&&q.values[0]==='alpha'));
 for(const term of ['ref:','ref:../invalid','ref:bad id','ref:'+'x'.repeat(37)])await assert.rejects(()=>crm.leadsFor(manager,term),errorStatus(400));
});


test('contact attempt validates scope and records a retry-safe explicit outcome',async()=>{
 process.env.CRM_CONTACT_LOG_ENABLED='true';leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New'});const input={submissionId:token,channel:'Phone',outcome:'No answer',note:' Synthetic note '};
 try{options.loseContactAck=true;const first=await contactAttempt.recordContactAttempt(counselor,'lead',input);delete options.loseContactAck;const again=await contactAttempt.recordContactAttempt(counselor,'lead',input);assert.equal(first.$id,again.$id);assert.equal(activities.size,1);assert.deepEqual(JSON.parse(first.details),{channel:'Phone',outcome:'No answer',note:'Synthetic note'});await assert.rejects(()=>contactAttempt.recordContactAttempt(counselor,'lead',{...input,outcome:'Connected'}),errorStatus(409));
  for(const change of [{channel:'Unknown'},{outcome:'Unknown'},{submissionId:'bad'},{note:'x'.repeat(2001)}])await assert.rejects(()=>contactAttempt.recordContactAttempt(counselor,'lead',{...input,...change}),errorStatus(400));
  leads.get('lead').owner='other';await assert.rejects(()=>contactAttempt.recordContactAttempt(counselor,'lead',input),errorStatus(403));assert.equal(activities.size,1);
 }finally{delete process.env.CRM_CONTACT_LOG_ENABLED;}
});
test('contact logging blocks disabled, inactive, restricted and duplicate contexts',async()=>{
 const input={submissionId:token,channel:'Phone',outcome:'Connected',note:''};leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New'});
 try{delete process.env.CRM_CONTACT_LOG_ENABLED;await assert.rejects(()=>contactAttempt.recordContactAttempt(counselor,'lead',input),errorStatus(404));process.env.CRM_CONTACT_LOG_ENABLED='true';profiles.set(counselor.$id,{...counselor,active:false});await assert.rejects(()=>contactAttempt.recordContactAttempt(counselor,'lead',input),errorStatus(403));profiles.set(counselor.$id,counselor);profiles.set(manager.$id,{...manager,managerScope:'team',teamId:'a'});await assert.rejects(()=>contactAttempt.recordContactAttempt(manager,'lead',input),errorStatus(403));leads.get('lead').duplicateOf='other';await assert.rejects(()=>contactAttempt.recordContactAttempt(counselor,'lead',input),errorStatus(409));assert.equal(activities.size,0);}
 finally{delete process.env.CRM_CONTACT_LOG_ENABLED;}
});


test('connected contact projects the first timestamp once and unanswered attempts do not',async()=>{
 process.env.CRM_CONTACT_LOG_ENABLED='true';process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED='true';leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',version:1});const input={submissionId:token,channel:'Phone',outcome:'No answer',note:''};
 try{await contactAttempt.recordContactAttempt(counselor,'lead',input);assert.equal(leads.get('lead').firstConnectedAt,undefined);const connected={...input,submissionId:'d21265d0-363f-4a4c-b777-0e67b36930db',outcome:'Connected'};options.loseContactAck=true;const first=await contactAttempt.recordContactAttempt(counselor,'lead',connected);delete options.loseContactAck;assert.equal(leads.get('lead').firstConnectedAt,first.$createdAt);assert.equal(leads.get('lead').firstConnectedEvent,first.$id);assert.equal(leads.get('lead').version,2);await contactAttempt.recordContactAttempt(counselor,'lead',connected);assert.equal(leads.get('lead').version,2);await contactAttempt.recordContactAttempt(counselor,'lead',{...connected,submissionId:'d21265d0-363f-4a4c-b777-0e67b36930dc'});assert.equal(leads.get('lead').firstConnectedEvent,first.$id);assert.equal(leads.get('lead').version,2);}
 finally{delete process.env.CRM_CONTACT_LOG_ENABLED;delete process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED;}
});
test('connection recording and reassignment serialize without stale access or lost evidence',async()=>{
 process.env.CRM_CONTACT_LOG_ENABLED='true';process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED='true';const other={...counselor,$id:'other-counselor'};profiles.set(other.$id,other);
 try{for(const first of ['contact','assignment']){
  leads=new Map([['lead',{$id:'lead',owner:counselor.$id,stage:'New',priority:'Normal',nextFollowUp:'',version:1}]]);activities=new Map();dependencies.tasks=new Map();dependencies.cases=new Map();dependencies.appointments=new Map();options={};
  let release,entered;const wait=new Promise(r=>release=r),hit=new Promise(r=>entered=r);options.pause={collection:'leads',method:'PATCH',enter:entered,wait};
  const contact=()=>contactAttempt.recordContactAttempt(counselor,'lead',{submissionId:token,channel:'Phone',outcome:'Connected',note:''});
  const assign=()=>crm.updateLead(manager,'lead',form({version:'1',stage:'New',priority:'Normal',owner:other.$id,nextFollowUp:'',reason:'Synthetic assignment'}));
  const initial=first==='contact'?contact():assign();await hit;const concurrent=first==='contact'?assign():contact();await new Promise(r=>setImmediate(r));release();const outcomes=await Promise.allSettled([initial,concurrent]);assert.equal(outcomes[0].status,'fulfilled');assert.equal(outcomes[1].status,'rejected');assert.equal(outcomes[1].reason.status,first==='contact'?409:403);
  assert.equal(leads.get('lead').owner,first==='contact'?counselor.$id:other.$id);assert.equal(Boolean(leads.get('lead').firstConnectedEvent),first==='contact');assert.equal([...activities.values()].filter(row=>row.event==='Contact attempt logged').length,first==='contact'?1:0);
 }}finally{delete process.env.CRM_CONTACT_LOG_ENABLED;delete process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED;}
});
test('uncertain connected projection retains lead and staff locks for reconciliation',async()=>{
 process.env.CRM_CONTACT_LOG_ENABLED='true';process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED='true';process.env.NODE_ENV='production';dependencies.locks=new Map();leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',version:1});options.failPatch='leads';
 try{await assert.rejects(()=>contactAttempt.recordContactAttempt(counselor,'lead',{submissionId:token,channel:'Phone',outcome:'Connected',note:''}),error=>error instanceof crm.UnconfirmedMutation);assert.equal(activities.size,1);assert.equal(dependencies.locks.size,2);assert.equal(leads.get('lead').firstConnectedAt,undefined);delete options.failPatch;dependencies.locks.clear();await contactAttempt.recordContactAttempt(counselor,'lead',{submissionId:token,channel:'Phone',outcome:'Connected',note:''});assert.equal(activities.size,1);assert.ok(leads.get('lead').firstConnectedAt);assert.equal(dependencies.locks.size,0);}
 finally{delete process.env.CRM_CONTACT_LOG_ENABLED;delete process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED;process.env.NODE_ENV='test';}
});
test('unknown connected event creation retains locks and malformed projections fail closed',async()=>{
 process.env.CRM_CONTACT_LOG_ENABLED='true';process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED='true';process.env.NODE_ENV='production';dependencies.locks=new Map();leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',version:1});const input={submissionId:token,channel:'Phone',outcome:'Connected',note:''};
 try{options.failAudit=true;options.auditStatus=503;await assert.rejects(()=>contactAttempt.recordContactAttempt(counselor,'lead',input),error=>error instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,2);assert.equal(activities.size,0);dependencies.locks.clear();delete options.failAudit;leads.get('lead').firstConnectedAt='invalid';leads.get('lead').firstConnectedEvent='event';await assert.rejects(()=>contactAttempt.recordContactAttempt(counselor,'lead',input),errorStatus(409));assert.equal(activities.size,0);assert.equal(dependencies.locks.size,0);}
 finally{delete process.env.CRM_CONTACT_LOG_ENABLED;delete process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED;process.env.NODE_ENV='test';}
});
test('first-contact worker skips a connected enquiry and rejects malformed connection evidence',async()=>{
 process.env.ENABLE_FIRST_CONTACT_TASKS='true';leads.set('lead',{$id:'lead',$createdAt:'2030-01-01T10:00:00.000Z',owner:counselor.$id,stage:'New',version:1,firstContactState:'pending',firstConnectedAt:'2030-01-01T11:00:00.000Z',firstConnectedEvent:'event'});
 try{assert.equal(await firstContact.createFirstContactTask(manager.$id,'lead'),'skipped');assert.equal(dependencies.tasks.size,0);leads.set('bad',{$id:'bad',$createdAt:'2030-01-01T10:00:00.000Z',owner:counselor.$id,stage:'New',version:1,firstContactState:'pending',firstConnectedAt:'invalid'});await assert.rejects(()=>firstContact.createFirstContactTask(manager.$id,'bad'),errorStatus(409));}
 finally{delete process.env.ENABLE_FIRST_CONTACT_TASKS;}
});
test('pre-contact discovery excludes explicit or malformed connection markers when projection is enabled',async()=>{
 process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED='true';const base={owner:counselor.$id,stage:'New',priority:'High'};for(const [id,extra] of [['unknown',{}],['empty',{firstConnectedAt:'',firstConnectedEvent:''}],['connected',{firstConnectedAt:'2030-01-01T10:00:00.000Z',firstConnectedEvent:'event'}],['partial',{firstConnectedEvent:'event'}],['bad',{firstConnectedAt:'invalid'}]])leads.set(id,{$id:id,...base,...extra});
 try{const result=await crm.leadsFor(counselor,'','@first-contact',1,'High');assert.deepEqual(result.documents.map(row=>row.$id).sort(),['empty','unknown']);assert.equal(queries.filter(q=>q.method==='or').length,2);assert.ok(queries.some(q=>q.attribute==='owner'&&q.values[0]===counselor.$id));}finally{delete process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED;}
});
test('custom field rollout does not block creating new enquiries',async()=>{process.env.CRM_CUSTOM_FIELDS_ENABLED='true';try{const lead=await manual.createManualLead(counselor,form());assert.equal(lead.stage,'New');assert.equal(lead.owner,counselor.$id);}finally{delete process.env.CRM_CUSTOM_FIELDS_ENABLED;}});

test('service and destination filters compose with scope, stage and pagination and fail closed',async()=>{
 const base={priority:'High',stage:'New',owner:counselor.$id,teamId:'alpha',name:'Synthetic',emailKey:'',phoneKey:''};for(const [id,service,country,owner,teamId] of [['own','Education','Germany',counselor.$id,'alpha'],['other-country','Education','Italy',counselor.$id,'alpha'],['foreign','Education','Germany','other','beta']])leads.set(id,{$id:id,...base,service,country,owner,teamId});
 await assert.rejects(()=>crm.leadsFor(counselor,'','New',1,'High','','Education','Germany'),errorStatus(400));process.env.CRM_LEAD_SERVICE_DESTINATION_FILTERS_ENABLED='true';try{const result=await crm.leadsFor(counselor,'','New',1,'High','',' Education ',' Germany ');assert.deepEqual(result.documents.map(row=>row.$id),['own']);assert.ok(queries.some(q=>q.attribute==='owner'&&q.values[0]===counselor.$id));assert.ok(queries.some(q=>q.attribute==='service'&&q.values[0]==='Education'));assert.ok(queries.some(q=>q.attribute==='country'&&q.values[0]==='Germany'));assert.deepEqual((await crm.leadsFor(counselor,'ref:own','New',1,'High','','Education','Germany')).documents.map(row=>row.$id),['own']);const scoped={...manager,managerScope:'team',teamId:'alpha'};await crm.leadsFor(scoped,'','New',2,'High','','Education','Germany');assert.ok(queries.some(q=>q.attribute==='teamId'&&q.values[0]==='alpha'));assert.ok(queries.some(q=>q.method==='offset'&&q.values[0]===25));await assert.rejects(()=>crm.leadsFor(counselor,'','',1,'','','x'.repeat(101),''),errorStatus(400));}finally{delete process.env.CRM_LEAD_SERVICE_DESTINATION_FILTERS_ENABLED;}
});


test('source and UTC received dates compose with scope and use an exclusive next-day bound',async()=>{
 const base={priority:'High',stage:'New',owner:counselor.$id,teamId:'alpha',name:'Synthetic',service:'Education',country:'Germany',source:'Manual entry'};for(const [id,at,owner] of [['in','2026-12-05T23:59:59.999Z',counselor.$id],['early','2026-12-04T23:59:59.999Z',counselor.$id],['late','2026-12-06T00:00:00.000Z',counselor.$id],['foreign','2026-12-05T10:00:00.000Z','other']])leads.set(id,{$id:id,...base,$createdAt:at,owner});
 await assert.rejects(()=>crm.leadsFor(counselor,'','New',1,'High','','','','Manual entry','2026-12-05','2026-12-05'),errorStatus(400));process.env.CRM_LEAD_SOURCE_DATE_FILTERS_ENABLED='true';process.env.CRM_LEAD_SERVICE_DESTINATION_FILTERS_ENABLED='true';try{const found=await crm.leadsFor(counselor,'ref:in','New',1,'High','','Education','Germany','Manual entry','2026-12-05','2026-12-05');assert.deepEqual(found.documents.map(row=>row.$id),['in']);assert.ok(queries.some(q=>q.method==='lessThan'&&q.attribute==='$createdAt'&&q.values[0]==='2026-12-06T00:00:00.000Z'));assert.ok(queries.some(q=>q.attribute==='owner'&&q.values[0]===counselor.$id));for(const [from,through] of [['2026-02-30',''],['2026-12-06','2026-12-05'],['2026-1-1',''],['9999-12-31','']])await assert.rejects(()=>crm.leadsFor(counselor,'','',1,'','','','','',from,through),errorStatus(400));}finally{delete process.env.CRM_LEAD_SOURCE_DATE_FILTERS_ENABLED;delete process.env.CRM_LEAD_SERVICE_DESTINATION_FILTERS_ENABLED;}
});


test('bulk follow-ups are scoped, versioned and retry-safe with per-item results',async()=>{process.env.CRM_BULK_FOLLOW_UPS_ENABLED='true';try{leads.set('one',{$id:'one',owner:counselor.$id,stage:'New',version:1});leads.set('two',{$id:'two',owner:counselor.$id,stage:'New',version:2});leads.set('closed',{$id:'closed',owner:counselor.$id,stage:'Lost',version:1});const input={batchId:token,entries:[{id:'one',leadVersion:1},{id:'two',leadVersion:1},{id:'closed',leadVersion:1}],title:'Synthetic follow-up',dueAt:'2030-01-01T10:00:00Z'};await assert.rejects(()=>bulkFollowUps.bulkCreateFollowUps(counselor,input),errorStatus(403));const first=await bulkFollowUps.bulkCreateFollowUps(manager,input);assert.deepEqual(first.results.map(x=>x.status),['saved','conflict','conflict']);assert.equal(dependencies.tasks.size,1);const retry=await bulkFollowUps.bulkCreateFollowUps(manager,input);assert.deepEqual(retry.results.map(x=>x.status),['saved','conflict','conflict']);assert.equal(dependencies.tasks.size,1);const changed=await bulkFollowUps.bulkCreateFollowUps(manager,{...input,title:'Changed'});assert.equal(changed.results[0].status,'conflict');assert.equal(dependencies.tasks.size,1);}finally{delete process.env.CRM_BULK_FOLLOW_UPS_ENABLED;}});
test('bulk follow-ups stop after revocation or an unconfirmed write',async()=>{process.env.CRM_BULK_FOLLOW_UPS_ENABLED='true';try{leads.set('one',{$id:'one',owner:counselor.$id,stage:'New',version:1});leads.set('two',{$id:'two',owner:counselor.$id,stage:'New',version:1});const input={batchId:token,entries:[{id:'one',leadVersion:1},{id:'two',leadVersion:1}],title:'Synthetic follow-up',dueAt:'2030-01-01T10:00:00Z'};let calls=0;const revoked=await bulkFollowUps.bulkCreateFollowUps(manager,input,async()=>{if(++calls===2)throw new Response('Revoked',{status:401});return manager;});assert.deepEqual(revoked.results.map(x=>x.status),['saved','denied']);assert.equal(dependencies.tasks.size,1);options.failAudit=true;const uncertain=await bulkFollowUps.bulkCreateFollowUps(manager,{...input,batchId:'87654321-1234-4234-8234-123456789abc'});assert.deepEqual(uncertain.results.map(x=>x.status),['unconfirmed','not-attempted']);assert.equal(dependencies.tasks.size,1);}finally{delete process.env.CRM_BULK_FOLLOW_UPS_ENABLED;}});

test('bulk task checks current manager and assignee and reconciles lost task acknowledgement',async()=>{process.env.CRM_BULK_FOLLOW_UPS_ENABLED='true';try{leads.set('one',{$id:'one',owner:counselor.$id,stage:'New',version:1});leads.set('unassigned',{$id:'unassigned',owner:'',stage:'New',version:1});const input={batchId:token,entries:[{id:'one',leadVersion:1},{id:'unassigned',leadVersion:1}],title:'Synthetic follow-up',dueAt:'2030-01-01T10:00:00Z'};options.loseTaskCreateAck=true;const result=await bulkFollowUps.bulkCreateFollowUps(manager,input);assert.deepEqual(result.results.map(x=>x.status),['saved','rejected']);assert.equal(dependencies.tasks.size,1);delete options.loseTaskCreateAck;profiles.set(manager.$id,{...manager,role:'counselor'});const revoked=await bulkFollowUps.bulkCreateFollowUps(manager,{...input,batchId:'87654321-1234-4234-8234-123456789abc'},async()=>manager);assert.deepEqual(revoked.results.map(x=>x.status),['denied','not-attempted']);assert.equal(dependencies.tasks.size,1);}finally{delete process.env.CRM_BULK_FOLLOW_UPS_ENABLED;}});


test('bulk follow-up retains locks if a created task cannot finish its audit',async()=>{process.env.CRM_BULK_FOLLOW_UPS_ENABLED='true';process.env.NODE_ENV='production';dependencies.locks=new Map();try{leads.set('one',{$id:'one',owner:counselor.$id,stage:'New',version:1});leads.set('two',{$id:'two',owner:counselor.$id,stage:'New',version:1});options.failPatch='activities';const result=await bulkFollowUps.bulkCreateFollowUps(manager,{batchId:token,entries:[{id:'one',leadVersion:1},{id:'two',leadVersion:1}],title:'Synthetic follow-up',dueAt:'2030-01-01T10:00:00Z'});assert.deepEqual(result.results.map(x=>x.status),['unconfirmed','not-attempted']);assert.equal(dependencies.tasks.size,1);assert.equal(dependencies.locks.size,2);}finally{delete process.env.CRM_BULK_FOLLOW_UPS_ENABLED;process.env.NODE_ENV='test';}});

test('team filter composes with manager search and never widens restricted scope',async()=>{const base={name:'Synthetic',owner:counselor.$id,stage:'New',priority:'High',service:'Education',country:'Germany'};leads.set('alpha',{$id:'alpha',...base,teamId:'alpha'});leads.set('beta',{$id:'beta',...base,teamId:'beta'});const query=()=>crm.leadsFor(manager,'ref:alpha','New',1,'High','','','','','','','alpha');await assert.rejects(query,errorStatus(400));process.env.CRM_LEAD_TEAM_FILTER_ENABLED='true';process.env.CRM_LEAD_SERVICE_DESTINATION_FILTERS_ENABLED='true';try{assert.deepEqual((await crm.leadsFor(manager,'ref:alpha','New',1,'High',counselor.$id,'Education','Germany','','','','alpha')).documents.map(row=>row.$id),['alpha']);assert.deepEqual((await query()).documents.map(row=>row.$id),['alpha']);assert.ok(queries.some(q=>q.attribute==='teamId'&&q.values[0]==='alpha'));const restricted={...manager,managerScope:'team',teamId:'alpha'};await assert.rejects(()=>crm.leadsFor(restricted,'','',1,'','','','','','','','beta'),errorStatus(403));await assert.rejects(()=>crm.leadsFor(counselor,'','',1,'','','','','','','','alpha'),errorStatus(403));await assert.rejects(()=>crm.leadsFor(manager,'','',1,'','','','','','','','../bad'),errorStatus(400));await crm.leadsFor(manager,'','',2,'','','','','','','','alpha');assert.ok(queries.some(q=>q.method==='offset'&&q.values[0]===25));}finally{delete process.env.CRM_LEAD_TEAM_FILTER_ENABLED;delete process.env.CRM_LEAD_SERVICE_DESTINATION_FILTERS_ENABLED;}});


test('offline follow-up updates are idempotent and preserve current ownership',async()=>{process.env.CRM_OFFLINE_FOLLOW_UP_ENABLED='true';try{leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',version:1});dependencies.tasks.set('task',{$id:'task',leadId:'lead',owner:counselor.$id,status:'Open',dueAt:'2030-01-01T10:00:00Z',version:1});const input={submissionId:token,version:1,intent:'complete',outcome:'Synthetic outcome'};options.loseOfflineAck=true;assert.deepEqual(await offlineFollowUp.applyOfflineFollowUp(counselor,'task',input),{confirmed:true,version:2});delete options.loseOfflineAck;assert.deepEqual(await offlineFollowUp.applyOfflineFollowUp(counselor,'task',input),{confirmed:true,version:2});assert.equal(dependencies.tasks.get('task').status,'Completed');assert.equal(activities.size,1);await assert.rejects(()=>offlineFollowUp.applyOfflineFollowUp(counselor,'task',{...input,outcome:'Changed'}),errorStatus(409));leads.get('lead').owner='other';await assert.rejects(()=>offlineFollowUp.applyOfflineFollowUp(counselor,'task',input),errorStatus(403));}finally{delete process.env.CRM_OFFLINE_FOLLOW_UP_ENABLED;}});
test('offline follow-up refuses stale, recurring, delegated and closed work',async()=>{process.env.CRM_OFFLINE_FOLLOW_UP_ENABLED='true';try{leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',version:1});const task={$id:'task',leadId:'lead',owner:counselor.$id,status:'Open',dueAt:'2030-01-01T10:00:00Z',version:2};dependencies.tasks.set('task',task);const input={submissionId:token,version:1,intent:'cancel',outcome:'Synthetic reason'};await assert.rejects(()=>offlineFollowUp.applyOfflineFollowUp(counselor,'task',input),errorStatus(409));task.version=1;task.recurrence='daily';await assert.rejects(()=>offlineFollowUp.applyOfflineFollowUp(counselor,'task',input),errorStatus(409));task.recurrence='';task.delegatedFrom='other';await assert.rejects(()=>offlineFollowUp.applyOfflineFollowUp(counselor,'task',input),errorStatus(403));task.delegatedFrom='';leads.get('lead').stage='Lost';await assert.rejects(()=>offlineFollowUp.applyOfflineFollowUp(counselor,'task',input),errorStatus(409));assert.equal(activities.size,0);}finally{delete process.env.CRM_OFFLINE_FOLLOW_UP_ENABLED;}});


test('concurrent offline updates cannot both modify the same version',async()=>{process.env.CRM_OFFLINE_FOLLOW_UP_ENABLED='true';try{leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',version:1});dependencies.tasks.set('task',{$id:'task',leadId:'lead',owner:counselor.$id,status:'Open',dueAt:'2030-01-01T10:00:00Z',version:1});const input={submissionId:token,version:1,intent:'complete',outcome:'Synthetic outcome'};const results=await Promise.allSettled([offlineFollowUp.applyOfflineFollowUp(counselor,'task',input),offlineFollowUp.applyOfflineFollowUp(counselor,'task',{...input,submissionId:'87654321-1234-4234-8234-123456789abc',intent:'cancel'})]);assert.equal(results.filter(x=>x.status==='fulfilled').length,1);assert.equal(results.filter(x=>x.status==='rejected'&&x.reason.status===409).length,1);assert.equal(activities.size,1);const activity=await crm.activityFor(counselor,leads.get('lead'));assert.equal(activity[0].note,'Synthetic outcome');}finally{delete process.env.CRM_OFFLINE_FOLLOW_UP_ENABLED;}});
test('offline follow-up retains locks after a task write with unresolved audit',async()=>{process.env.CRM_OFFLINE_FOLLOW_UP_ENABLED='true';process.env.NODE_ENV='production';dependencies.locks=new Map();try{leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',version:1});dependencies.tasks.set('task',{$id:'task',leadId:'lead',owner:counselor.$id,status:'Open',dueAt:'2030-01-01T10:00:00Z',version:1});options.failPatch='activities';await assert.rejects(()=>offlineFollowUp.applyOfflineFollowUp(counselor,'task',{submissionId:token,version:1,intent:'complete',outcome:'Synthetic outcome'}),e=>e instanceof crm.UnconfirmedMutation);assert.equal(dependencies.tasks.get('task').status,'Completed');assert.equal(dependencies.locks.size,2);}finally{delete process.env.CRM_OFFLINE_FOLLOW_UP_ENABLED;process.env.NODE_ENV='test';}});

test('offline updates require the current personal owner even for global managers',async()=>{process.env.CRM_OFFLINE_FOLLOW_UP_ENABLED='true';try{leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',version:1});dependencies.tasks.set('task',{$id:'task',leadId:'lead',owner:counselor.$id,status:'Open',dueAt:'2030-01-01T10:00:00Z',version:1});await assert.rejects(()=>offlineFollowUp.applyOfflineFollowUp(manager,'task',{submissionId:token,version:1,intent:'complete',outcome:'Synthetic'}),errorStatus(403));assert.equal(activities.size,0);assert.equal(dependencies.tasks.get('task').status,'Open');}finally{delete process.env.CRM_OFFLINE_FOLLOW_UP_ENABLED;}});


test('message templates enforce management, versions, revocation and private active discovery',async()=>{
 const service=await vite.ssrLoadModule('/app/admin/message-templates.server.ts');const input={title:'Synthetic template',channel:'email',body:'Hello there',active:true,version:0,reason:'Synthetic'};process.env.CRM_MESSAGE_TEMPLATES_ENABLED='true';
 try{await assert.rejects(()=>service.saveMessageTemplate(counselor,'template-one',input),errorStatus(403));const created=await service.saveMessageTemplate(manager,'template-one',input);assert.equal(created.version,1);assert.equal((await service.messageTemplates(counselor))[0].title,'Synthetic template');await assert.rejects(()=>service.saveMessageTemplate(manager,'template-one',input),errorStatus(409));await service.saveMessageTemplate(manager,'template-one',{...input,active:false,version:1});assert.equal((await service.messageTemplates(counselor)).length,0);await assert.rejects(()=>service.messageTemplates(counselor,true),errorStatus(403));assert.equal((await service.messageTemplates(manager,true)).length,1);profiles.set(manager.$id,{...manager,revocationPending:'pending'});await assert.rejects(()=>service.saveMessageTemplate(manager,'template-one',{...input,version:2}),errorStatus(403));}finally{delete process.env.CRM_MESSAGE_TEMPLATES_ENABLED;}
});


test('lead templates require current enquiry scope and unrestricted communication preferences',async()=>{
 const service=await vite.ssrLoadModule('/app/admin/message-templates.server.ts');process.env.CRM_MESSAGE_TEMPLATES_ENABLED='true';process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED='true';leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',version:1});dependencies.message_templates.set('template',{$id:'template',title:'Synthetic',channel:'email',body:'Hello',active:true,version:1});
 try{assert.equal((await service.messageTemplatesForLead(counselor,'lead')).templates.length,1);await assert.rejects(()=>service.messageTemplatesForLead({...counselor,$id:'other'},'lead'));const base={leadId:'lead',version:1,preferredName:'',whatsapp:'',channel:'',language:'',timezone:'',permission:'withdrawn',doNotContact:false,restrictionNote:''};dependencies.lead_communication.set('lead',base);await assert.rejects(()=>service.messageTemplatesForLead(counselor,'lead'),errorStatus(403));dependencies.lead_communication.set('lead',{...base,permission:'unknown',doNotContact:true,restrictionNote:'Synthetic'});await assert.rejects(()=>service.messageTemplatesForLead(counselor,'lead'),errorStatus(403));leads.get('lead').duplicateOf='other';await assert.rejects(()=>service.messageTemplatesForLead(counselor,'lead'),errorStatus(409));}finally{delete process.env.CRM_MESSAGE_TEMPLATES_ENABLED;delete process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED;}
});

test('message handoff validates current versions, restrictions and international destinations',async()=>{
 const service=await vite.ssrLoadModule('/app/admin/message-templates.server.ts');process.env.CRM_MESSAGE_TEMPLATES_ENABLED='true';process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED='true';leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',version:1,email:'client@example.invalid',phone:'+44 20 1234 5678'});dependencies.message_templates.set('template',{$id:'template',title:'Synthetic',channel:'email',body:'Hello & welcome',active:true,version:1});const selection={templateId:'template',templateVersion:1,leadVersion:1,preferencesVersion:0};
 try{const email=await service.prepareMessageHandoff(counselor,'lead',selection);assert.equal(email.url,'mailto:client%40example.invalid?body=Hello%20%26%20welcome');dependencies.message_templates.get('template').channel='whatsapp';assert.equal((await service.prepareMessageHandoff(counselor,'lead',selection)).url,'https://wa.me/442012345678?text=Hello%20%26%20welcome');dependencies.message_templates.get('template').channel='sms';assert.equal((await service.prepareMessageHandoff(counselor,'lead',selection)).url,'sms:+442012345678?body=Hello%20%26%20welcome');leads.get('lead').phone='02012345678';await assert.rejects(()=>service.prepareMessageHandoff(counselor,'lead',selection),errorStatus(400));leads.get('lead').phone='+44 20 1234 5678';dependencies.message_templates.get('template').version=2;await assert.rejects(()=>service.prepareMessageHandoff(counselor,'lead',selection),errorStatus(409));dependencies.message_templates.get('template').version=1;dependencies.lead_communication.set('lead',{leadId:'lead',version:1,preferredName:'',whatsapp:'',channel:'',language:'',timezone:'',permission:'withdrawn',doNotContact:false,restrictionNote:''});await assert.rejects(()=>service.prepareMessageHandoff(counselor,'lead',selection),errorStatus(403));}finally{delete process.env.CRM_MESSAGE_TEMPLATES_ENABLED;delete process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED;}
});

test('unconfirmed template writes retain staff and directory locks',async()=>{
 const service=await vite.ssrLoadModule('/app/admin/message-templates.server.ts');process.env.CRM_MESSAGE_TEMPLATES_ENABLED='true';process.env.NODE_ENV='production';dependencies.locks=new Map();dependencies.message_templates.set('template',{$id:'template',title:'Synthetic',channel:'email',body:'Message',active:true,version:1});options.failPatch='message_templates';
 try{await assert.rejects(()=>service.saveMessageTemplate(manager,'template',{title:'Changed',channel:'email',body:'Message',active:true,version:1,reason:'Synthetic'}),error=>error instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,2);assert.equal(dependencies.message_templates.get('template').version,1);assert.ok([...activities.values()].some(row=>row.event==='Communication template change requested'));}finally{delete process.env.CRM_MESSAGE_TEMPLATES_ENABLED;process.env.NODE_ENV='test';}
});

test('message preparation denies access changed during template lookup',async()=>{
 const service=await vite.ssrLoadModule('/app/admin/message-templates.server.ts');process.env.CRM_MESSAGE_TEMPLATES_ENABLED='true';process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED='true';leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',version:1,email:'fixture@example.invalid',phone:'+441234567890'});dependencies.message_templates.set('template',{$id:'template',title:'Synthetic',channel:'email',body:'Message',active:true,version:1});let resume,entered;const wait=new Promise(resolve=>resume=resolve),atPause=new Promise(resolve=>entered=resolve);options.pause={collection:'message_templates',method:'GET',enter:entered,wait};
 try{const pending=service.prepareMessageHandoff(counselor,'lead',{templateId:'template',templateVersion:1,leadVersion:1,preferencesVersion:0});await atPause;leads.get('lead').owner='other';resume();await assert.rejects(()=>pending,errorStatus(403));}finally{resume();delete process.env.CRM_MESSAGE_TEMPLATES_ENABLED;delete process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED;}
});


test('partner directory maintains private versioned entries and active staff discovery',async()=>{
 const service=await vite.ssrLoadModule('/app/admin/partners.server.ts'),input={name:'Synthetic university',country:'Germany',kind:'university',requirements:'Synthetic requirements',active:true,version:0,reason:'Synthetic'};process.env.CRM_PARTNER_DIRECTORY_ENABLED='true';
 try{await assert.rejects(()=>service.savePartner(counselor,'partner-one',input),errorStatus(403));const saved=await service.savePartner(manager,'partner-one',input);assert.equal(saved.version,1);assert.equal(saved.requirements,'Synthetic requirements');assert.equal((await service.partners(counselor)).items[0].name,'Synthetic university');await assert.rejects(()=>service.savePartner(manager,'partner-one',input),errorStatus(409));await service.savePartner(manager,'partner-one',{...input,version:1,active:false});assert.equal((await service.partners(counselor)).items.length,0);await assert.rejects(()=>service.partnerFor(counselor,'partner-one'),errorStatus(409));await assert.rejects(()=>service.partners(counselor,'',true),errorStatus(403));assert.equal((await service.partners(manager,'',true)).items.length,1);profiles.set(manager.$id,{...manager,revocationPending:'pending'});await assert.rejects(()=>service.savePartner(manager,'partner-one',{...input,version:2}),errorStatus(403));}finally{delete process.env.CRM_PARTNER_DIRECTORY_ENABLED;}
});

test('unknown partner write retains directory and staff locks',async()=>{
 const service=await vite.ssrLoadModule('/app/admin/partners.server.ts');process.env.CRM_PARTNER_DIRECTORY_ENABLED='true';process.env.NODE_ENV='production';dependencies.locks=new Map();dependencies.partner_directory.set('partner',{$id:'partner',name:'Synthetic',country:'Italy',kind:'partner',requirements:'',active:true,version:1});options.failPatch='partner_directory';
 try{await assert.rejects(()=>service.savePartner(manager,'partner',{name:'Changed',country:'Italy',kind:'partner',requirements:'',active:true,version:1,reason:'Synthetic'}),error=>error instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,2);assert.equal(dependencies.partner_directory.get('partner').version,1);}finally{delete process.env.CRM_PARTNER_DIRECTORY_ENABLED;process.env.NODE_ENV='test';}
});

test('partner directory pages active entries and rejects revocation during lookup',async()=>{
 const service=await vite.ssrLoadModule('/app/admin/partners.server.ts');process.env.CRM_PARTNER_DIRECTORY_ENABLED='true';options.strictQueue=true;for(let i=0;i<27;i++){const id=`partner-${String(i).padStart(2,'0')}`;dependencies.partner_directory.set(id,{$id:id,name:`Synthetic ${i}`,country:'Italy',kind:'university',requirements:'',active:true,version:1});}dependencies.partner_directory.get('partner-26').active=false;
 try{const first=await service.partners(counselor),second=await service.partners(counselor,first.next);assert.equal(first.items.length,25);assert.equal(second.items.length,1);assert.equal(second.next,'');assert.equal(new Set([...first.items,...second.items].map(item=>item.id)).size,26);let enter,resume;const entered=new Promise(resolve=>enter=resolve),wait=new Promise(resolve=>resume=resolve);options.pause={collection:'partner_directory',method:'GET',enter,wait};const pending=service.partners(counselor);await entered;profiles.set(counselor.$id,{...counselor,active:false});resume();await assert.rejects(()=>pending,errorStatus(403));}finally{delete process.env.CRM_PARTNER_DIRECTORY_ENABLED;}
});

test('application keeps a selected partner snapshot after directory changes',async()=>{
 const service=await vite.ssrLoadModule('/app/admin/partners.server.ts');process.env.CRM_PARTNER_DIRECTORY_ENABLED='true';leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',version:1});dependencies.partner_directory.set('partner',{$id:'partner',name:'Synthetic University',country:'Germany',kind:'university',requirements:'Synthetic',active:true,version:1});
 try{const selected=await service.partnerFor(counselor,'partner');const application=await operations.saveCase(counselor,form({leadId:'lead',kind:'Education',stage:'Shortlisted',institution:selected.name,country:selected.country,course:'Synthetic course',deadline:'',notes:''}));await service.savePartner(manager,'partner',{name:'Updated name',country:'Italy',kind:'university',requirements:'',active:true,version:1,reason:'Synthetic'});const saved=dependencies.cases.get(application.$id);assert.equal(saved.institution,'Synthetic University');assert.equal(saved.country,'Germany');assert.equal(saved.partnerId,undefined);}finally{delete process.env.CRM_PARTNER_DIRECTORY_ENABLED;}
});


test('partner directory search uses the name index and retains active filtering',async()=>{
 const service=await vite.ssrLoadModule('/app/admin/partners.server.ts');process.env.CRM_PARTNER_DIRECTORY_ENABLED='true';dependencies.partner_directory.set('one',{$id:'one',name:'Synthetic University',country:'Italy',kind:'university',requirements:'',active:true,version:1});dependencies.partner_directory.set('two',{$id:'two',name:'Different College',country:'Germany',kind:'university',requirements:'',active:true,version:1});dependencies.partner_directory.set('three',{$id:'three',name:'Synthetic Archived',country:'Italy',kind:'partner',requirements:'',active:false,version:1});
 try{const result=await service.partners(counselor,'',false,'Synthetic');assert.deepEqual(result.items.map(item=>item.id),['one']);assert.ok(queries.some(q=>q.method==='search'&&q.attribute==='name'));await assert.rejects(()=>service.partners(counselor,'',false,'ab'),errorStatus(400));}finally{delete process.env.CRM_PARTNER_DIRECTORY_ENABLED;}
});


test('application checklist snapshots scoped templates and respects scan status',async()=>{
 const service=await vite.ssrLoadModule('/app/admin/case-checklists.server.ts');process.env.CRM_CASE_CHECKLISTS_ENABLED='true';leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',version:1});dependencies.cases.set('case',{$id:'case',leadId:'lead',owner:counselor.$id,kind:'Education',country:'Germany',version:1});dependencies.documents.set('passport',{$id:'passport',leadId:'lead',category:'Passport',status:'Accepted',expiresAt:'',scannedAt:''});dependencies.documents.set('transcript',{$id:'transcript',leadId:'lead',category:'Transcript',status:'Accepted',expiresAt:'',scannedAt:'2030-01-01T00:00:00Z'});const template={name:'Synthetic Germany',kind:'Education',country:'Germany',categories:['Passport','Transcript'],active:true,version:0,reason:'Synthetic'};
 try{await assert.rejects(()=>service.saveChecklistTemplate(counselor,'template',template),errorStatus(403));await service.saveChecklistTemplate(manager,'template',template);await assert.rejects(()=>service.applyApplicationChecklist(counselor,'case',{caseVersion:1,version:0,templateId:'template',templateVersion:2,reason:'Synthetic'}),errorStatus(409));await service.applyApplicationChecklist(counselor,'case',{caseVersion:1,version:0,templateId:'template',templateVersion:1,reason:'Synthetic'});const result=await service.applicationChecklist(counselor,'case');assert.deepEqual(result.checklist,[{category:'Passport',status:'Needs attention'},{category:'Transcript',status:'Ready'}]);assert.equal(result.applied.name,'Synthetic Germany');dependencies.documents.get('transcript').scannedAt='invalid';await assert.rejects(()=>documentWorkflow.reviewClientDocument(counselor,'lead','transcript','Accepted','','','0'),errorStatus(409));assert.equal((await service.applicationChecklist(counselor,'case')).checklist[1].status,'Needs attention');dependencies.documents.get('transcript').scannedAt='2030-01-01T00:00:00Z';dependencies.documents.get('transcript').expiresAt='invalid';assert.equal((await service.applicationChecklist(counselor,'case')).checklist[1].status,'Needs attention');await service.saveChecklistTemplate(manager,'template',{...template,name:'Updated',categories:['Passport'],version:1});assert.deepEqual((await service.applicationChecklist(counselor,'case')).applied.categories,['Passport','Transcript']);await assert.rejects(()=>service.applyApplicationChecklist(counselor,'case',{caseVersion:1,version:0,templateId:'template',templateVersion:2,reason:'Synthetic'}),errorStatus(409));assert.equal(dependencies.documents.size,2);assert.ok([...activities.values()].some(event=>event.event==='Application checklist changed'));}finally{delete process.env.CRM_CASE_CHECKLISTS_ENABLED;}
});

test('application checklist rejects mismatched destination and retains locks on uncertain write',async()=>{
 const service=await vite.ssrLoadModule('/app/admin/case-checklists.server.ts');process.env.CRM_CASE_CHECKLISTS_ENABLED='true';process.env.NODE_ENV='production';dependencies.locks=new Map();leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',version:1});dependencies.cases.set('case',{$id:'case',leadId:'lead',owner:counselor.$id,kind:'Education',country:'Germany',version:1});dependencies.document_checklist_templates.set('template',{$id:'template',name:'Synthetic',kind:'Education',country:'Italy',categories:JSON.stringify(['Passport']),active:true,version:1});const input={caseVersion:1,version:0,templateId:'template',templateVersion:1,reason:'Synthetic'};
 try{await assert.rejects(()=>service.applyApplicationChecklist(counselor,'case',input),errorStatus(409));assert.equal(dependencies.locks.size,0);dependencies.document_checklist_templates.get('template').country='Germany';options.failPatch='activities';await assert.rejects(()=>service.applyApplicationChecklist(counselor,'case',input),error=>error instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,3);assert.equal(dependencies.case_document_checklists.get('case').version,1);}finally{delete process.env.CRM_CASE_CHECKLISTS_ENABLED;process.env.NODE_ENV='test';}
});

test('application checklist rejects foreign, revoked and reassigned access',async()=>{
 const service=await vite.ssrLoadModule('/app/admin/case-checklists.server.ts');process.env.CRM_CASE_CHECKLISTS_ENABLED='true';leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',version:1});dependencies.cases.set('case',{$id:'case',leadId:'lead',owner:counselor.$id,kind:'Education',country:'Germany',version:1});dependencies.document_checklist_templates.set('template',{$id:'template',name:'Synthetic',kind:'Education',country:'Germany',categories:'["Passport"]',active:true,version:1});
 try{leads.get('lead').owner='other';await assert.rejects(()=>service.applicationChecklist(counselor,'case'),errorStatus(403));leads.get('lead').owner=counselor.$id;profiles.set(counselor.$id,{...counselor,revocationPending:'pending'});await assert.rejects(()=>service.applicationChecklist(counselor,'case'),errorStatus(403));profiles.set(counselor.$id,counselor);let enter,resume;const entered=new Promise(resolve=>enter=resolve),wait=new Promise(resolve=>resume=resolve);options.pause={collection:'documents',method:'GET',enter,wait};const pending=service.applicationChecklist(counselor,'case');await entered;leads.get('lead').owner='other';resume();await assert.rejects(()=>pending,errorStatus(403));}finally{delete process.env.CRM_CASE_CHECKLISTS_ENABLED;}
});

test('application checklist detects a snapshot change during document lookup',async()=>{
 const service=await vite.ssrLoadModule('/app/admin/case-checklists.server.ts');process.env.CRM_CASE_CHECKLISTS_ENABLED='true';leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',version:1});dependencies.cases.set('case',{$id:'case',leadId:'lead',owner:counselor.$id,kind:'Education',country:'Germany',version:1});dependencies.case_document_checklists.set('case',{$id:'case',caseId:'case',templateId:'template',templateVersion:1,name:'Synthetic',categories:'["Passport"]',version:1});let enter,resume;const entered=new Promise(resolve=>enter=resolve),wait=new Promise(resolve=>resume=resolve);options.pause={collection:'documents',method:'GET',enter,wait};
 try{const pending=service.applicationChecklist(counselor,'case');await entered;dependencies.case_document_checklists.set('case',{...dependencies.case_document_checklists.get('case'),version:2,categories:'["Transcript"]'});resume();await assert.rejects(()=>pending,errorStatus(409));}finally{delete process.env.CRM_CASE_CHECKLISTS_ENABLED;}
});

test('unconfirmed checklist template audit keeps directory and staff locks',async()=>{
 const service=await vite.ssrLoadModule('/app/admin/case-checklists.server.ts');process.env.CRM_CASE_CHECKLISTS_ENABLED='true';process.env.NODE_ENV='production';dependencies.locks=new Map();dependencies.document_checklist_templates.set('template',{$id:'template',name:'Synthetic',kind:'Education',country:'Germany',categories:'["Passport"]',active:true,version:1});options.failPatch='activities';
 try{await assert.rejects(()=>service.saveChecklistTemplate(manager,'template',{name:'Updated',kind:'Education',country:'Germany',categories:['Transcript'],active:true,version:1,reason:'Synthetic'}),error=>error instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,2);assert.equal(dependencies.document_checklist_templates.get('template').version,2);const pending=[...activities.values()].find(event=>event.event==='Checklist template change requested');assert.ok(pending);const audit=JSON.parse(pending.details);assert.deepEqual(audit.before.categories,['Passport']);assert.deepEqual(audit.after.categories,['Transcript']);}finally{delete process.env.CRM_CASE_CHECKLISTS_ENABLED;process.env.NODE_ENV='test';}
});

test('document follow-up creates one scoped internal task and safely retries after documents change',async()=>{
 const service=await vite.ssrLoadModule('/app/admin/case-checklists.server.ts');Object.assign(process.env,{CRM_CASE_CHECKLISTS_ENABLED:'true',CRM_CASE_FOLLOWUPS_ENABLED:'true',CRM_DOCUMENT_FOLLOWUPS_ENABLED:'true'});leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',version:1});dependencies.cases.set('case',{$id:'case',leadId:'lead',owner:counselor.$id,kind:'Education',country:'Germany',version:1});const input={caseVersion:1,version:0,category:'Passport',dueAt:'2030-01-01T10:00:00Z',submissionId:'d21265d0-363f-4a4c-b777-0e67b36930da'};
 try{const first=await service.createDocumentFollowUp(counselor,'case',input);assert.equal(dependencies.tasks.size,1);assert.equal(dependencies.tasks.get(first.id).caseId,'case');assert.equal(dependencies.tasks.get(first.id).title,'Document follow-up: Passport');dependencies.documents.set('passport',{$id:'passport',leadId:'lead',category:'Passport',status:'Accepted',expiresAt:'',scannedAt:'2030-01-01T00:00:00Z'});assert.equal((await service.createDocumentFollowUp(counselor,'case',input)).id,first.id);assert.equal(dependencies.tasks.size,1);await assert.rejects(()=>service.createDocumentFollowUp(counselor,'case',{...input,submissionId:'d21265d0-363f-4a4c-b777-0e67b36930db'}),errorStatus(409));await assert.rejects(()=>service.createDocumentFollowUp(counselor,'case',{...input,category:'Transcript'}),errorStatus(409));leads.get('lead').owner='other';await assert.rejects(()=>service.createDocumentFollowUp(counselor,'case',input),errorStatus(403));}finally{delete process.env.CRM_CASE_CHECKLISTS_ENABLED;delete process.env.CRM_CASE_FOLLOWUPS_ENABLED;delete process.env.CRM_DOCUMENT_FOLLOWUPS_ENABLED;}
});

test('document follow-up checks checklist snapshot and retains locks after uncertain creation',async()=>{
 const service=await vite.ssrLoadModule('/app/admin/case-checklists.server.ts');Object.assign(process.env,{CRM_CASE_CHECKLISTS_ENABLED:'true',CRM_CASE_FOLLOWUPS_ENABLED:'true',CRM_DOCUMENT_FOLLOWUPS_ENABLED:'true',NODE_ENV:'production'});dependencies.locks=new Map();leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',version:1});dependencies.cases.set('case',{$id:'case',leadId:'lead',owner:counselor.$id,kind:'Education',country:'Germany',version:1});dependencies.case_document_checklists.set('case',{$id:'case',caseId:'case',templateId:'template',templateVersion:1,name:'Synthetic',categories:'["Passport"]',version:1});const input={caseVersion:1,version:0,category:'Passport',dueAt:'2030-01-01T10:00:00Z',submissionId:'d21265d0-363f-4a4c-b777-0e67b36930da'};
 try{await assert.rejects(()=>service.createDocumentFollowUp(counselor,'case',input),errorStatus(409));options.failTaskCreate=503;await assert.rejects(()=>service.createDocumentFollowUp(counselor,'case',{...input,version:1}),error=>error instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,2);assert.equal(dependencies.tasks.size,0);assert.equal(activities.size,1);}finally{delete process.env.CRM_CASE_CHECKLISTS_ENABLED;delete process.env.CRM_CASE_FOLLOWUPS_ENABLED;delete process.env.CRM_DOCUMENT_FOLLOWUPS_ENABLED;process.env.NODE_ENV='test';}
});

test('uncertain document follow-up intent retains its locks before task creation',async()=>{
 const service=await vite.ssrLoadModule('/app/admin/case-checklists.server.ts');Object.assign(process.env,{CRM_CASE_CHECKLISTS_ENABLED:'true',CRM_CASE_FOLLOWUPS_ENABLED:'true',CRM_DOCUMENT_FOLLOWUPS_ENABLED:'true',NODE_ENV:'production'});dependencies.locks=new Map();leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',version:1});dependencies.cases.set('case',{$id:'case',leadId:'lead',owner:counselor.$id,kind:'Education',country:'Germany',version:1});options.failAudit=true;
 try{await assert.rejects(()=>service.createDocumentFollowUp(counselor,'case',{caseVersion:1,version:0,category:'Passport',dueAt:'2030-01-01T10:00:00Z',submissionId:'d21265d0-363f-4a4c-b777-0e67b36930da'}),error=>error instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,2);assert.equal(dependencies.tasks.size,0);}finally{delete process.env.CRM_CASE_CHECKLISTS_ENABLED;delete process.env.CRM_CASE_FOLLOWUPS_ENABLED;delete process.env.CRM_DOCUMENT_FOLLOWUPS_ENABLED;process.env.NODE_ENV='test';}
});

test('document follow-up rejects document readiness or reassignment during lookup',async()=>{
 const service=await vite.ssrLoadModule('/app/admin/case-checklists.server.ts');Object.assign(process.env,{CRM_CASE_CHECKLISTS_ENABLED:'true',CRM_CASE_FOLLOWUPS_ENABLED:'true',CRM_DOCUMENT_FOLLOWUPS_ENABLED:'true'});leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',version:1});dependencies.cases.set('case',{$id:'case',leadId:'lead',owner:counselor.$id,kind:'Education',country:'Germany',version:1});dependencies.documents.set('passport',{$id:'passport',leadId:'lead',category:'Passport',status:'Pending review',expiresAt:'',scannedAt:'2030-01-01T00:00:00Z'});const input={caseVersion:1,version:0,category:'Passport',dueAt:'2030-01-01T10:00:00Z',submissionId:'d21265d0-363f-4a4c-b777-0e67b36930da'};
 try{let enter,resume;let entered=new Promise(resolve=>enter=resolve),wait=new Promise(resolve=>resume=resolve);options.pause={collection:'documents',method:'GET',enter,wait};let pending=service.createDocumentFollowUp(counselor,'case',input);await entered;dependencies.documents.get('passport').status='Accepted';resume();await assert.rejects(()=>pending,errorStatus(409));assert.equal(dependencies.tasks.size,0);dependencies.documents.get('passport').status='Pending review';entered=new Promise(resolve=>enter=resolve);wait=new Promise(resolve=>resume=resolve);options.pause={collection:'documents',method:'GET',enter,wait};pending=service.createDocumentFollowUp(counselor,'case',input);await entered;leads.get('lead').owner='other';resume();await assert.rejects(()=>pending,errorStatus(403));assert.equal(dependencies.tasks.size,0);}finally{delete process.env.CRM_CASE_CHECKLISTS_ENABLED;delete process.env.CRM_CASE_FOLLOWUPS_ENABLED;delete process.env.CRM_DOCUMENT_FOLLOWUPS_ENABLED;}
});


test('inactivity policy is management-only, versioned and uses an explicit coverage date',async()=>{
 const service=await vite.ssrLoadModule('/app/admin/inactivity-review.server.ts');process.env.CRM_INACTIVITY_REVIEW_ENABLED='true';
 try{await assert.rejects(()=>service.saveInactivityPolicy(counselor,{enabled:true,days:30,trackingSince:'2020-01-01',version:0,reason:'Synthetic'}),errorStatus(403));const policy=await service.saveInactivityPolicy(manager,{enabled:true,days:30,trackingSince:'2020-01-01',version:0,reason:'Synthetic'});assert.equal(policy.enabled,true);assert.equal(policy.trackingSince,'2020-01-01T00:00:00.000Z');await assert.rejects(()=>service.saveInactivityPolicy(manager,{enabled:true,days:30,trackingSince:'2020-01-01',version:0,reason:'Synthetic'}),errorStatus(409));await assert.rejects(()=>service.saveInactivityPolicy(manager,{enabled:true,days:1,trackingSince:'2020-01-01',version:1,reason:'Synthetic'}),errorStatus(400));await assert.rejects(()=>service.saveInactivityPolicy(manager,{enabled:true,days:30,trackingSince:'',version:1,reason:'Synthetic'}),errorStatus(400));await assert.rejects(()=>service.saveInactivityPolicy(manager,{enabled:true,days:30,trackingSince:'2999-01-01',version:1,reason:'Synthetic'}),errorStatus(400));profiles.set(manager.$id,{...manager,revocationPending:'pending'});await assert.rejects(()=>service.inactivityPolicy(manager),errorStatus(403));}finally{delete process.env.CRM_INACTIVITY_REVIEW_ENABLED;}
});

test('inactivity review uses recorded evidence, avoids open tasks and is retry-safe',async()=>{
 const service=await vite.ssrLoadModule('/app/admin/inactivity-review.server.ts');Object.assign(process.env,{CRM_INACTIVITY_REVIEW_ENABLED:'true',ENABLE_INACTIVITY_REVIEW:'true'});leads.set('lead',{$id:'lead',$createdAt:'2028-01-01T00:00:00.000Z',owner:counselor.$id,stage:'New',version:1});dependencies.inactivity_review_policy.set('settings',{$id:'settings',enabled:true,days:30,trackingSince:'2028-01-01T00:00:00.000Z',version:1});const now='2029-02-01T00:00:00.000Z';
 try{assert.equal(await service.reviewInactiveEnquiry(manager.$id,'lead',now),'skipped');activities.set('evidence',{$id:'evidence',$createdAt:'2029-01-01T00:00:00.000Z',actor:counselor.$id,entityId:'lead',entityType:'lead',event:'Note added',details:'{}'});dependencies.tasks.set('other',{$id:'other',leadId:'lead',owner:counselor.$id,status:'Open',version:1});assert.equal(await service.reviewInactiveEnquiry(manager.$id,'lead',now),'skipped');dependencies.tasks.get('other').status='Pending recurrence';assert.equal(await service.reviewInactiveEnquiry(manager.$id,'lead',now),'skipped');dependencies.tasks.clear();assert.equal(await service.reviewInactiveEnquiry(manager.$id,'lead',now),'created');assert.equal(dependencies.tasks.size,1);const task=[...dependencies.tasks.values()][0];assert.equal(task.title,'Review enquiry: no recent recorded CRM activity');assert.deepEqual(await service.inactivityTaskContext(counselor,task.$id),{sourceAt:'2029-01-01T00:00:00.000Z',days:30});assert.equal(await service.reviewInactiveEnquiry(manager.$id,'lead',now),'skipped');assert.equal(dependencies.tasks.size,1);leads.get('lead').stage='Lost';assert.equal(await service.reviewInactiveEnquiry(manager.$id,'lead',now),'skipped');}finally{delete process.env.CRM_INACTIVITY_REVIEW_ENABLED;delete process.env.ENABLE_INACTIVITY_REVIEW;}
});

test('inactivity review refuses uncertain evidence and retains locks on unknown task write',async()=>{
 const service=await vite.ssrLoadModule('/app/admin/inactivity-review.server.ts');Object.assign(process.env,{CRM_INACTIVITY_REVIEW_ENABLED:'true',ENABLE_INACTIVITY_REVIEW:'true',NODE_ENV:'production'});dependencies.locks=new Map();leads.set('lead',{$id:'lead',$createdAt:'2028-01-01T00:00:00.000Z',owner:counselor.$id,stage:'New',version:1});dependencies.inactivity_review_policy.set('settings',{$id:'settings',enabled:true,days:30,trackingSince:'2028-01-01T00:00:00.000Z',version:1});activities.set('evidence',{$id:'evidence',$createdAt:'invalid',actor:counselor.$id,entityId:'lead',entityType:'lead',event:'Note added',details:'{}'});
 try{assert.equal(await service.reviewInactiveEnquiry(manager.$id,'lead','2029-02-01T00:00:00.000Z'),'skipped');activities.get('evidence').$createdAt='2029-01-01T00:00:00.000Z';options.failTaskCreate=503;await assert.rejects(()=>service.reviewInactiveEnquiry(manager.$id,'lead','2029-02-01T00:00:00.000Z'),error=>error instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,3);assert.equal(dependencies.tasks.size,0);}finally{delete process.env.CRM_INACTIVITY_REVIEW_ENABLED;delete process.env.ENABLE_INACTIVITY_REVIEW;process.env.NODE_ENV='test';}
});

test('inactivity worker pages bounded candidates and records private health',async()=>{
 const service=await vite.ssrLoadModule('/app/admin/inactivity-review.server.ts');Object.assign(process.env,{CRM_INACTIVITY_REVIEW_ENABLED:'true',ENABLE_INACTIVITY_REVIEW:'true'});options.strictQueue=true;dependencies.inactivity_review_policy.set('settings',{$id:'settings',enabled:true,days:30,trackingSince:'2019-01-01T00:00:00.000Z',version:1});for(let i=0;i<6;i++){const id=`lead-${i}`;leads.set(id,{$id:id,$createdAt:'2020-01-01T00:00:00.000Z',owner:counselor.$id,stage:i===1?'Lost':'New',version:1});activities.set(`event-${i}`,{$id:`event-${i}`,$createdAt:'2020-02-01T00:00:00.000Z',actor:counselor.$id,entityId:id,entityType:'lead',event:'Note added',details:'{}'});}
 try{const first=await service.inactivityReviewPage(manager.$id);assert.equal(first.created,4);assert.equal(first.skipped,1);assert.equal(first.cursor,'lead-4');const second=await service.inactivityReviewPage(manager.$id,first.cursor);assert.equal(second.created,1);assert.equal(second.cursor,'');assert.equal(dependencies.tasks.size,5);const health=await service.inactivityHealth(manager);assert.equal(health.status,'healthy');assert.equal(health.errorCount,0);assert.ok(health.lastSuccessAt);}finally{delete process.env.CRM_INACTIVITY_REVIEW_ENABLED;delete process.env.ENABLE_INACTIVITY_REVIEW;}
});


test('inactivity worker rechecks recent activity and current assignment before writing',async()=>{
 const service=await vite.ssrLoadModule('/app/admin/inactivity-review.server.ts');Object.assign(process.env,{CRM_INACTIVITY_REVIEW_ENABLED:'true',ENABLE_INACTIVITY_REVIEW:'true'});options.strictQueue=true;leads.set('lead',{$id:'lead',$createdAt:'2028-01-01T00:00:00.000Z',owner:counselor.$id,stage:'New',version:1});dependencies.inactivity_review_policy.set('settings',{$id:'settings',enabled:true,days:30,trackingSince:'2028-01-01T00:00:00.000Z',version:1});activities.set('old',{$id:'old',$createdAt:'2029-01-01T00:00:00.000Z',actor:counselor.$id,entityId:'lead',entityType:'lead',event:'Note added',details:'{}'});let enter,resume;const entered=new Promise(resolve=>enter=resolve),wait=new Promise(resolve=>resume=resolve);options.pause={collection:'tasks',method:'GET',enter,wait};
 try{const pending=service.reviewInactiveEnquiry(manager.$id,'lead','2029-02-01T00:00:00.000Z');await entered;activities.set('new',{$id:'new',$createdAt:'2029-01-31T00:00:00.000Z',actor:counselor.$id,entityId:'lead',entityType:'lead',event:'Contact attempt logged',details:'{}'});resume();assert.equal(await pending,'skipped');assert.equal(dependencies.tasks.size,0);activities.delete('new');let enterAgain,resumeAgain;const enteredAgain=new Promise(resolve=>enterAgain=resolve),waitAgain=new Promise(resolve=>resumeAgain=resolve);options.pause={collection:'tasks',method:'GET',enter:enterAgain,wait:waitAgain};const policyRace=service.reviewInactiveEnquiry(manager.$id,'lead','2029-02-01T00:00:00.000Z');await enteredAgain;dependencies.inactivity_review_policy.get('settings').version=2;resumeAgain();assert.equal(await policyRace,'skipped');assert.equal(dependencies.tasks.size,0);}finally{resume();delete process.env.CRM_INACTIVITY_REVIEW_ENABLED;delete process.env.ENABLE_INACTIVITY_REVIEW;}
});

test('inactivity review starts a new cycle only after a new recorded activity',async()=>{
 const service=await vite.ssrLoadModule('/app/admin/inactivity-review.server.ts');Object.assign(process.env,{CRM_INACTIVITY_REVIEW_ENABLED:'true',ENABLE_INACTIVITY_REVIEW:'true'});options.strictQueue=true;leads.set('lead',{$id:'lead',$createdAt:'2028-01-01T00:00:00.000Z',owner:counselor.$id,stage:'New',version:1});dependencies.inactivity_review_policy.set('settings',{$id:'settings',enabled:true,days:30,trackingSince:'2028-01-01T00:00:00.000Z',version:1});activities.set('event-one',{$id:'event-one',$createdAt:'2029-01-01T00:00:00.000Z',actor:counselor.$id,entityId:'lead',entityType:'lead',event:'Note added',details:'{}'});
 try{assert.equal(await service.reviewInactiveEnquiry(manager.$id,'lead','2029-02-01T00:00:00.000Z'),'created');const first=[...dependencies.tasks.values()][0];first.status='Completed';activities.set('event-two',{$id:'event-two',$createdAt:'2029-02-01T00:00:00.000Z',actor:counselor.$id,entityId:'lead',entityType:'lead',event:'Follow-up completed',details:'{}'});assert.equal(await service.reviewInactiveEnquiry(manager.$id,'lead','2029-02-15T00:00:00.000Z'),'skipped');assert.equal(await service.reviewInactiveEnquiry(manager.$id,'lead','2029-03-10T00:00:00.000Z'),'created');assert.equal(dependencies.tasks.size,2);assert.equal((await service.inactivityTaskContext(counselor,[...dependencies.tasks.values()][1].$id)).sourceAt,'2029-02-01T00:00:00.000Z');}finally{delete process.env.CRM_INACTIVITY_REVIEW_ENABLED;delete process.env.ENABLE_INACTIVITY_REVIEW;}
});

test('inactivity review reconciles lost task acknowledgement and retains locks after final audit failure',async()=>{
 const service=await vite.ssrLoadModule('/app/admin/inactivity-review.server.ts');Object.assign(process.env,{CRM_INACTIVITY_REVIEW_ENABLED:'true',ENABLE_INACTIVITY_REVIEW:'true',NODE_ENV:'production'});dependencies.locks=new Map();leads.set('lead',{$id:'lead',$createdAt:'2028-01-01T00:00:00.000Z',owner:counselor.$id,stage:'New',version:1});dependencies.inactivity_review_policy.set('settings',{$id:'settings',enabled:true,days:30,trackingSince:'2028-01-01T00:00:00.000Z',version:1});const event={$id:'evidence',$createdAt:'2029-01-01T00:00:00.000Z',actor:counselor.$id,entityId:'lead',entityType:'lead',event:'Note added',details:'{}'};activities.set(event.$id,event);
 try{options.loseTaskCreateAck=true;assert.equal(await service.reviewInactiveEnquiry(manager.$id,'lead','2029-02-01T00:00:00.000Z'),'created');assert.equal(dependencies.tasks.size,1);assert.equal(dependencies.locks.size,0);dependencies.tasks.clear();activities=new Map([[event.$id,event]]);options={failPatch:'activities'};await assert.rejects(()=>service.reviewInactiveEnquiry(manager.$id,'lead','2029-02-01T00:00:00.000Z'),error=>error instanceof crm.UnconfirmedMutation);assert.equal(dependencies.tasks.size,1);assert.equal(dependencies.locks.size,3);assert.ok([...activities.values()].some(row=>row.event==='Inactivity review task requested'));}finally{delete process.env.CRM_INACTIVITY_REVIEW_ENABLED;delete process.env.ENABLE_INACTIVITY_REVIEW;process.env.NODE_ENV='test';}
});

test('generated inactivity task cannot move away from its source evidence',async()=>{
 const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id};leads.set('source',{$id:'source',...lead});leads.set('retained',{$id:'retained',...lead});dependencies.tasks.set('task',{$id:'task',leadId:'source',owner:counselor.$id,version:1,status:'Open',title:'Review enquiry: no recent recorded CRM activity',dueAt:'2030-01-01T00:00:00Z'});activities.set('task',{$id:'task',entityId:'source',entityType:'lead',event:'Inactivity review task created',details:'{}'});
 const fields=form({retainedEnquiry:'retained',taskId:'task',reason:'Synthetic',version:'1',targetVersion:'1',taskVersion:'1'});await assert.rejects(()=>crm.moveDuplicateTask(manager,'source',fields),errorStatus(409));assert.equal(dependencies.tasks.get('task').leadId,'source');
});

test('inactivity review stops if actor, owner or enquiry changes before writing',async()=>{
 const service=await vite.ssrLoadModule('/app/admin/inactivity-review.server.ts');Object.assign(process.env,{CRM_INACTIVITY_REVIEW_ENABLED:'true',ENABLE_INACTIVITY_REVIEW:'true'});options.strictQueue=true;leads.set('lead',{$id:'lead',$createdAt:'2028-01-01T00:00:00.000Z',owner:counselor.$id,stage:'New',version:1});dependencies.inactivity_review_policy.set('settings',{$id:'settings',enabled:true,days:30,trackingSince:'2028-01-01T00:00:00.000Z',version:1});activities.set('event',{$id:'event',$createdAt:'2029-01-01T00:00:00.000Z',actor:counselor.$id,entityId:'lead',entityType:'lead',event:'Note added',details:'{}'});
 try{for(const change of ['actor','owner','closed']){profiles.set(manager.$id,manager);profiles.set(counselor.$id,counselor);Object.assign(leads.get('lead'),{owner:counselor.$id,stage:'New',version:1});let enter,resume;const entered=new Promise(resolve=>enter=resolve),wait=new Promise(resolve=>resume=resolve);options.pause={collection:'tasks',method:'GET',enter,wait};const pending=service.reviewInactiveEnquiry(manager.$id,'lead','2029-02-01T00:00:00.000Z');await entered;if(change==='actor')profiles.set(manager.$id,{...manager,revocationPending:'pending'});if(change==='owner')profiles.set(counselor.$id,{...counselor,active:false});if(change==='closed')Object.assign(leads.get('lead'),{stage:'Lost',version:2});resume();if(change==='actor')await assert.rejects(()=>pending,errorStatus(403));else assert.equal(await pending,'skipped');assert.equal(dependencies.tasks.size,0,change);}}finally{delete process.env.CRM_INACTIVITY_REVIEW_ENABLED;delete process.env.ENABLE_INACTIVITY_REVIEW;}
});

test('inactivity worker reports uncertainty and resumes one intent after synthetic lock recovery',async()=>{
 const service=await vite.ssrLoadModule('/app/admin/inactivity-review.server.ts');Object.assign(process.env,{CRM_INACTIVITY_REVIEW_ENABLED:'true',ENABLE_INACTIVITY_REVIEW:'true',NODE_ENV:'production'});options.strictQueue=true;options.failTaskCreate=503;dependencies.locks=new Map();leads.set('lead',{$id:'lead',$createdAt:'2020-01-01T00:00:00.000Z',owner:counselor.$id,stage:'New',version:1});dependencies.inactivity_review_policy.set('settings',{$id:'settings',enabled:true,days:30,trackingSince:'2019-01-01T00:00:00.000Z',version:1});activities.set('event',{$id:'event',$createdAt:'2020-02-01T00:00:00.000Z',actor:counselor.$id,entityId:'lead',entityType:'lead',event:'Note added',details:'{}'});
 try{const failed=await service.inactivityReviewPage(manager.$id);assert.equal(failed.failed,1);assert.equal(dependencies.locks.size,3);assert.equal(dependencies.tasks.size,0);assert.equal((await service.inactivityHealth(manager)).status,'degraded');assert.ok([...activities.values()].some(row=>row.event==='Inactivity review task requested'));dependencies.locks.clear();options.failTaskCreate=false;const resumed=await service.inactivityReviewPage(manager.$id);assert.equal(resumed.created,1);assert.equal(dependencies.tasks.size,1);assert.equal(dependencies.locks.size,0);assert.equal((await service.inactivityHealth(manager)).status,'healthy');}finally{delete process.env.CRM_INACTIVITY_REVIEW_ENABLED;delete process.env.ENABLE_INACTIVITY_REVIEW;process.env.NODE_ENV='test';}
});


test('next-action guidance respects current scope and manager exception versions',async()=>{
 const service=await vite.ssrLoadModule('/app/admin/next-action.server.ts');process.env.CRM_NEXT_ACTION_ENABLED='true';options.strictQueue=true;
 try{
  const lead={$id:'next-lead',owner:counselor.$id,stage:'New',nextFollowUp:'',version:1};leads.set(lead.$id,lead);
  assert.equal((await service.readNextAction(counselor,lead.$id)).result.status,'missing');
  await assert.rejects(()=>service.saveNextActionException(counselor,lead.$id,{active:true,reason:'Synthetic',expiresAt:'2099-01-01T00:00:00Z',version:0}),errorStatus(403));
  await service.saveNextActionException(manager,lead.$id,{active:true,reason:'Synthetic',expiresAt:'2099-01-01T00:00:00Z',version:0});
  assert.equal((await service.readNextAction(counselor,lead.$id)).result.status,'exception');
  await assert.rejects(()=>service.saveNextActionException(manager,lead.$id,{active:true,reason:'Synthetic',expiresAt:'2099-01-01T00:00:00Z',version:0}),errorStatus(409));
  await service.saveNextActionException(manager,lead.$id,{active:false,reason:'',expiresAt:'',version:1});
  assert.equal((await service.readNextAction(counselor,lead.$id)).result.status,'missing');
  leads.set(lead.$id,{...lead,owner:'other'});await assert.rejects(()=>service.readNextAction(counselor,lead.$id),errorStatus(403));
 }finally{delete process.env.CRM_NEXT_ACTION_ENABLED;}
});

test('staged next-action enforcement protects the last action and offline retries',async()=>{
 process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';process.env.CRM_NEXT_ACTION_ENABLED='true';process.env.CRM_OFFLINE_FOLLOW_UP_ENABLED='true';options.strictQueue=true;
 try{
  const lead={$id:'policy-lead',owner:counselor.$id,stage:'New',priority:'Normal',nextFollowUp:'',version:1};leads.set(lead.$id,lead);
  const task={$id:'policy-task',leadId:lead.$id,owner:lead.owner,status:'Open',dueAt:'2030-01-01T10:00:00Z',version:1};dependencies.tasks.set(task.$id,task);
  await assert.rejects(()=>crm.changeTask(counselor,task.$id,'complete','1','Synthetic'),errorStatus(400));assert.equal(dependencies.tasks.get(task.$id).status,'Open');
  const input={submissionId:token,version:1,intent:'complete',outcome:'Synthetic'};await assert.rejects(()=>offlineFollowUp.applyOfflineFollowUp(counselor,task.$id,input),errorStatus(400));assert.equal(activities.size,0);
  const service=await vite.ssrLoadModule('/app/admin/next-action.server.ts');await service.saveNextActionException(manager,lead.$id,{active:true,reason:'Synthetic',expiresAt:'2099-01-01T00:00:00Z',version:0});
  assert.deepEqual(await offlineFollowUp.applyOfflineFollowUp(counselor,task.$id,input),{confirmed:true,version:2});
  assert.deepEqual(await offlineFollowUp.applyOfflineFollowUp(counselor,task.$id,input),{confirmed:true,version:2});
  await assert.rejects(()=>service.saveNextActionException(manager,lead.$id,{active:false,reason:'',expiresAt:'',version:1}),errorStatus(400));
  lead.nextFollowUp='2099-01-01T00:00:00Z';await service.saveNextActionException(manager,lead.$id,{active:false,reason:'',expiresAt:'',version:1});
 }finally{delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;delete process.env.CRM_NEXT_ACTION_ENABLED;delete process.env.CRM_OFFLINE_FOLLOW_UP_ENABLED;}
});

test('next-action guard serializes competing completions and permits closing a lead',async()=>{
 process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';options.strictQueue=true;
 try{
  const lead={$id:'policy-lead',owner:counselor.$id,stage:'New',priority:'Normal',nextFollowUp:'',version:1};leads.set(lead.$id,lead);
  for(const id of ['task-one','task-two'])dependencies.tasks.set(id,{$id:id,leadId:lead.$id,owner:lead.owner,status:'Open',dueAt:'2030-01-01T10:00:00Z',version:1});
  const results=await Promise.allSettled(['task-one','task-two'].map(id=>crm.changeTask(counselor,id,'complete','1','Synthetic')));
  assert.equal(results.filter(result=>result.status==='fulfilled').length,1);assert.equal(results.filter(result=>result.status==='rejected'&&result.reason.status===400).length,1);
  const fields=form({version:'1',stage:'Lost',priority:'Normal',nextFollowUp:'',reason:'Synthetic closure'});assert.equal((await crm.updateLead(counselor,lead.$id,fields)).stage,'Lost');
 }finally{delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;}
});

test('next-action guard checks appointment cancellation and reopening',async()=>{
 process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';options.strictQueue=true;
 try{
  const lead={$id:'policy-lead',owner:counselor.$id,stage:'New',priority:'Normal',nextFollowUp:'',version:1};leads.set(lead.$id,lead);
  dependencies.appointments.set('booking',{$id:'booking',leadId:lead.$id,owner:lead.owner,title:'Synthetic',status:'Booked',startsAt:'2099-01-01T10:00:00Z',endsAt:'2099-01-01T11:00:00Z',location:'',notes:'',version:1});
  const fields=form({id:'booking',leadId:lead.$id,version:'1',title:'Synthetic',status:'Cancelled',startsAt:'2099-01-01T10:00:00Z',endsAt:'2099-01-01T11:00:00Z',reason:'Synthetic'});
  await assert.rejects(()=>operations.saveAppointment(counselor,fields),errorStatus(400));assert.equal(dependencies.appointments.get('booking').status,'Booked');
  lead.stage='Lost';dependencies.appointments.get('booking').status='Cancelled';const reopen=form({version:'1',stage:'New',priority:'Normal',nextFollowUp:'',reason:''});await assert.rejects(()=>crm.updateLead(counselor,lead.$id,reopen),errorStatus(400));
  reopen.set('nextFollowUp','2099-01-01T10:00:00Z');
  await assert.rejects(()=>crm.updateLead(counselor,lead.$id,reopen),errorStatus(409));
  reopen.delete('nextFollowUp');
  reopen.set('reopenReminderAt','2099-01-01T10:00:00.000Z');
  await assert.rejects(()=>crm.updateLead(counselor,lead.$id,reopen),errorStatus(400));
  reopen.set('reason','New appointment requested');
  const saved=await crm.updateLead(counselor,lead.$id,reopen);
  assert.equal(saved.stage,'New');
  assert.equal(saved.nextFollowUp,'2099-01-01T10:00:00.000Z');
  assert.equal(saved.version,2);
  assert.equal(dependencies.appointments.get('booking').status,'Cancelled');
 }finally{delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;}
});

test('next-action guards duplicate moves and restoration without losing linked work',async()=>{
 process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';process.env.CRM_DUPLICATE_APPOINTMENT_MOVE_ENABLED='true';options.strictQueue=true;
 try{
  const base={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id,nextFollowUp:''};leads.set('source',{$id:'source',...base});leads.set('retained',{$id:'retained',...base});
  const task={$id:'task',leadId:'source',owner:counselor.$id,version:1,status:'Open',title:'Synthetic',dueAt:'2099-01-01T10:00:00Z'};dependencies.tasks.set('task',task);
  const tf=form({retainedEnquiry:'retained',taskId:'task',taskVersion:'1',reason:'Synthetic',version:'1',targetVersion:'1'});await assert.rejects(()=>crm.moveDuplicateTask(manager,'source',tf),errorStatus(400));assert.equal(dependencies.tasks.get('task').leadId,'source');
  dependencies.tasks.clear();dependencies.appointments.set('booking',{$id:'booking',leadId:'source',owner:counselor.$id,version:1,title:'Synthetic',startsAt:'2099-01-01T10:00:00Z',endsAt:'2099-01-01T11:00:00Z',status:'Booked',location:'',notes:''});
  const af=form({retainedEnquiry:'retained',appointmentId:'booking',appointmentVersion:'1',reason:'Synthetic',version:'1',targetVersion:'1'});await assert.rejects(()=>crm.moveDuplicateAppointment(manager,'source',af),errorStatus(400));assert.equal(dependencies.appointments.get('booking').leadId,'source');
  dependencies.appointments.clear();Object.assign(leads.get('source'),{stage:'Archived',duplicateOf:'retained',duplicatePriorStage:'New'});const restore=form({intent:'restore-duplicate',reason:'Synthetic',version:'1'});await assert.rejects(()=>crm.resolveDuplicate(manager,'source',restore),errorStatus(400));leads.get('source').nextFollowUp='2099-01-01T10:00:00Z';assert.equal((await crm.resolveDuplicate(manager,'source',restore)).stage,'New');
 }finally{delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;delete process.env.CRM_DUPLICATE_APPOINTMENT_MOVE_ENABLED;}
});

test('recurring completion counts its validated future successor when policy is staged',async()=>{
 process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';process.env.CRM_TASK_RECURRENCE_ENABLED='true';options.strictQueue=true;
 try{
  const lead={$id:'lead',owner:counselor.$id,stage:'New',nextFollowUp:'',version:1};leads.set(lead.$id,lead);dependencies.tasks.set('repeat',{$id:'repeat',leadId:'lead',owner:lead.owner,status:'Open',dueAt:'2030-01-01T10:00:00Z',recurrence:'weekly',recurrenceAnchor:'2030-01-01T10:00:00Z',title:'Synthetic',version:1});
  const parent=await crm.changeTask(counselor,'repeat','complete','1','Synthetic');assert.equal(parent.status,'Completed');assert.equal(dependencies.tasks.get(parent.recurrenceNext).status,'Open');
 }finally{delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;delete process.env.CRM_TASK_RECURRENCE_ENABLED;}
});

test('coordinated application moves cannot move the final open action',async()=>{
 process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';process.env.CRM_DUPLICATE_APPLICATION_MOVE_ENABLED='true';process.env.CRM_DUPLICATE_CASE_TASK_MOVE_ENABLED='true';options.strictQueue=true;
 try{
  const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id,nextFollowUp:''};leads.set('source',{$id:'source',...lead});leads.set('retained',{$id:'retained',...lead});dependencies.cases.set('case-one',{$id:'case-one',leadId:'source',owner:counselor.$id,version:1});dependencies.tasks.set('task-one',{$id:'task-one',caseId:'case-one',leadId:'source',owner:counselor.$id,status:'Open',dueAt:'2099-01-01T00:00:00Z',version:1});
  const fields=form({retainedEnquiry:'retained',applicationId:'case-one',applicationVersion:'1',version:'1',targetVersion:'1',reason:'Synthetic'});await assert.rejects(()=>crm.moveDuplicateApplication(manager,'source',fields),errorStatus(400));assert.equal(dependencies.tasks.get('task-one').leadId,'source');assert.equal(dependencies.cases.get('case-one').leadId,'source');
  leads.get('source').nextFollowUp='2099-01-02T00:00:00Z';await crm.moveDuplicateApplication(manager,'source',fields);assert.equal(dependencies.tasks.get('task-one').leadId,'retained');
 }finally{delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;delete process.env.CRM_DUPLICATE_APPLICATION_MOVE_ENABLED;delete process.env.CRM_DUPLICATE_CASE_TASK_MOVE_ENABLED;}
});

test('next-action guidance excludes an inactive delegated assignee and allows a valid delegation',async()=>{
 process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';process.env.CRM_NEXT_ACTION_ENABLED='true';process.env.CRM_TASK_DELEGATION_ENABLED='true';options.strictQueue=true;
 try{
  const delegate={...counselor,$id:'delegate'};profiles.set(delegate.$id,delegate);const lead={$id:'lead',owner:counselor.$id,stage:'New',nextFollowUp:'',version:1};leads.set(lead.$id,lead);dependencies.tasks.set('task',{$id:'task',leadId:'lead',owner:lead.owner,status:'Open',dueAt:'2099-01-01T00:00:00Z',version:1,title:'Synthetic'});
  const service=await vite.ssrLoadModule('/app/admin/task-delegation.server.ts'),status=await vite.ssrLoadModule('/app/admin/next-action.server.ts');await service.delegateTask(manager,'task',1,delegate.$id,'Synthetic');assert.equal((await status.readNextAction(counselor,'lead')).result.status,'action');profiles.set(delegate.$id,{...delegate,active:false});assert.equal((await status.readNextAction(counselor,'lead')).result.status,'needs-review');
 }finally{delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;delete process.env.CRM_NEXT_ACTION_ENABLED;delete process.env.CRM_TASK_DELEGATION_ENABLED;}
});

test('duplicate date reconciliation cannot remove the source enquiry last action',async()=>{
 process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';process.env.CRM_DUPLICATE_FOLLOWUP_DATE_ENABLED='true';options.strictQueue=true;
 try{const lead={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,stage:'New',owner:counselor.$id};leads.set('source',{$id:'source',...lead,nextFollowUp:'2099-01-01T10:00:00Z'});leads.set('retained',{$id:'retained',...lead,nextFollowUp:'2099-01-02T10:00:00Z'});const fields=form({retainedEnquiry:'retained',version:'1',targetVersion:'1',dateChoice:'source',reason:'Synthetic'});await assert.rejects(()=>crm.reconcileDuplicateFollowUp(manager,'source',fields),errorStatus(400));assert.equal(leads.get('source').nextFollowUp,'2099-01-01T10:00:00Z');dependencies.tasks.set('task',{$id:'task',leadId:'source',owner:counselor.$id,status:'Open',dueAt:'2099-01-01T10:00:00Z',version:1});await crm.reconcileDuplicateFollowUp(manager,'source',fields);assert.equal(leads.get('source').nextFollowUp,'');}finally{delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;delete process.env.CRM_DUPLICATE_FOLLOWUP_DATE_ENABLED;}
});

test('next-action guidance flags inactive owners and allows a managed reassignment',async()=>{
 process.env.CRM_NEXT_ACTION_ENABLED='true';process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';options.strictQueue=true;
 try{const lead={$id:'lead',owner:counselor.$id,stage:'New',priority:'Normal',nextFollowUp:'2099-01-01T00:00:00Z',version:1};leads.set('lead',lead);const service=await vite.ssrLoadModule('/app/admin/next-action.server.ts');profiles.set(counselor.$id,{...counselor,active:false});assert.equal((await service.readNextAction(manager,'lead')).result.status,'needs-review');const fields=form({version:'1',stage:'New',priority:'Normal',owner:manager.$id,nextFollowUp:lead.nextFollowUp,reason:'Synthetic reassignment'});assert.equal((await crm.updateLead(manager,'lead',fields)).owner,manager.$id);}finally{delete process.env.CRM_NEXT_ACTION_ENABLED;delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;}
});

test('staged next-action policy assigns intake and claims with one initial follow-up',async()=>{
 process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';process.env.CRM_LEAD_CLAIM_ENABLED='true';options.strictQueue=true;
 try{
  await routing.saveRoutingSettings(manager,form({counselor:counselor.$id,availability:'available',capacity:'5'}));const lead=await manual.createManualLead(manager,form());leads.set(lead.$id,{...lead,intakeRouting:'pending',firstContactState:'pending'});
  const result=await worker.routeIntakePage(manager.$id);assert.equal(result.assigned,1);assert.equal(leads.get(lead.$id).owner,counselor.$id);assert.equal(leads.get(lead.$id).firstContactState,'skipped');assert.equal([...dependencies.tasks.values()].filter(task=>task.leadId===lead.$id&&task.status==='Open').length,1);assert.equal((await worker.routeIntakePage(manager.$id)).assigned,0);
  const second=await manual.createManualLead(manager,form({submissionId:'d21265d0-363f-4a4c-b777-0e67b36930dd'}));leads.set(second.$id,{...second,firstContactState:'pending'});assert.deepEqual(await claimService.claimEnquiry(counselor,second.$id,second.version),{id:second.$id});assert.equal(leads.get(second.$id).firstContactState,'skipped');assert.equal([...dependencies.tasks.values()].filter(task=>task.leadId===second.$id&&task.owner===counselor.$id).length,1);
 }finally{delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;delete process.env.CRM_LEAD_CLAIM_ENABLED;}
});

test('assignment initial follow-up is confirmed after a lost acknowledgement and not duplicated',async()=>{
 process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';options.strictQueue=true;
 try{const lead=await manual.createManualLead(manager,form());const fields=form({version:'1',stage:'New',priority:'Normal',owner:counselor.$id,nextFollowUp:'',reason:'Synthetic'});options.loseTaskCreateAck=true;const saved=await crm.updateLead(manager,lead.$id,fields);assert.equal(saved.owner,counselor.$id);assert.equal([...dependencies.tasks.values()].filter(task=>task.leadId===lead.$id).length,1);await assert.rejects(()=>crm.updateLead(manager,lead.$id,fields),errorStatus(409));assert.equal([...dependencies.tasks.values()].filter(task=>task.leadId===lead.$id).length,1);}finally{delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;}
});

test('partial assignment keeps locks and records the initial follow-up for reconciliation',async()=>{
 process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';process.env.CRM_LEAD_CLAIM_ENABLED='true';options.strictQueue=true;const lead=await manual.createManualLead(manager,form());dependencies.locks=new Map();process.env.NODE_ENV='production';options.failPatch='leads';options.failPatchStatus=400;
 try{await assert.rejects(()=>claimService.claimEnquiry(counselor,lead.$id,lead.version),error=>error instanceof crm.UnconfirmedMutation);assert.equal(leads.get(lead.$id).owner,'');const tasks=[...dependencies.tasks.values()].filter(task=>task.leadId===lead.$id);assert.equal(tasks.length,1);assert.equal(tasks[0].owner,counselor.$id);assert.equal(dependencies.locks.size,2);const event=[...activities.values()].find(row=>row.event==='Enquiry claim requested');assert.equal(JSON.parse(event.details).initialTask.$id,tasks[0].$id);}finally{process.env.NODE_ENV='test';delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;delete process.env.CRM_LEAD_CLAIM_ENABLED;}
});

test('claim and automatic routing share one assignment and initial follow-up',async()=>{
 process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';process.env.CRM_LEAD_CLAIM_ENABLED='true';options.strictQueue=true;
 try{await routing.saveRoutingSettings(manager,form({counselor:counselor.$id,availability:'available',capacity:'5'}));const lead=await manual.createManualLead(manager,form());leads.set(lead.$id,{...lead,intakeRouting:'pending'});await Promise.allSettled([claimService.claimEnquiry(counselor,lead.$id,lead.version),worker.routeIntakePage(manager.$id)]);assert.equal(leads.get(lead.$id).owner,counselor.$id);assert.equal([...dependencies.tasks.values()].filter(task=>task.leadId===lead.$id).length,1);}finally{delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;delete process.env.CRM_LEAD_CLAIM_ENABLED;}
});

test('existing first-contact intent blocks automatic replacement for reconciliation',async()=>{
 process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';process.env.CRM_LEAD_CLAIM_ENABLED='true';options.strictQueue=true;
 try{const lead=await manual.createManualLead(manager,form());leads.set(lead.$id,{...lead,firstContactState:'pending'});const {createHash}=await import('node:crypto');const id=createHash('sha256').update(`first-contact:${lead.$id}`).digest('hex').slice(0,36);activities.set(id,{$id:id,entityId:lead.$id,event:'First-contact task requested'});await assert.rejects(()=>claimService.claimEnquiry(counselor,lead.$id,lead.version),errorStatus(409));assert.equal(leads.get(lead.$id).owner,'');assert.equal(dependencies.tasks.size,0);}finally{delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;delete process.env.CRM_LEAD_CLAIM_ENABLED;}
});

test('assignment final-audit failure retains locks after claim or routing',async()=>{
 process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';process.env.CRM_LEAD_CLAIM_ENABLED='true';options.strictQueue=true;await routing.saveRoutingSettings(manager,form({counselor:counselor.$id,availability:'available',capacity:'5'}));
 try{for(const mode of ['claim','route']){
  const lead=await manual.createManualLead(manager,form({submissionId:mode==='claim'?'d21265d0-363f-4a4c-b777-0e67b36930da':'d21265d0-363f-4a4c-b777-0e67b36930db'}));leads.set(lead.$id,{...lead,intakeRouting:'pending'});dependencies.locks=new Map();process.env.NODE_ENV='production';options.failPatchEvent=mode==='claim'?'Enquiry claimed with initial follow-up':'Lead assigned by round robin';
  if(mode==='claim')await assert.rejects(()=>claimService.claimEnquiry(counselor,lead.$id,lead.version),error=>error instanceof crm.UnconfirmedMutation);else {const outcome=await worker.routeIntakePage(manager.$id);assert.equal(outcome.failed,1);}
  assert.equal(leads.get(lead.$id).owner,counselor.$id);assert.equal([...dependencies.tasks.values()].filter(task=>task.leadId===lead.$id).length,1);assert.equal(dependencies.locks.size,mode==='claim'?2:3);const event=[...activities.values()].find(row=>row.entityId===lead.$id&&['Enquiry claim requested','Lead update requested'].includes(row.event));assert.ok(JSON.parse(event.details).initialTask);dependencies.locks.clear();process.env.NODE_ENV='test';delete options.failPatchEvent;
 }}finally{process.env.NODE_ENV='test';delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;delete process.env.CRM_LEAD_CLAIM_ENABLED;}
});

test('concurrent exception removal and final task completion leave one valid next action',async()=>{
 process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';process.env.CRM_NEXT_ACTION_ENABLED='true';options.strictQueue=true;
 try{const lead={$id:'lead',owner:counselor.$id,stage:'New',nextFollowUp:'',version:1};leads.set('lead',lead);dependencies.tasks.set('task',{$id:'task',leadId:'lead',owner:lead.owner,status:'Open',dueAt:'2099-01-01T00:00:00Z',version:1});const service=await vite.ssrLoadModule('/app/admin/next-action.server.ts');await service.saveNextActionException(manager,'lead',{active:true,reason:'Synthetic',expiresAt:'2099-01-01T00:00:00Z',version:0});const outcomes=await Promise.allSettled([service.saveNextActionException(manager,'lead',{active:false,reason:'',expiresAt:'',version:1}),crm.changeTask(counselor,'task','complete','1','Synthetic')]);assert.equal(outcomes.filter(result=>result.status==='fulfilled').length,1);assert.equal(outcomes.filter(result=>result.status==='rejected'&&result.reason.status===400).length,1);assert.ok(['action','exception'].includes((await service.readNextAction(manager,'lead')).result.status));}finally{delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;delete process.env.CRM_NEXT_ACTION_ENABLED;}
});

test('lost assignment acknowledgement is confirmed or held for reconciliation without duplication',async()=>{
 process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';process.env.CRM_LEAD_CLAIM_ENABLED='true';options.strictQueue=true;
 try{
  const first=await manual.createManualLead(manager,form());options.loseLeadUpdateAck=true;const saved=await crm.updateLead(manager,first.$id,form({version:'1',owner:counselor.$id,stage:'New',priority:'Normal',nextFollowUp:'',reason:'Synthetic'}));assert.equal(saved.owner,counselor.$id);assert.equal([...dependencies.tasks.values()].filter(task=>task.leadId===first.$id).length,1);
  delete options.loseLeadUpdateAck;const second=await manual.createManualLead(manager,form({submissionId:'d21265d0-363f-4a4c-b777-0e67b36930dd'}));dependencies.locks=new Map();process.env.NODE_ENV='production';options.loseLeadUpdateAck=true;await assert.rejects(()=>claimService.claimEnquiry(counselor,second.$id,second.version),error=>error instanceof crm.UnconfirmedMutation);assert.equal(leads.get(second.$id).owner,counselor.$id);assert.equal([...dependencies.tasks.values()].filter(task=>task.leadId===second.$id).length,1);assert.equal(dependencies.locks.size,2);
 }finally{process.env.NODE_ENV='test';delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;delete process.env.CRM_LEAD_CLAIM_ENABLED;}
});

test('next-action review pages live scoped issues and rejects non-management staff',async()=>{
 process.env.CRM_NEXT_ACTION_ENABLED='true';options.strictQueue=true;
 try{for(let i=0;i<12;i++){const id=`lead-${String(i).padStart(2,'0')}`;leads.set(id,{$id:id,name:'Synthetic enquiry',owner:i===1?'':counselor.$id,stage:i===2?'Unknown':'New',nextFollowUp:i===0?'2099-01-01T00:00:00Z':'',version:1});}const service=await vite.ssrLoadModule('/app/admin/next-action.server.ts');await assert.rejects(()=>service.nextActionReviewPage(counselor),errorStatus(403));const first=await service.nextActionReviewPage(manager);assert.equal(first.scanned,10);assert.equal(first.items.length,9);assert.equal(first.items.find(row=>row.id==='lead-01').status,'unassigned');assert.equal(first.items.find(row=>row.id==='lead-02').status,'needs-review');assert.equal(first.next,'lead-09');const last=await service.nextActionReviewPage(manager,first.next);assert.equal(last.scanned,2);assert.equal(last.next,'');await assert.rejects(()=>service.nextActionReviewPage(manager,'bad/cursor'),errorStatus(400));profiles.set(manager.$id,{...manager,active:false});await assert.rejects(()=>service.nextActionReviewPage(manager),errorStatus(403));}finally{delete process.env.CRM_NEXT_ACTION_ENABLED;}
});

test('next-action review reports oversized histories instead of stopping the whole page',async()=>{
 process.env.CRM_NEXT_ACTION_ENABLED='true';options.strictQueue=true;
 try{leads.set('lead',{$id:'lead',name:'Synthetic',owner:counselor.$id,stage:'New',nextFollowUp:'',version:1});for(let i=0;i<1000;i++){const id=`task-${String(i).padStart(4,'0')}`;dependencies.tasks.set(id,{$id:id,leadId:'lead',owner:'other',status:'Open',dueAt:'2099-01-01T00:00:00Z',version:1});}const service=await vite.ssrLoadModule('/app/admin/next-action.server.ts');const page=await service.nextActionReviewPage(manager);assert.equal(page.items[0].status,'needs-review');assert.equal((await service.readNextAction(manager,'lead')).scanIncomplete,true);}finally{delete process.env.CRM_NEXT_ACTION_ENABLED;}
});


test('next-action review ignores large completed histories and identifies a missing action',async()=>{
 process.env.CRM_NEXT_ACTION_ENABLED='true';options.strictQueue=true;
 try{leads.set('lead',{$id:'lead',name:'Synthetic',owner:counselor.$id,stage:'New',nextFollowUp:'',version:1});for(let i=0;i<1000;i++){const id=`old-${String(i).padStart(4,'0')}`;dependencies.tasks.set(id,{$id:id,leadId:'lead',owner:counselor.$id,status:'Completed',dueAt:'2099-01-01T00:00:00Z',version:1});}const service=await vite.ssrLoadModule('/app/admin/next-action.server.ts');assert.equal((await service.readNextAction(manager,'lead')).result.status,'missing');assert.equal((await service.nextActionReviewPage(manager)).items[0].status,'missing');}finally{delete process.env.CRM_NEXT_ACTION_ENABLED;}
});

test('next-action mutations reject staff whose access was revoked after loading',async()=>{
 process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';options.strictQueue=true;
 try{const lead={$id:'lead',owner:counselor.$id,stage:'New',priority:'Normal',nextFollowUp:'2099-01-01T00:00:00Z',version:1};leads.set('lead',lead);dependencies.tasks.set('task',{$id:'task',leadId:'lead',owner:counselor.$id,status:'Open',dueAt:'2099-01-01T00:00:00Z',version:1});dependencies.appointments.set('meeting',{$id:'meeting',leadId:'lead',owner:counselor.$id,status:'Booked',title:'Synthetic',startsAt:'2099-01-01T10:00:00Z',endsAt:'2099-01-01T11:00:00Z',location:'',notes:'',version:1});profiles.set(counselor.$id,{...counselor,active:false});await assert.rejects(()=>crm.changeTask(counselor,'task','complete','1','Synthetic'),errorStatus(403));await assert.rejects(()=>crm.updateLead(counselor,'lead',form({version:'1',stage:'New',priority:'High',nextFollowUp:lead.nextFollowUp})),errorStatus(403));await assert.rejects(()=>operations.saveAppointment(counselor,form({id:'meeting',leadId:'lead',version:'1',title:'Synthetic',status:'Cancelled',startsAt:'2099-01-01T10:00:00Z',endsAt:'2099-01-01T11:00:00Z',reason:'Synthetic'})),errorStatus(403));assert.equal(dependencies.tasks.get('task').status,'Open');assert.equal(dependencies.appointments.get('meeting').status,'Booked');}finally{delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;}
});

test('assignment and appointments reject staff with pending access revocation',async()=>{
 const lead={$id:'lead',owner:counselor.$id,stage:'New',priority:'Normal',nextFollowUp:'',version:1};leads.set('lead',lead);profiles.set(counselor.$id,{...counselor,revocationPending:'pending'});
 await assert.rejects(()=>crm.updateLead(manager,'lead',form({version:'1',owner:counselor.$id,stage:'New',priority:'Normal',nextFollowUp:'',reason:'Synthetic'})),errorStatus(403));
 await assert.rejects(()=>operations.saveAppointment(manager,form({leadId:'lead',title:'Synthetic',status:'Booked',startsAt:'2099-01-01T10:00:00Z',endsAt:'2099-01-01T11:00:00Z'})),errorStatus(403));
 assert.equal(leads.get('lead').version,1);assert.equal(dependencies.appointments.size,0);
});

test('manager review discards results when management access changes mid-scan',async()=>{
 process.env.CRM_NEXT_ACTION_ENABLED='true';options.strictQueue=true;
 try{leads.set('lead',{$id:'lead',name:'Synthetic',owner:manager.$id,stage:'New',nextFollowUp:'',version:1});let entered,release;const hit=new Promise(resolve=>entered=resolve),wait=new Promise(resolve=>release=resolve);options.pause={collection:'tasks',method:'GET',enter:entered,wait};const service=await vite.ssrLoadModule('/app/admin/next-action.server.ts'),pending=service.nextActionReviewPage(manager);await hit;profiles.set(manager.$id,{...manager,role:'counselor'});release();await assert.rejects(()=>pending,errorStatus(403));}finally{delete process.env.CRM_NEXT_ACTION_ENABLED;}
});

test('assigned manual enquiries receive a retry-stable initial date under staged enforcement',async()=>{
 process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';process.env.ENABLE_FIRST_CONTACT_TASKS='true';
 try{options.loseAck=true;const lead=await manual.createManualLead(counselor,form());assert.equal(lead.owner,counselor.$id);assert.ok(Date.parse(lead.nextFollowUp)>Date.now());assert.equal(lead.firstContactState,'skipped');assert.equal([...dependencies.tasks.values()].filter(task=>task.leadId===lead.$id&&task.dueAt===lead.nextFollowUp).length,1);delete options.loseAck;assert.equal((await manual.createManualLead(counselor,form())).nextFollowUp,lead.nextFollowUp);assert.equal(leads.size,1);const managed=await manual.createManualLead(manager,form());assert.equal(managed.owner,'');assert.equal(managed.nextFollowUp,'');assert.equal(managed.firstContactState,'pending');}finally{delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;delete process.env.ENABLE_FIRST_CONTACT_TASKS;}
});

test('manual initial task survives lost acknowledgement and audit uncertainty retains locks',async()=>{
 process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';dependencies.locks=new Map();process.env.NODE_ENV='production';
 try{options.loseTaskCreateAck=true;options.failPatchEvent='Manual lead created';await assert.rejects(()=>manual.createManualLead(counselor,form()),error=>error instanceof crm.UnconfirmedMutation);assert.equal(leads.size,1);assert.equal(dependencies.tasks.size,1);assert.equal(dependencies.locks.size,2);const lead=[...leads.values()][0],task=[...dependencies.tasks.values()][0];assert.equal(task.leadId,lead.$id);assert.equal(task.dueAt,lead.nextFollowUp);}finally{process.env.NODE_ENV='test';delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;}
});

test('manual initial follow-up retries bind original enquiry and policy',async()=>{
 process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';
 try{options.failTaskCreate=400;await assert.rejects(()=>manual.createManualLead(counselor,form()),error=>error.status===400);delete options.failTaskCreate;await assert.rejects(()=>manual.createManualLead(counselor,form({name:'Different synthetic name'})),errorStatus(409));delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;await assert.rejects(()=>manual.createManualLead(counselor,form()),error=>error instanceof crm.UnconfirmedMutation);process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';const lead=await manual.createManualLead(counselor,form());assert.equal(dependencies.tasks.size,1);assert.equal([...dependencies.tasks.values()][0].leadId,lead.$id);}finally{delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;}
});

test('manual initial follow-up does not trigger a second first-contact worker task',async()=>{
 process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';process.env.ENABLE_FIRST_CONTACT_TASKS='true';
 try{const lead=await manual.createManualLead(counselor,form());assert.equal(await firstContact.createFirstContactTask(manager.$id,lead.$id),'already-handled');assert.equal(dependencies.tasks.size,1);}finally{delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;delete process.env.ENABLE_FIRST_CONTACT_TASKS;}
});

test('manual retry verifies the initial task before completing a pending audit',async()=>{
 process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';options.failPatchEvent='Manual lead created';
 try{await assert.rejects(()=>manual.createManualLead(counselor,form()),error=>error instanceof crm.UnconfirmedMutation);const lead=[...leads.values()][0],task=[...dependencies.tasks.values()][0];delete options.failPatchEvent;dependencies.tasks.delete(task.$id);await assert.rejects(()=>manual.createManualLead(counselor,form()),error=>error instanceof crm.UnconfirmedMutation);assert.equal(activities.get(lead.$id).event,'Manual lead creation requested');dependencies.tasks.set(task.$id,task);assert.equal((await manual.createManualLead(counselor,form())).$id,lead.$id);assert.equal(activities.get(lead.$id).event,'Manual lead created');assert.equal(JSON.parse(activities.get(lead.$id).details).initialDue,task.dueAt);}finally{delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;}
});


test('next-action accepts a verified action in a truncated active history but not an unverified absence',async()=>{
 process.env.CRM_NEXT_ACTION_ENABLED='true';process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';options.strictQueue=true;
 try{leads.set('lead',{$id:'lead',name:'Synthetic',owner:counselor.$id,stage:'New',nextFollowUp:'',version:1});for(let i=0;i<1000;i++){const id=`task-${String(i).padStart(4,'0')}`;dependencies.tasks.set(id,{$id:id,leadId:'lead',owner:counselor.$id,status:'Open',dueAt:'2099-01-01T00:00:00Z',version:1});}const service=await vite.ssrLoadModule('/app/admin/next-action.server.ts');assert.equal((await service.readNextAction(manager,'lead')).result.status,'action');await service.requireNextAction(leads.get('lead'),{taskId:'task-0000'});for(const task of dependencies.tasks.values())task.owner='other';assert.equal((await service.readNextAction(manager,'lead')).scanIncomplete,true);await assert.rejects(()=>service.requireNextAction(leads.get('lead')),errorStatus(503));}finally{delete process.env.CRM_NEXT_ACTION_ENABLED;delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;}
});


test('manager can add a justified exception when a bounded scan is inconclusive',async()=>{
 process.env.CRM_NEXT_ACTION_ENABLED='true';process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';options.strictQueue=true;
 try{leads.set('lead',{$id:'lead',name:'Synthetic',owner:counselor.$id,stage:'New',nextFollowUp:'',version:1});for(let i=0;i<1000;i++){const id=`task-${String(i).padStart(4,'0')}`;dependencies.tasks.set(id,{$id:id,leadId:'lead',owner:'other',status:'Open',dueAt:'2099-01-01T00:00:00Z',version:1});}const service=await vite.ssrLoadModule('/app/admin/next-action.server.ts');const before=await service.readNextAction(manager,'lead');assert.equal(before.scanIncomplete,true);assert.equal(before.result.status,'needs-review');await service.saveNextActionException(manager,'lead',{version:0,active:true,reason:'Synthetic review',expiresAt:'2099-01-01T00:00:00Z'});assert.equal((await service.readNextAction(manager,'lead')).result.status,'exception');}finally{delete process.env.CRM_NEXT_ACTION_ENABLED;delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;}
});

test('next-action writes retain locks when ordinary web updates are uncertain',async()=>{
 process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';options.strictQueue=true;process.env.NODE_ENV='production';
 try{for(const kind of ['lead','task','appointment']){dependencies.locks=new Map();leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',priority:'Normal',nextFollowUp:'2099-01-01T00:00:00Z',version:1});dependencies.tasks.set('task',{$id:'task',leadId:'lead',owner:counselor.$id,status:'Open',dueAt:'2099-01-01T00:00:00Z',version:1});dependencies.appointments.set('meeting',{$id:'meeting',leadId:'lead',owner:counselor.$id,status:'Booked',title:'Synthetic',startsAt:'2099-01-01T10:00:00Z',endsAt:'2099-01-01T11:00:00Z',location:'',notes:'',version:1});options.failPatch=kind==='lead'?'leads':kind==='task'?'tasks':'appointments';const operation=kind==='lead'?()=>crm.updateLead(counselor,'lead',form({version:'1',stage:'New',priority:'High',nextFollowUp:'2099-01-01T00:00:00Z'})):kind==='task'?()=>crm.changeTask(counselor,'task','complete','1','Synthetic'):()=>operations.saveAppointment(counselor,form({id:'meeting',leadId:'lead',version:'1',title:'Synthetic',status:'Cancelled',startsAt:'2099-01-01T10:00:00Z',endsAt:'2099-01-01T11:00:00Z',reason:'Synthetic'}));await assert.rejects(operation,error=>error instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,kind==='appointment'?3:2,kind);dependencies.locks.clear();delete options.failPatch;}}finally{process.env.NODE_ENV='test';delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;}
});

test('next-action ordinary lead writes release locks on definite rejection but retain them after audit failure',async()=>{
 process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';process.env.NODE_ENV='production';options.strictQueue=true;dependencies.locks=new Map();
 try{leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',priority:'Normal',nextFollowUp:'2099-01-01T00:00:00Z',version:1});const update=()=>crm.updateLead(counselor,'lead',form({version:'1',stage:'New',priority:'High',nextFollowUp:'2099-01-01T00:00:00Z'}));options.failPatch='leads';options.failPatchStatus=400;await assert.rejects(update,error=>error.status===400);assert.equal(dependencies.locks.size,0);assert.equal(leads.get('lead').version,1);delete options.failPatch;delete options.failPatchStatus;options.failPatchEvent='Lead updated';await assert.rejects(update,error=>error instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,2);assert.equal(leads.get('lead').version,2);}finally{process.env.NODE_ENV='test';delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;}
});

test('enquiry appointment review pages booked records without exposing stale assignments',async()=>{
 process.env.CRM_NEXT_ACTION_ENABLED='true';options.strictQueue=true;
 try{leads.set('lead',{$id:'lead',name:'Synthetic',owner:counselor.$id,stage:'New'});for(let i=0;i<26;i++){const id=`booking-${String(i).padStart(2,'0')}`;dependencies.appointments.set(id,{$id:id,leadId:'lead',owner:i===0?'other':counselor.$id,title:'Synthetic',status:'Booked',startsAt:'2099-01-01T10:00:00Z',endsAt:'2099-01-01T11:00:00Z',version:1});}const first=await operations.leadAppointmentPage(counselor,'lead');assert.equal(first.appointments.length,24);assert.equal(first.hidden,true);assert.equal(first.next,'booking-24');const next=await operations.leadAppointmentPage(counselor,'lead',first.next);assert.equal(next.appointments.length,1);assert.equal(next.next,'');profiles.set(counselor.$id,{...counselor,active:false});await assert.rejects(()=>operations.leadAppointmentPage(counselor,'lead'),errorStatus(403));}finally{delete process.env.CRM_NEXT_ACTION_ENABLED;}
});

test('team managers review only bookings for their currently active team',async()=>{
 process.env.CRM_NEXT_ACTION_ENABLED='true';options.strictQueue=true;
 try{const actor={...manager,managerScope:'team',teamId:'team-a'};profiles.set(actor.$id,actor);dependencies.crm_teams.set('team-a',{$id:'team-a',status:'active'});leads.set('inside',{$id:'inside',name:'Synthetic',teamId:'team-a',owner:counselor.$id});leads.set('outside',{$id:'outside',name:'Private',teamId:'team-b',owner:counselor.$id});dependencies.appointments.set('booking',{$id:'booking',leadId:'inside',owner:counselor.$id,title:'Synthetic',status:'Booked',startsAt:'2099-01-01T10:00:00Z',endsAt:'2099-01-01T11:00:00Z',notes:'private',version:1});const page=await operations.leadAppointmentPage(actor,'inside');assert.equal(page.appointments.length,1);assert.equal('notes' in page.appointments[0],false);await assert.rejects(()=>operations.leadAppointmentPage(actor,'outside'),errorStatus(404));profiles.set(actor.$id,{...actor,teamId:'team-b'});await assert.rejects(()=>operations.leadAppointmentPage(actor,'inside'),errorStatus(403));profiles.set(actor.$id,actor);dependencies.crm_teams.get('team-a').status='inactive';await assert.rejects(()=>operations.leadAppointmentPage(actor,'inside'),errorStatus(403));}finally{delete process.env.CRM_NEXT_ACTION_ENABLED;}
});

test('team enquiry follow-ups preserve scope, private fields and selected lead',async()=>{
 process.env.CRM_NEXT_ACTION_ENABLED='true';options.strictQueue=true;
 try{const actor={...manager,managerScope:'team',teamId:'team-a'};profiles.set(actor.$id,actor);dependencies.crm_teams.set('team-a',{$id:'team-a',status:'active'});leads.set('inside',{$id:'inside',name:'Synthetic',teamId:'team-a',owner:counselor.$id,stage:'New'});leads.set('outside',{$id:'outside',name:'Private',teamId:'team-b',owner:counselor.$id,stage:'New'});for(let i=0;i<26;i++){const id=`task-${String(i).padStart(2,'0')}`;dependencies.tasks.set(id,{$id:id,leadId:'inside',owner:i===0?'other':counselor.$id,title:'Synthetic',outcome:'private',status:'Open',dueAt:'2099-01-01T00:00:00Z',version:1});}const first=await crm.teamLeadFollowUps(actor,'inside');assert.equal(first.tasks.length,24);assert.equal(first.hidden,true);assert.equal(first.next,'task-24');assert.equal('outcome' in first.tasks[0],false);assert.equal((await crm.teamLeadFollowUps(actor,'inside',first.next)).tasks.length,1);await assert.rejects(()=>crm.teamLeadFollowUps(actor,'outside'),errorStatus(404));await assert.rejects(()=>crm.changeTask(actor,'task-01','complete','1','Synthetic','',undefined,undefined,undefined,'outside'),errorStatus(404));profiles.set(actor.$id,{...actor,teamId:'team-b'});await assert.rejects(()=>crm.teamLeadFollowUps(actor,'inside'),errorStatus(403));}finally{delete process.env.CRM_NEXT_ACTION_ENABLED;}
});

test('appointment assignment repair is manager-only, versioned and checks calendar conflicts',async()=>{
 process.env.CRM_NEXT_ACTION_ENABLED='true';options.strictQueue=true;
 try{leads.set('lead',{$id:'lead',name:'Synthetic',owner:counselor.$id,stage:'New',version:1});const booking={$id:'booking',leadId:'lead',owner:'other',title:'Synthetic',status:'Booked',startsAt:'2099-01-01T10:00:00Z',endsAt:'2099-01-01T11:00:00Z',version:1};dependencies.appointments.set('booking',booking);const input={appointmentId:'booking',leadVersion:1,appointmentVersion:1,reason:'Synthetic'};assert.equal((await operations.leadAppointmentPage(counselor,'lead')).stale.length,0);assert.equal((await operations.leadAppointmentPage(manager,'lead')).stale.length,1);await assert.rejects(()=>operations.reconcileAppointmentAssignment(counselor,'lead',input),errorStatus(403));await assert.rejects(()=>operations.reconcileAppointmentAssignment(manager,'lead',{...input,leadVersion:2}),errorStatus(409));dependencies.appointments.set('conflict',{$id:'conflict',leadId:'other',owner:counselor.$id,status:'Booked',startsAt:booking.startsAt,endsAt:booking.endsAt,version:1});await assert.rejects(()=>operations.reconcileAppointmentAssignment(manager,'lead',input),errorStatus(409));dependencies.appointments.delete('conflict');assert.deepEqual(await operations.reconcileAppointmentAssignment(manager,'lead',input),{saved:true});assert.equal(dependencies.appointments.get('booking').owner,counselor.$id);assert.equal(dependencies.appointments.get('booking').version,2);await assert.rejects(()=>operations.reconcileAppointmentAssignment(manager,'lead',input),errorStatus(409));}finally{delete process.env.CRM_NEXT_ACTION_ENABLED;}
});

test('appointment repair retains all locks when the write is unconfirmed',async()=>{
 process.env.CRM_NEXT_ACTION_ENABLED='true';process.env.NODE_ENV='production';options.strictQueue=true;dependencies.locks=new Map();
 try{leads.set('lead',{$id:'lead',name:'Synthetic',owner:counselor.$id,stage:'New',version:1});dependencies.appointments.set('booking',{$id:'booking',leadId:'lead',owner:'other',title:'Synthetic',status:'Booked',startsAt:'2099-01-01T10:00:00Z',endsAt:'2099-01-01T11:00:00Z',version:1});options.failPatch='appointments';await assert.rejects(()=>operations.reconcileAppointmentAssignment(manager,'lead',{appointmentId:'booking',leadVersion:1,appointmentVersion:1,reason:'Synthetic'}),error=>error instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,3);assert.equal(dependencies.appointments.get('booking').owner,'other');}finally{process.env.NODE_ENV='test';delete process.env.CRM_NEXT_ACTION_ENABLED;}
});

test('appointment repair rechecks manager and counselor access after review',async()=>{
 process.env.CRM_NEXT_ACTION_ENABLED='true';options.strictQueue=true;
 try{leads.set('lead',{$id:'lead',name:'Synthetic',owner:counselor.$id,stage:'New',version:1});dependencies.appointments.set('booking',{$id:'booking',leadId:'lead',owner:'other',title:'Synthetic',status:'Booked',startsAt:'2099-01-01T10:00:00Z',endsAt:'2099-01-01T11:00:00Z',version:1});const input={appointmentId:'booking',leadVersion:1,appointmentVersion:1,reason:'Synthetic'};await operations.leadAppointmentPage(manager,'lead');profiles.set(manager.$id,{...manager,active:false});await assert.rejects(()=>operations.reconcileAppointmentAssignment(manager,'lead',input),errorStatus(403));profiles.set(manager.$id,manager);profiles.set(counselor.$id,{...counselor,revocationPending:true});await assert.rejects(()=>operations.reconcileAppointmentAssignment(manager,'lead',input),errorStatus(403));assert.equal(dependencies.appointments.get('booking').owner,'other');}finally{profiles.set(manager.$id,manager);profiles.set(counselor.$id,counselor);delete process.env.CRM_NEXT_ACTION_ENABLED;}
});

test('next-action review rejects a restricted manager as the enquiry owner',async()=>{
 process.env.CRM_NEXT_ACTION_ENABLED='true';process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';
 try{const restricted={...manager,managerScope:'team',teamId:'team-a'};profiles.set(manager.$id,restricted);const lead={$id:'lead',name:'Synthetic',owner:manager.$id,stage:'New',nextFollowUp:'2099-01-01T00:00:00Z',version:1};leads.set('lead',lead);const service=await vite.ssrLoadModule('/app/admin/next-action.server.ts');assert.equal((await service.readNextAction({...manager,$id:counselor.$id},'lead').catch(error=>error.status)),403);profiles.set('reviewer',{...manager,$id:'reviewer'});assert.equal((await service.readNextAction({...manager,$id:'reviewer'},'lead')).result.status,'needs-review');await assert.rejects(()=>service.requireNextAction(lead),errorStatus(400));leads.set('lead',{...lead,owner:counselor.$id});await assert.rejects(()=>crm.updateLead({...manager,$id:'reviewer'},'lead',form({version:'1',stage:'New',priority:'Normal',owner:manager.$id,nextFollowUp:lead.nextFollowUp,reason:'Synthetic reassignment'})),errorStatus(400));assert.equal(leads.get('lead').owner,counselor.$id);}finally{profiles.set(manager.$id,manager);profiles.delete('reviewer');delete process.env.CRM_NEXT_ACTION_ENABLED;delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;}
});

test('follow-up assignment repair is scoped, versioned and preserves valid delegation',async()=>{
 process.env.CRM_NEXT_ACTION_ENABLED='true';process.env.CRM_TASK_DELEGATION_ENABLED='true';options.strictQueue=true;
 try{leads.set('lead',{$id:'lead',name:'Synthetic',owner:counselor.$id,stage:'New',version:1});const task={$id:'task',leadId:'lead',owner:'other',title:'Synthetic',status:'Open',dueAt:'2099-01-01T10:00:00Z',version:1};dependencies.tasks.set('task',task);const service=await vite.ssrLoadModule('/app/admin/next-action.server.ts'),input={taskId:'task',leadVersion:1,taskVersion:1,reason:'Synthetic'};await assert.rejects(()=>service.repairNextActionTask(counselor,'lead',input),errorStatus(403));await assert.rejects(()=>service.repairNextActionTask(manager,'lead',{...input,leadVersion:2}),errorStatus(409));assert.deepEqual(await service.repairNextActionTask(manager,'lead',input),{saved:true});assert.equal(dependencies.tasks.get('task').owner,counselor.$id);assert.equal(dependencies.tasks.get('task').version,2);await assert.rejects(()=>service.repairNextActionTask(manager,'lead',input),errorStatus(409));Object.assign(dependencies.tasks.get('task'),{owner:'other',version:3,delegatedFrom:counselor.$id,delegatedTeam:'',delegatedBy:manager.$id,delegatedAt:'2099-01-01T00:00:00Z'});await assert.rejects(()=>service.repairNextActionTask(manager,'lead',{...input,taskVersion:3}),errorStatus(409));}finally{delete process.env.CRM_NEXT_ACTION_ENABLED;delete process.env.CRM_TASK_DELEGATION_ENABLED;}
});

test('uncertain follow-up assignment repair retains enquiry and staff locks',async()=>{
 process.env.CRM_NEXT_ACTION_ENABLED='true';process.env.NODE_ENV='production';options.strictQueue=true;dependencies.locks=new Map();
 try{leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',version:1});dependencies.tasks.set('task',{$id:'task',leadId:'lead',owner:'other',status:'Open',dueAt:'2099-01-01T00:00:00Z',version:1});options.failPatch='tasks';const service=await vite.ssrLoadModule('/app/admin/next-action.server.ts');await assert.rejects(()=>service.repairNextActionTask(manager,'lead',{taskId:'task',leadVersion:1,taskVersion:1,reason:'Synthetic'}),error=>error instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,2);}finally{process.env.NODE_ENV='test';delete process.env.CRM_NEXT_ACTION_ENABLED;}
});

test('repaired recurring follow-up completes and schedules its next occurrence',async()=>{
 process.env.CRM_NEXT_ACTION_ENABLED='true';process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';process.env.CRM_TASK_RECURRENCE_ENABLED='true';options.strictQueue=true;
 try{const lead={$id:'lead',owner:counselor.$id,stage:'New',nextFollowUp:'',version:1};leads.set('lead',lead);dependencies.tasks.set('repeat',{$id:'repeat',leadId:'lead',owner:'other',status:'Open',dueAt:'2030-01-01T10:00:00Z',recurrence:'weekly',recurrenceAnchor:'2030-01-01T10:00:00Z',title:'Synthetic',version:1});const service=await vite.ssrLoadModule('/app/admin/next-action.server.ts');await service.repairNextActionTask(manager,'lead',{taskId:'repeat',leadVersion:1,taskVersion:1,reason:'Synthetic'});const completed=await crm.changeTask(counselor,'repeat','complete','2','Synthetic');assert.equal(completed.status,'Completed');const next=dependencies.tasks.get(completed.recurrenceNext);assert.equal(next.status,'Open');assert.equal(next.owner,counselor.$id);assert.equal(next.recurrence,'weekly');}finally{delete process.env.CRM_NEXT_ACTION_ENABLED;delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;delete process.env.CRM_TASK_RECURRENCE_ENABLED;}
});

test('repair clears invalid delegation and records its prior attribution',async()=>{
 process.env.CRM_NEXT_ACTION_ENABLED='true';process.env.CRM_TASK_DELEGATION_ENABLED='true';options.strictQueue=true;
 try{leads.set('lead',{$id:'lead',owner:counselor.$id,teamId:'team-new',stage:'New',version:1});dependencies.tasks.set('task',{$id:'task',leadId:'lead',owner:'other',status:'Open',dueAt:'2099-01-01T00:00:00Z',version:1,delegatedFrom:'old-owner',delegatedTeam:'team-old',delegatedBy:manager.$id,delegatedAt:'2030-01-01T00:00:00Z'});const service=await vite.ssrLoadModule('/app/admin/next-action.server.ts');await service.repairNextActionTask(manager,'lead',{taskId:'task',leadVersion:1,taskVersion:1,reason:'Synthetic'});const task=dependencies.tasks.get('task');assert.equal(task.owner,counselor.$id);for(const key of ['delegatedFrom','delegatedTeam','delegatedBy','delegatedAt'])assert.equal(task[key],'');const event=[...activities.values()].find(row=>row.event==='Follow-up assignment repaired'),details=JSON.parse(event.details);assert.equal(details.before.delegatedFrom,'old-owner');assert.equal(details.before.delegatedTeam,'team-old');assert.equal(details.before.delegatedBy,manager.$id);assert.equal(details.after.owner,counselor.$id);}finally{delete process.env.CRM_NEXT_ACTION_ENABLED;delete process.env.CRM_TASK_DELEGATION_ENABLED;}
});

test('concurrent stale follow-up repairs serialize and reject the stale version',async()=>{
 process.env.CRM_NEXT_ACTION_ENABLED='true';options.strictQueue=true;
 try{leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',version:1});dependencies.tasks.set('task',{$id:'task',leadId:'lead',owner:'other',status:'Open',dueAt:'2099-01-01T00:00:00Z',version:1});const service=await vite.ssrLoadModule('/app/admin/next-action.server.ts'),input={taskId:'task',leadVersion:1,taskVersion:1,reason:'Synthetic'};let release,entered;const wait=new Promise(resolve=>release=resolve),hit=new Promise(resolve=>entered=resolve);options.pause={collection:'tasks',method:'PATCH',enter:entered,wait};const first=service.repairNextActionTask(manager,'lead',input);await hit;const second=service.repairNextActionTask(manager,'lead',input);release();assert.deepEqual(await first,{saved:true});await assert.rejects(()=>second,errorStatus(409));assert.equal(dependencies.tasks.get('task').version,2);assert.equal([...activities.values()].filter(row=>row.event==='Follow-up assignment repaired').length,1);}finally{delete process.env.CRM_NEXT_ACTION_ENABLED;}
});

test('pending appointment booking retains locks and rejects a changed stored booking',async()=>{
 process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';process.env.NODE_ENV='production';options.strictQueue=true;dependencies.locks=new Map();
 try{leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',version:1});const fields=form({title:'Synthetic',startsAt:'2099-01-01T10:00:00Z',endsAt:'2099-01-01T11:00:00Z',location:'Office'});options.failPatchEvent='Appointment booked';await assert.rejects(()=>bookingService.bookAppointment(manager,'lead',fields),error=>error instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,3);const appointment=[...dependencies.appointments.values()][0];assert.equal(appointment.status,'Booked');dependencies.locks.clear();delete options.failPatchEvent;appointment.title='Changed synthetic';await assert.rejects(()=>bookingService.bookAppointment(manager,'lead',fields),error=>error instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,3);assert.equal([...activities.values()][0].event,'Appointment booking requested');}finally{process.env.NODE_ENV='test';delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;}
});

test('appointment writers reject restricted manager ownership during enforcement',async()=>{
 process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';options.strictQueue=true;
 try{profiles.set('restricted',{$id:'restricted',role:'manager',managerScope:'team',teamId:'team-a',active:true});leads.set('lead',{$id:'lead',owner:'restricted',stage:'New',version:1});const fields=form({leadId:'lead',title:'Synthetic',startsAt:'2099-01-01T10:00:00Z',endsAt:'2099-01-01T11:00:00Z',status:'Booked',location:'Office'});await assert.rejects(()=>bookingService.bookAppointment(manager,'lead',fields),errorStatus(403));await assert.rejects(()=>operations.saveAppointment(manager,fields),errorStatus(403));assert.equal(dependencies.appointments.size,0);}finally{delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;}
});

test('pending follow-up creation retains locks and rejects a changed stored task',async()=>{
 process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';process.env.NODE_ENV='production';options.strictQueue=true;dependencies.locks=new Map();
 try{leads.set('lead',{$id:'lead',owner:counselor.$id,stage:'New',version:1});const fields=form({title:'Synthetic',dueAt:'2099-01-01T10:00:00Z'});options.failPatchEvent='Follow-up created';await assert.rejects(()=>crm.createTask(manager,'lead',fields),error=>error instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,2);const task=[...dependencies.tasks.values()][0];assert.equal(task.status,'Open');dependencies.locks.clear();delete options.failPatchEvent;task.title='Changed synthetic';await assert.rejects(()=>crm.createTask(manager,'lead',fields),error=>error instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,2);assert.equal([...activities.values()][0].event,'Follow-up creation requested');}finally{process.env.NODE_ENV='test';delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;}
});

test('routing skips counselors pending revocation and uses another available counselor',async()=>{
 const alternate={...counselor,$id:'synthetic-second-counselor'};profiles.set(alternate.$id,alternate);
 for(const id of [counselor.$id,alternate.$id])await routing.saveRoutingSettings(manager,form({counselor:id,capacity:'10',availability:'available'}));
 profiles.set(counselor.$id,{...profiles.get(counselor.$id),revocationPending:'2030-01-01T00:00:00Z'});
 const lead=await manual.createManualLead(manager,form());const fields=form({version:'1',reason:'Synthetic routing'});await routing.routeEnquiry(manager,lead.$id,fields);assert.equal(leads.get(lead.$id).owner,alternate.$id);
});

test('routing settings recheck revocation status for manager and counselor',async()=>{
 const settings=form({counselor:counselor.$id,capacity:'10',availability:'available'});profiles.set(manager.$id,{...manager,revocationPending:'2030-01-01T00:00:00Z'});await assert.rejects(()=>routing.saveRoutingSettings(manager,settings),errorStatus(403));profiles.set(manager.$id,manager);profiles.set(counselor.$id,{...counselor,revocationPending:'2030-01-01T00:00:00Z'});await assert.rejects(()=>routing.saveRoutingSettings(manager,settings),errorStatus(400));
});

test('overdue digest preview stays personal and rechecks current task assignment',async()=>{
 process.env.CRM_OVERDUE_DIGEST_ENABLED='true';options.strictQueue=true;
 try{const service=await vite.ssrLoadModule('/app/admin/overdue-digest.server.ts');leads.set('mine',{$id:'mine',owner:counselor.$id,stage:'New',version:1});leads.set('foreign',{$id:'foreign',owner:'other',stage:'New',version:1});for(const row of [{$id:'mine-task',leadId:'mine',owner:counselor.$id,status:'Open',dueAt:'2030-01-01T00:00:00Z',title:'Synthetic',version:1},{$id:'foreign-task',leadId:'foreign',owner:'other',status:'Open',dueAt:'2030-01-01T00:00:00Z',title:'Private',version:1},{$id:'stale-task',leadId:'foreign',owner:counselor.$id,status:'Open',dueAt:'2030-01-01T00:00:00Z',title:'Private stale',version:1},{$id:'closed-task',leadId:'mine',owner:counselor.$id,status:'Completed',dueAt:'2030-01-01T00:00:00Z',title:'Done',version:1},{$id:'future-task',leadId:'mine',owner:counselor.$id,status:'Open',dueAt:'2040-01-01T00:00:00Z',title:'Future',version:1}])dependencies.tasks.set(row.$id,row);const page=await service.overdueDigestPreview(counselor,1,'2035-01-01T00:00:00Z');assert.deepEqual(page.items.map(item=>item.id),['mine-task']);assert.equal(JSON.stringify(page).includes('Private'),false);
 for(const change of [{teamId:'another-team'},{role:'manager'},{revocationPending:'2030-01-01T00:00:00Z'}]){
  profiles.set(counselor.$id,{...counselor,...change});
  await assert.rejects(()=>service.overdueDigestPreview(counselor,1,'2035-01-01T00:00:00Z'),errorStatus(403));
 }
 }finally{delete process.env.CRM_OVERDUE_DIGEST_ENABLED;}
});

test('overdue digest preview excludes a revoked owner of a delegated task',async()=>{
 process.env.CRM_OVERDUE_DIGEST_ENABLED='true';process.env.CRM_TASK_DELEGATION_ENABLED='true';options.strictQueue=true;
 try{const service=await vite.ssrLoadModule('/app/admin/overdue-digest.server.ts'),owner={$id:'owner',role:'counselor',active:true};profiles.set(owner.$id,owner);leads.set('lead',{$id:'lead',owner:owner.$id,stage:'New',teamId:'',version:1});dependencies.tasks.set('task',{$id:'task',leadId:'lead',owner:counselor.$id,status:'Open',dueAt:'2030-01-01T00:00:00Z',title:'Synthetic',version:1,delegatedFrom:owner.$id,delegatedTeam:'',delegatedBy:manager.$id,delegatedAt:'2029-01-01T00:00:00Z'});assert.equal((await service.overdueDigestPreview(counselor,1,'2035-01-01T00:00:00Z')).items.length,1);profiles.set(owner.$id,{...owner,revocationPending:'2030-01-01T00:00:00Z'});assert.equal((await service.overdueDigestPreview(counselor,1,'2035-01-01T00:00:00Z')).items.length,0);}finally{delete process.env.CRM_OVERDUE_DIGEST_ENABLED;delete process.env.CRM_TASK_DELEGATION_ENABLED;}
});

test('digest preference rechecks staff and retains its lock on an uncertain write',async()=>{
 process.env.CRM_OVERDUE_DIGEST_ENABLED='true';process.env.NODE_ENV='production';dependencies.locks=new Map();
 try{const service=await vite.ssrLoadModule('/app/admin/digest-preference.server.ts');profiles.set(counselor.$id,{...counselor,revocationPending:'2030-01-01T00:00:00Z'});await assert.rejects(()=>service.saveDigestPreference(counselor,'enabled'),errorStatus(403));profiles.set(counselor.$id,counselor);options.failPatch='staff';await assert.rejects(()=>service.saveDigestPreference(counselor,'enabled'),error=>error instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,1);assert.equal(profiles.get(counselor.$id).digestEmail,undefined);}finally{process.env.NODE_ENV='test';delete process.env.CRM_OVERDUE_DIGEST_ENABLED;}
});

test('staff timezone preference validates, scopes and detects stale changes',async()=>{
 process.env.CRM_STAFF_TIMEZONE_ENABLED='true';
 try{const service=await vite.ssrLoadModule('/app/admin/staff-timezone.server.ts');assert.equal((await service.staffTimezone(counselor)).timezone,'Asia/Karachi');await assert.rejects(()=>service.saveStaffTimezone(counselor,{timezone:'Not/AZone',expected:''}),errorStatus(400));assert.deepEqual(await service.saveStaffTimezone(counselor,{timezone:'Europe/London',expected:''}),{timezone:'Europe/London'});await assert.rejects(()=>service.saveStaffTimezone(counselor,{timezone:'Europe/Rome',expected:''}),errorStatus(409));assert.equal(profiles.get(manager.$id).displayTimezone,undefined);profiles.set(counselor.$id,{...profiles.get(counselor.$id),revocationPending:'2030-01-01T00:00:00Z'});await assert.rejects(()=>service.staffTimezone(counselor),errorStatus(403));}finally{delete process.env.CRM_STAFF_TIMEZONE_ENABLED;}
});

test('uncertain timezone preference writes retain the staff lock',async()=>{
 process.env.CRM_STAFF_TIMEZONE_ENABLED='true';process.env.NODE_ENV='production';dependencies.locks=new Map();
 try{const service=await vite.ssrLoadModule('/app/admin/staff-timezone.server.ts');options.failPatch='staff';await assert.rejects(()=>service.saveStaffTimezone(counselor,{timezone:'UTC',expected:''}),error=>error instanceof crm.UnconfirmedMutation);assert.equal(dependencies.locks.size,1);}finally{process.env.NODE_ENV='test';delete process.env.CRM_STAFF_TIMEZONE_ENABLED;}
});

test('expanded views fail closed on revoked access, corrupt storage and per-user capacity',async()=>{
 process.env.CRM_LEAD_VIEWS_EXTENDED_ENABLED='true';process.env.CRM_LEAD_SOURCE_DATE_FILTERS_ENABLED='true';process.env.CRM_LEAD_TEAM_FILTER_ENABLED='true';
 try{
  profiles.set(manager.$id,{...manager,role:'counselor'});await assert.rejects(()=>views.changeLeadView(manager,'save','','',{team:'team-a'}),errorStatus(403));
  profiles.set(manager.$id,{...manager,active:false});await assert.rejects(()=>views.leadViews(manager,true),errorStatus(403));profiles.set(manager.$id,manager);
  dependencies.lead_views.set('bad',{$id:'bad',staffId:manager.$id,stage:'Invalid',priority:'',filterJson:'{}'});await assert.rejects(()=>views.leadViews(manager,true),errorStatus(503));dependencies.lead_views.delete('bad');
  dependencies.lead_views.set('bad',{$id:'bad',staffId:manager.$id,stage:'',priority:'',filterJson:'{"unknown":"x"}'});await assert.rejects(()=>views.leadViews(manager,true),errorStatus(503));dependencies.lead_views.delete('bad');
  for(let i=0;i<45;i++)await views.changeLeadView(manager,'save','','',{source:`Source ${i}`});
  assert.equal((await views.leadViews(manager,true)).length,45);await views.changeLeadView(manager,'save','','',{source:'Source 0'});await assert.rejects(()=>views.changeLeadView(manager,'save','','',{source:'Source 45'}),errorStatus(400));
 }finally{delete process.env.CRM_LEAD_VIEWS_EXTENDED_ENABLED;delete process.env.CRM_LEAD_SOURCE_DATE_FILTERS_ENABLED;delete process.env.CRM_LEAD_TEAM_FILTER_ENABLED;}
});

test('personal consultation summary marks the 5000-record cap and excludes reassigned enquiries',async()=>{
 process.env.CRM_PERSONAL_CONSULTATIONS_ENABLED='true';process.env.CRM_PERSONAL_CONSULTATION_SUMMARY_ENABLED='true';options.strictQueue=true;
 try{
  leads.set('owned',{$id:'owned',owner:counselor.$id,name:'Synthetic owned'});
  for(let i=0;i<5001;i++){const id='c-'+String(i).padStart(4,'0');dependencies.consultations.set(id,{$id:id,leadId:'owned',counselor:counselor.$id,destination:i%2?'Italy':'Germany',destinationKey:i%2?'italy':'germany',heldOn:'2026-11-01'});}
  const capped=await consultations.personalConsultationSummary(counselor,new URLSearchParams(),async()=>counselor);assert.equal(capped.count,5000);assert.equal(capped.incomplete,true);assert.equal(capped.rows.reduce((n,row)=>n+row.count,0),5000);process.env.CRM_PERSONAL_CONSULTATION_SUMMARY_EXPORT_ENABLED='true';await assert.rejects(()=>consultations.exportPersonalConsultationSummary(counselor,new URLSearchParams(),async()=>counselor),errorStatus(413));delete process.env.CRM_PERSONAL_CONSULTATION_SUMMARY_EXPORT_ENABLED;
  dependencies.consultations.clear();dependencies.consultations.set('only',{$id:'only',leadId:'owned',counselor:counselor.$id,destination:'Italy',destinationKey:'italy',heldOn:'2026-11-01'});
  let checks=0;const changed=await consultations.personalConsultationSummary(counselor,new URLSearchParams(),async()=>{if(++checks===3)leads.get('owned').owner='other';return counselor;});assert.equal(changed.count,0);assert.equal(changed.incomplete,true);
 }finally{delete process.env.CRM_PERSONAL_CONSULTATIONS_ENABLED;delete process.env.CRM_PERSONAL_CONSULTATION_SUMMARY_ENABLED;}
});
test('assignment timestamps record new owners and never invent dates for unassigned enquiries',async()=>{
 process.env.CRM_ASSIGNMENT_TIMESTAMP_ENABLED='true';process.env.CRM_LEAD_CLAIM_ENABLED='true';try{const unassigned=await manual.createManualLead(manager,form());const assigned=await manual.createManualLead(counselor,form());assert.equal(unassigned.assignedAt,undefined);assert.ok(Number.isFinite(Date.parse(assigned.assignedAt)));await claimService.claimEnquiry(counselor,unassigned.$id,1);const claimed=leads.get(unassigned.$id);assert.ok(Number.isFinite(Date.parse(claimed.assignedAt)));const original=claimed.assignedAt;await crm.updateLead(manager,unassigned.$id,form({version:'2',stage:'Contacted',priority:'Normal'}),'bulk');assert.equal(leads.get(unassigned.$id).assignedAt,original);profiles.set('other',{...counselor,$id:'other'});await crm.updateLead(manager,unassigned.$id,form({version:'3',owner:'other',reason:'Synthetic reassignment'}),'bulk');assert.equal(leads.get(unassigned.$id).owner,'other');assert.ok(Number.isFinite(Date.parse(leads.get(unassigned.$id).assignedAt)));await crm.updateLead(manager,unassigned.$id,form({version:'4',owner:'',reason:'Synthetic unassignment'}),'bulk');assert.equal(leads.get(unassigned.$id).owner,'');assert.equal(leads.get(unassigned.$id).assignedAt,'');}finally{delete process.env.CRM_ASSIGNMENT_TIMESTAMP_ENABLED;delete process.env.CRM_LEAD_CLAIM_ENABLED;}
});
test('disabled timestamp writers clear a previous date when ownership changes',async()=>{
 process.env.CRM_ASSIGNMENT_TIMESTAMP_ENABLED='true';const assigned=await manual.createManualLead(counselor,form());assert.ok(assigned.assignedAt);delete process.env.CRM_ASSIGNMENT_TIMESTAMP_ENABLED;profiles.set('other',{...counselor,$id:'other'});await crm.updateLead(manager,assigned.$id,form({version:'1',owner:'other',reason:'Synthetic reassignment'}),'bulk');assert.equal(leads.get(assigned.$id).assignedAt,'');process.env.CRM_LEAD_CLAIM_ENABLED='true';leads.set('stale-claim',{$id:'stale-claim',owner:'',assignedAt:'2030-01-01T00:00:00Z',stage:'New',version:1,service:'Education'});try{await claimService.claimEnquiry(counselor,'stale-claim',1);assert.equal(leads.get('stale-claim').assignedAt,'');}finally{delete process.env.CRM_LEAD_CLAIM_ENABLED;}
});
test('routed and bulk assignments record timestamps through shared owner updates',async()=>{
 process.env.CRM_ASSIGNMENT_TIMESTAMP_ENABLED='true';try{await routing.saveRoutingSettings(manager,form({counselor:counselor.$id,capacity:'5',availability:'available'}));const routed=await manual.createManualLead(manager,form()),batched=await manual.createManualLead(manager,form({submissionId:'d21265d0-363f-4a4c-b777-000000000099'}));await routing.routeEnquiry(manager,routed.$id,form({version:'1',reason:'Synthetic routing'}));assert.equal(leads.get(routed.$id).owner,counselor.$id);assert.ok(Number.isFinite(Date.parse(leads.get(routed.$id).assignedAt)));const result=await bulk.bulkUpdateLeads(manager,form({selected:batched.$id+':1',bulkOwner:counselor.$id,reason:'Synthetic bulk assignment'}));assert.equal(result[0].status,'saved');assert.equal(leads.get(batched.$id).owner,counselor.$id);assert.ok(Number.isFinite(Date.parse(leads.get(batched.$id).assignedAt)));}finally{delete process.env.CRM_ASSIGNMENT_TIMESTAMP_ENABLED;}
});

test('duplicate stage decision enforces the retained enquiry next-action policy',async()=>{
 process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED='true';process.env.CRM_DUPLICATE_STAGE_REVIEW_ENABLED='true';process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';options.strictQueue=true;
 try{
  const base={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,owner:counselor.$id,priority:'Normal'};
  leads.set('source',{...base,$id:'source',stage:'Contacted'});leads.set('retained',{...base,$id:'retained',stage:'New'});
  const fields=form({retainedEnquiry:'retained',stageChoice:'source',reason:'Synthetic review',version:'1',targetVersion:'1'});
  await assert.rejects(()=>crm.reconcileDuplicateStage(manager,'source',fields),errorStatus(400));assert.equal(leads.get('retained').stage,'New');assert.equal(activities.size,0);
  dependencies.tasks.set('retained-task',{$id:'retained-task',leadId:'retained',owner:counselor.$id,status:'Open',dueAt:'2099-01-01T10:00:00Z',version:1});
  await crm.reconcileDuplicateStage(manager,'source',fields);assert.equal(leads.get('retained').stage,'Contacted');assert.equal(leads.get('source').stage,'Contacted');
 }finally{delete process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED;delete process.env.CRM_DUPLICATE_STAGE_REVIEW_ENABLED;delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;}
});

test('duplicate stage decision and ordinary edits reject stale work in either lock order',async()=>{
 process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED='true';process.env.CRM_DUPLICATE_STAGE_REVIEW_ENABLED='true';
 try {for(const first of ['reconcile','edit']){
  const base={contactGroup:'synthetic-group',service:'Education',country:'Italy',version:1,owner:counselor.$id,priority:'Normal',nextFollowUp:''};
  leads=new Map([['source',{...base,$id:'source',stage:'Contacted'}],['retained',{...base,$id:'retained',stage:'New'}]]);activities=new Map();options={};
  const fields=form({retainedEnquiry:'retained',stageChoice:'source',reason:'Synthetic review',version:'1',targetVersion:'1'}),editFields=form({stage:'New',priority:'High',nextFollowUp:'',version:'1'});
  let release,entered;const wait=new Promise(resolve=>release=resolve),hit=new Promise(resolve=>entered=resolve);options.pause={collection:'leads',method:'PATCH',enter:entered,wait};
  const reconcile=()=>crm.reconcileDuplicateStage(manager,'source',fields),edit=()=>crm.updateLead(counselor,'retained',editFields);const initial=first==='reconcile'?reconcile():edit();await hit;const concurrent=first==='reconcile'?edit():reconcile();await new Promise(resolve=>setImmediate(resolve));release();
  const results=await Promise.allSettled([initial,concurrent]);assert.equal(results[0].status,'fulfilled');assert.equal(results[1].status,'rejected');assert.equal(results[1].reason.status,409);assert.equal(leads.get('retained').version,2);assert.equal(leads.get('retained').stage,first==='reconcile'?'Contacted':'New');
 }}finally{delete process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED;delete process.env.CRM_DUPLICATE_STAGE_REVIEW_ENABLED;}
});

test('server follow-up windows filter before pagination and retain staff scope',async()=>{
 process.env.CRM_TASK_DUE_FILTER_ENABLED='true';options.strictQueue=true;
 try{
  const {parseTaskDueFilter}=await vite.ssrLoadModule('/app/admin/task-due-filter.ts');const now=Date.parse('2030-01-02T12:00:00.000Z');
  const overdue=parseTaskDueFilter('overdue',null,1,now),upcoming=parseTaskDueFilter('next-day',null,1,now);
  assert.equal(overdue.asOf,'2030-01-02T12:00:00.000Z');assert.deepEqual(parseTaskDueFilter('next-day',upcoming.asOf,2,now),upcoming);
  assert.throws(()=>parseTaskDueFilter('next-day',null,2,now),errorStatus(400));assert.throws(()=>parseTaskDueFilter('next-day','2029-12-01T00:00:00.000Z',2,now),errorStatus(400));assert.throws(()=>parseTaskDueFilter('bad',null,1,now),errorStatus(400));
  leads.set('owned',{$id:'owned',owner:counselor.$id,stage:'New'});leads.set('foreign',{$id:'foreign',owner:'other',stage:'New'});
  for(let i=0;i<30;i++)dependencies.tasks.set(`overdue-${i}`,{$id:`overdue-${i}`,leadId:'owned',owner:counselor.$id,status:'Open',dueAt:'2030-01-01T12:00:00.000Z'});
  dependencies.tasks.set('upcoming',{$id:'upcoming',leadId:'owned',owner:counselor.$id,status:'Open',dueAt:'2030-01-02T13:00:00.000Z'});
  dependencies.tasks.set('foreign',{$id:'foreign',leadId:'foreign',owner:'other',status:'Open',dueAt:'2030-01-02T13:00:00.000Z'});
  const page=await crm.taskPage(counselor,1,25,upcoming);assert.deepEqual(page.records.map(task=>task.$id),['upcoming']);assert.equal(page.hasMore,false);
  const first=await crm.taskPage(counselor,1,25,overdue);assert.equal(first.records.length,25);assert.equal(first.hasMore,true);assert.equal((await crm.taskPage(counselor,2,25,overdue)).records.length,5);
  delete process.env.CRM_TASK_DUE_FILTER_ENABLED;assert.throws(()=>parseTaskDueFilter('overdue',null,1,now),errorStatus(404));
 }finally{delete process.env.CRM_TASK_DUE_FILTER_ENABLED;}
});

test('follow-up classification filters apply before paging and include legacy defaults',async()=>{
 process.env.CRM_TASK_DETAILS_ENABLED='true';process.env.CRM_TASK_CLASSIFICATION_FILTER_ENABLED='true';options.strictQueue=true;
 try{
  const {parseTaskClassification}=await vite.ssrLoadModule('/app/admin/task-due-filter.ts');const selected=parseTaskClassification('General','Normal');
  leads.set('owned',{$id:'owned',owner:counselor.$id,stage:'New'});leads.set('foreign',{$id:'foreign',owner:'other',stage:'New'});
  const base={leadId:'owned',owner:counselor.$id,status:'Open',dueAt:'2030-01-01T00:00:00.000Z'};
  for(let i=0;i<30;i++)dependencies.tasks.set(`call-${i}`,{$id:`call-${i}`,...base,taskType:'Call',taskPriority:'High'});
  dependencies.tasks.set('legacy',{$id:'legacy',...base});dependencies.tasks.set('explicit',{$id:'explicit',...base,taskType:'General',taskPriority:'Normal'});dependencies.tasks.set('foreign',{$id:'foreign',...base,leadId:'foreign',owner:'other'});
  const page=await crm.taskPage(counselor,1,25,undefined,selected);assert.deepEqual(page.records.map(task=>task.$id).sort(),['explicit','legacy']);assert.equal(page.hasMore,false);
  dependencies.tasks.set('later',{$id:'later',...base,dueAt:'2030-02-01T00:00:00.000Z'});const combined=await crm.taskPage(counselor,1,25,{filter:'overdue',asOf:'2030-01-02T00:00:00.000Z'},selected);assert.deepEqual(combined.records.map(task=>task.$id).sort(),['explicit','legacy']);
  assert.throws(()=>parseTaskClassification('unsupported',''),errorStatus(400));delete process.env.CRM_TASK_CLASSIFICATION_FILTER_ENABLED;assert.throws(()=>parseTaskClassification('Call',''),errorStatus(404));
 }finally{delete process.env.CRM_TASK_DETAILS_ENABLED;delete process.env.CRM_TASK_CLASSIFICATION_FILTER_ENABLED;}
});

test('manager follow-up owner filter applies before paging and cannot expand counselor scope',async()=>{
 const {parseTaskOwner}=await vite.ssrLoadModule('/app/admin/task-due-filter.ts');assert.throws(()=>parseTaskOwner(manager,'other'),errorStatus(404));process.env.CRM_TASK_OWNER_FILTER_ENABLED='true';options.strictQueue=true;
 try{
  assert.throws(()=>parseTaskOwner(counselor,'other'),errorStatus(403));assert.throws(()=>parseTaskOwner(manager,'bad/id'),errorStatus(400));assert.equal(parseTaskOwner(manager,'-'),'-');
  const base={leadId:'synthetic-lead',status:'Open',dueAt:'2030-01-01T00:00:00.000Z'};for(let n=0;n<30;n++)dependencies.tasks.set(`other-${n}`,{$id:`other-${n}`,...base,owner:'other'});
  dependencies.tasks.set('selected',{$id:'selected',...base,owner:counselor.$id});dependencies.tasks.set('unassigned',{$id:'unassigned',...base,owner:''});dependencies.tasks.set('unassigned-null',{$id:'unassigned-null',...base,owner:null});
  const selected=await crm.taskPage(manager,1,25,undefined,undefined,counselor.$id);assert.deepEqual(selected.records.map(task=>task.$id),['selected']);assert.equal(selected.hasMore,false);
  assert.deepEqual((await crm.taskPage(manager,1,25,undefined,undefined,'-')).records.map(task=>task.$id).sort(),['unassigned','unassigned-null']);assert.throws(()=>crm.taskPage(counselor,1,25,undefined,undefined,'other'),errorStatus(403));
  profiles.set(manager.$id,{...manager,role:'counselor'});await assert.rejects(()=>crm.taskPage(manager,1,25,undefined,undefined,'other'),errorStatus(403));profiles.set(manager.$id,{...manager,revocationPending:'pending'});await assert.rejects(()=>crm.taskPage(manager,1,25,undefined,undefined,'other'),errorStatus(403));
 }finally{delete process.env.CRM_TASK_OWNER_FILTER_ENABLED;}
});

test('follow-up owner directory pages active and inactive staff only for current global management',async()=>{
 const {followUpOwners}=await vite.ssrLoadModule('/app/admin/follow-up-owners.server.ts');await assert.rejects(()=>followUpOwners(manager),errorStatus(404));process.env.CRM_TASK_OWNER_FILTER_ENABLED='true';options.strictQueue=true;
 try{
  profiles.set(manager.$id,{...manager,name:'Synthetic manager'});profiles.set(counselor.$id,{...counselor,name:'Synthetic counselor'});
  for(let i=0;i<105;i++){const id=`staff-${String(i).padStart(3,'0')}`;profiles.set(id,{$id:id,name:`Synthetic ${i}`,role:'counselor',active:i!==104});}
  await assert.rejects(()=>followUpOwners(counselor),errorStatus(403));await assert.rejects(()=>followUpOwners(manager,'bad/id'),errorStatus(400));
  const first=await followUpOwners(manager);assert.equal(first.people.length,50);assert.ok(first.next);const second=await followUpOwners(manager,first.next);assert.equal(second.people.length,50);const last=await followUpOwners(manager,second.next);assert.ok(last.people.some(person=>person.id==='staff-104'&&!person.active));assert.equal(last.next,'');assert.ok([...first.people,...second.people,...last.people].every(person=>Object.keys(person).sort().join(',')==='active,id,name'));
  profiles.set(manager.$id,{...manager,active:false});await assert.rejects(()=>followUpOwners(manager),errorStatus(403));
 }finally{delete process.env.CRM_TASK_OWNER_FILTER_ENABLED;}
});

test('manual enquiry fields require explicit opt-in, resolve before preview and recheck on handoff',async()=>{
 const service=await vite.ssrLoadModule('/app/admin/message-templates.server.ts');
 const input={title:'Draft',channel:'email',body:'For {{name}} · {{country}}\n{{service}}',active:true,version:0,reason:'Synthetic'};
 const choice={templateId:'one',templateVersion:2,leadVersion:1,preferencesVersion:0};
 process.env.CRM_MESSAGE_TEMPLATES_ENABLED='true';
 process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED='true';
 const lead={$id:'lead',owner:counselor.$id,stage:'New',version:1,name:'Sample & demo',country:'Example destination',email:'synthetic@example.invalid'};
 leads.set('lead',lead);
 const first=async()=>(await service.messageTemplatesForLead(counselor,'lead')).templates[0];
 const prepare=()=>service.prepareMessageHandoff(counselor,'lead',choice);
 try {
  await assert.rejects(()=>service.saveMessageTemplate(manager,'one',{...input,usesFields:true}),errorStatus(400));
  await service.saveMessageTemplate(manager,'one',input);
  process.env.CRM_MESSAGE_FIELDS_ENABLED='true';
  assert.equal((await first()).body,input.body);
  await assert.rejects(()=>service.saveMessageTemplate(manager,'one',{...input,version:1,usesFields:true,body:'{{phone}}'}),errorStatus(400));
  await service.saveMessageTemplate(manager,'one',{...input,version:1,usesFields:true});
  assert.equal((await first()).body,'');assert.match((await first()).issue,/Service/);
  await assert.rejects(prepare,errorStatus(409));
  await assert.rejects(()=>service.saveMessageTemplate(manager,'one',{...input,version:2}),errorStatus(409));
  leads.set('lead',{...lead,service:'Sample service'});
  const resolved=await first();
  assert.equal(resolved.body,'For Sample & demo · Example destination\nSample service');
  const prepared=await prepare();
  assert.equal(new URL(prepared.url).searchParams.get('body'),resolved.body);
  leads.set('lead',{...lead,version:2});
  await assert.rejects(prepare,errorStatus(409));
  delete process.env.CRM_MESSAGE_FIELDS_ENABLED;
  assert.match((await first()).issue,/disabled/);
  process.env.CRM_MESSAGE_FIELDS_ENABLED='true';
  await service.saveMessageTemplate(manager,'one',{...input,version:2,usesFields:false});
  assert.equal((await first()).body,input.body);
 }finally{
  delete process.env.CRM_MESSAGE_TEMPLATES_ENABLED;
  delete process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED;
  delete process.env.CRM_MESSAGE_FIELDS_ENABLED;
 }
});

test('reviewed batches honour page membership and do not rewrite legacy conversion status',async()=>{
 const first=await manual.createManualLead(manager,form());
 const second=await manual.createManualLead(manager,form({submissionId:'d21265d0-363f-4a4c-b777-0e67b36930dc'}));
 leads.set(first.$id,{...first,stage:'converted'});
 const {mobileLeadQuery}=await vite.ssrLoadModule('/app/admin/lead-page.server.ts');
 const view=mobileLeadQuery(manager,{page:1,q:'ref:'+first.$id},true);
 const fields=new FormData();
 fields.set('bulkPriority','Urgent');
 fields.set('bulkStage','Converted');
 for(const item of [second,first])fields.append('selected',item.$id+':1');
 const result=await bulk.bulkUpdateLeads(manager,fields,{refresh:async()=>manager,view});
 assert.deepEqual(result.map(row=>row.status),['skipped','saved']);
 assert.equal(leads.get(first.$id).stage,'converted');
 assert.equal(leads.get(first.$id).priority,'Urgent');
 assert.equal(leads.get(second.$id).version,1);
 assert.equal((await bulk.bulkUpdateLeads(manager,fields,{refresh:async()=>manager,view}))[1].status,'skipped');
 for(const invalid of [{page:-1},{page:1.2},{page:10001},{page:1,other:true},{page:1,owner:1},{page:1,q:'ab'},{page:1,priority:'Unknown'}]){
  assert.throws(()=>mobileLeadQuery(manager,{q:'',...invalid},true),errorStatus(400));
 }
 assert.throws(()=>mobileLeadQuery(counselor,{q:'',owner:'-',page:1},true),errorStatus(403));
});

test('unconfirmed batch mutation halts later enquiries, no remaining lead writes',async()=>{
 const first=await manual.createManualLead(manager,form());
 const second=await manual.createManualLead(manager,form({submissionId:'d21265d0-363f-4a4c-b777-0e67b36930dc'}));
 options.failPatch='leads';
 options.failPatchId=first.$id;
 const fields=new FormData();
 fields.set('bulkPriority','Urgent');
 for(const item of [first,second])fields.append('selected',item.$id+':1');
 const result=await bulk.bulkUpdateLeads(manager,fields,{refresh:async()=>manager});
 assert.deepEqual(result.map(row=>row.status),['review','not-attempted']);
 assert.equal(leads.get(second.$id).version,1);
});

test("selected follow-ups respect current filters, ownership, appointment date and write identity",async()=>{
 process.env.CRM_BULK_FOLLOW_UPS_ENABLED='true';
 process.env.CRM_TASK_REMINDER_OFFSETS_ENABLED='true';
 const view={page:1,search:'',priority:'High',stage:'New',owner:'',source:'',service:'',destination:'',receivedFrom:'',receivedThrough:'',team:'',tag:'',intake:'',permission:''};
 const input={batchId:token,dueAt:'2031-06-04T14:30:00+05:00',title:'Review deadlines',reminderOffsets:'0,60',
   entries:[{id:'one',leadVersion:1},{id:'other',leadVersion:1}]};
 try{
  const first={$id:'one',owner:counselor.$id,stage:'New',priority:'High',version:1,nextFollowUp:'2030-01-01T10:00:00Z'};
  leads.set('one',first);
  leads.set('other',{...first,$id:'other',priority:'Normal'});
  for(const override of [{dueAt:'2031-02-29T09:00Z'},{dueAt:'2031-06-04T24:00Z'},{dueAt:'2031-06-04T11:30'},{reminderOffsets:'60'},{reminderOffsets:'0,60,60'},{entries:[input.entries[0],input.entries[0]]}])
   await assert.rejects(()=>bulkFollowUps.bulkCreateFollowUps(manager,{...input,...override},undefined,view),errorStatus(400));
  assert.equal(dependencies.tasks.size,0);
  const run=(change={})=>bulkFollowUps.bulkCreateFollowUps(manager,{...input,...change},undefined,view);
  for(let attempt=0;attempt<2;attempt++)assert.deepEqual((await run()).results.map(row=>row.status),['saved','conflict']);
  assert.equal((await run({reminderOffsets:'0,1440'})).results[0].status,'conflict');
  assert.equal(dependencies.tasks.size,1);
  const task=[...dependencies.tasks.values()][0];
  assert.equal(task.owner,counselor.$id);
  assert.equal(task.reminderOffsets,'0,60');
  assert.equal(task.dueAt,'2031-06-04T09:30:00.000Z');
  assert.equal(leads.get('one').nextFollowUp,'2030-01-01T10:00:00Z');
  leads.set('one',{...first,version:2});
  assert.deepEqual((await run()).results.map(row=>row.status),['conflict','conflict']);
  delete process.env.CRM_TASK_REMINDER_OFFSETS_ENABLED;
  await assert.rejects(run,errorStatus(400));
 }finally{delete process.env.CRM_BULK_FOLLOW_UPS_ENABLED;delete process.env.CRM_TASK_REMINDER_OFFSETS_ENABLED;}
});

test("follow-up scheduling rechecks both intake and assignment after reading the page",async()=>{
 const flags=['CRM_BULK_FOLLOW_UPS_ENABLED','CRM_EDUCATION_PROFILE_ENABLED','CRM_INTAKE_FILTER_ENABLED'];
 for(const key of flags)process.env[key]='true';
 try{
  dependencies.education_profiles=new Map([['one',{$id:'one',leadId:'one',intake:'Autumn',version:1}]]);
  const lead={$id:'one',owner:counselor.$id,stage:'New',priority:'Normal',version:1};
  leads.set('one',lead);
  const view={page:1,search:'',priority:'',stage:'',owner:'',source:'',service:'',destination:'',receivedFrom:'',receivedThrough:'',team:'',tag:'',intake:'Autumn',permission:''};
  const input={batchId:token,dueAt:'2031-04-18T09:30:00Z',title:'Check dates',entries:[{id:'one',leadVersion:1}]};
  let calls=0;
  const changed=await bulkFollowUps.bulkCreateFollowUps(manager,input,async()=>{
    calls++; dependencies.education_profiles.get('one').intake='Spring';return manager;
  },view);
  assert.equal(calls,1);
  assert.equal(changed.results[0].status,'conflict');
  const reassigned=await bulkFollowUps.bulkCreateFollowUps(manager,input,async()=>{
    leads.set('one',{...lead,owner:manager.$id});return manager;
  },{...view,intake:''});
  assert.equal(reassigned.results[0].status,'conflict');
  assert.equal(dependencies.tasks.size,0);
 }finally{for(const key of flags)delete process.env[key];}
});

test("task date projection is bounded, scoped by actual owner, and never replaces the enquiry reminder",async()=>{
 const {withOpenTasks}=await vite.ssrLoadModule('/app/admin/lead-task-dates.server.ts');
 const page={total:3,documents:[{$id:'one',owner:counselor.$id,stage:'New',nextFollowUp:'2030-09-04T09:00:00Z'},{$id:'other',owner:manager.$id,stage:'New'},{$id:'last',owner:counselor.$id,stage:'New'}]};
 const task={leadId:'one',owner:counselor.$id,status:'Open',title:'Hidden from lists',version:1,dueAt:'2031-04-18T09:30:00Z'};
 for(const [id,fields] of [['a',{}],['b',{dueAt:'2031-04-16T08:30:00Z'}],['c',{leadId:'other',owner:manager.$id}],['d',{dueAt:'2031-01-01T00:00Z',status:'Completed'}],['e',{owner:manager.$id,dueAt:'2029-01-01T00:00Z'}]])
   dependencies.tasks.set(id,{...task,...fields,$id:id});
 const own=(await withOpenTasks(counselor,page)).documents;
 assert.equal(own[0].openTaskDueAt,'2031-04-16T08:30:00Z');
 assert.equal(own[0].nextFollowUp,'2030-09-04T09:00:00Z');
 assert.ok(!('title' in own[0])&&!('checkTasks' in own[0])&&!('openTaskDueAt' in own[1]));
 const all=(await withOpenTasks(manager,page)).documents;
 assert.equal(all[0].checkTasks,true);
 assert.equal(all[1].openTaskDueAt,task.dueAt);
 assert.equal((await withOpenTasks({...manager,managerScope:'team',teamId:'alpha'},page)),page);
 for(let i=0;i<110;i++)dependencies.tasks.set('x'+i,{...task,$id:'x'+i});
 assert.equal((await withOpenTasks(manager,page)).documents[2].checkTasks,true);
 assert.ok(queries.some(row=>row.method==='limit'&&row.values[0]===100));
});

test("task enquiry labels use only authorised current assignments and one bounded parent lookup",async()=>{
 const {taskEnquiries}=await vite.ssrLoadModule('/app/admin/task-enquiries.server.ts');
 const base={owner:counselor.$id,stage:'New',name:'Training enquiry',teamId:'alpha'};
 leads.set('one',{...base,$id:'one'});
 leads.set('other',{...base,$id:'other',owner:manager.$id});
 const task={$id:'first',status:'Open',leadId:'one',owner:counselor.$id};
 const batch=[task,{...task,$id:'second'}, {...task,$id:'moved',leadId:'other'}, {...task,$id:'unavailable',leadId:'unknown'},
  {...task,$id:'stale',owner:manager.$id},{...task,$id:'different',leadId:'other',owner:manager.$id}];
 const permitted={leadName:base.name,leadReference:'one'};
 assert.deepEqual(await taskEnquiries(counselor,batch),{first:permitted,second:permitted});
 assert.deepEqual(queries.find(q=>q.method==='equal').values,['one','other','unknown']);
 assert.equal(queries.find(q=>q.method==='limit').values[0],3);
 assert.deepEqual(queries.find(q=>q.method==='select').values,['$id','name','owner','stage']);
 assert.deepEqual(await taskEnquiries(manager,batch),{first:permitted,second:permitted,different:{...permitted,leadReference:'other'}});
 for(const account of [{...manager,managerScope:'team',teamId:'alpha'},{...manager,active:false},{...counselor,revocationPending:'now'}])
  assert.deepEqual(await taskEnquiries(account,batch),{});
 assert.deepEqual(await taskEnquiries(manager,Array.from({length:26},(_,i)=>({...task,leadId:'parent-'+i}))),{});
 process.env.CRM_TASK_DELEGATION_ENABLED='true';
 try{
   const delegated={...task,leadId:'other',delegatedFrom:manager.$id,delegatedTeam:'alpha',delegatedBy:manager.$id,delegatedAt:'2030-06-01T10:00Z'};
   assert.deepEqual(await taskEnquiries(counselor,[delegated]),{});
   assert.deepEqual(await taskEnquiries(manager,[delegated]),{first:{...permitted,leadReference:'other'}});
   assert.deepEqual(await taskEnquiries(manager,[{...delegated,delegatedTeam:'former'}]),{});
 }finally{delete process.env.CRM_TASK_DELEGATION_ENABLED;}
});

test('named private views retain their original filter keys across retries, conflicts and rollback',async()=>{
 const flags=['CRM_LEAD_VIEW_NAMES_ENABLED','CRM_LEAD_VIEWS_EXTENDED_ENABLED','CRM_LEAD_SERVICE_DESTINATION_FILTERS_ENABLED'];
 const filters={service:'Education',destination:'Italy'};
 const change=(operation,edit,actor=manager)=>views.changeLeadView(actor,operation,'New','',filters,edit);
 try{
   process.env.CRM_LEAD_VIEWS_EXTENDED_ENABLED='true';
   process.env.CRM_LEAD_SERVICE_DESTINATION_FILTERS_ENABLED='true';
   await assert.rejects(change('save',{name:'My queue'}),errorStatus(404));
   await change('save');
   let [plain]=await views.leadViews(manager,true);
   assert.equal(plain.name,'');
   process.env.CRM_LEAD_VIEW_NAMES_ENABLED='true';
   for(const name of ['',true,'\n','a'.repeat(65),'training@example.invalid','0123 456 789','a\u202eb'])
     await assert.rejects(change('rename',{revision:plain.revision,name}),errorStatus(400));
   await assert.rejects(change('rename',{name:'Queue'}),errorStatus(400));
   await assert.rejects(change('save',{name:'New queue'}),errorStatus(409));
   const request={revision:plain.revision,name:'   Italy    intake   '};
   await change('rename',request);
   await change('rename',request);
   const [named]=await views.leadViews(manager,true);
   assert.equal(named.$id,plain.$id);
   assert.equal(named.name,'Italy intake');
   assert.notEqual(named.revision,plain.revision);
   assert.deepEqual(named.filters,filters);
   assert.ok(!('filterJson'in named)&&!('staffId'in named));
   await assert.rejects(change('rename',{...request,name:'Divergent'}),errorStatus(409));
   await assert.rejects(change('remove',{revision:plain.revision}),errorStatus(409));
   await assert.rejects(views.resolveView(counselor,named.revision),errorStatus(409));
   await assert.rejects(views.resolveView(manager,plain.revision),errorStatus(409));
   await assert.rejects(views.changeLeadView(manager,'save','Contacted','',undefined,{name:'ITALY INTAKE'}),errorStatus(400));
   await change('save',{name:'Italy intake'},counselor);
   assert.equal((await views.leadViews(counselor,true)).length,1);
   delete process.env.CRM_LEAD_VIEW_NAMES_ENABLED;
   assert.equal((await views.leadViews(manager,true))[0].name,'');
   await change('save');
   process.env.CRM_LEAD_VIEW_NAMES_ENABLED='true';
   assert.equal((await views.leadViews(manager,true))[0].name,'Italy intake');
   const query=await views.viewQueryFor(manager,named.revision);
   assert.equal(query.search,'');assert.equal(query.page,1);assert.equal(query.destination,'Italy');
   assert.ok(!('name'in query)&&!('staffId'in query));
   await change('remove',{revision:named.revision});
   await change('remove',{revision:named.revision});
   assert.equal((await views.leadViews(manager,true)).length,0);
   assert.equal((await views.leadViews(counselor,true)).length,1);
 } finally{for(const flag of flags)delete process.env[flag];}
});

test('saved view owner and team labels never substitute a broader scope after reassignment or access loss',async()=>{
 const flags=['CRM_LEAD_VIEW_NAMES_ENABLED','CRM_LEAD_VIEWS_EXTENDED_ENABLED','CRM_LEAD_TEAM_FILTER_ENABLED','CRM_MOBILE_LEAD_VIEWS_EXTENDED_ENABLED','CRM_MOBILE_LEAD_TEAM_FILTER_ENABLED'];
 try{
   for(const flag of flags)process.env[flag]='true';
   profiles.set(counselor.$id,{...counselor,name:'Preview counselor'});
   dependencies.crm_teams.set('alpha',{$id:'alpha',name:'Preview team',branch:'Local',status:'active'});
   const filters={team:'alpha',owner:counselor.$id};
   await views.changeLeadView(manager,'save','New','High',filters,{name:'Team review'});
   const [row]=await views.leadViews(manager,true);
   let shown=await views.resolveView(manager,row.revision,true);
   assert.equal(shown.teamLabel,'Preview team · Local');
   assert.equal(shown.ownerLabel,'Preview counselor');
   assert.equal(shown.blocked,undefined);
   delete process.env.CRM_MOBILE_LEAD_TEAM_FILTER_ENABLED;
   await assert.rejects(views.resolveView(manager,row.revision,true),errorStatus(409));
   assert.equal((await views.resolveView(manager,row.revision,false)).ownerLabel,'Preview counselor');
   profiles.set(counselor.$id,{...counselor,active:false});
   shown=(await views.describeViews(manager,[row]))[0];
   assert.match(shown.blocked,/counselor/);
   assert.equal(shown.ownerLabel,undefined);
   await assert.rejects(views.resolveView(manager,row.revision),errorStatus(409));
   profiles.set(counselor.$id,counselor);
   dependencies.crm_teams.delete('alpha');
   await assert.rejects(views.resolveView(manager,row.revision),errorStatus(409));
   profiles.set(manager.$id,{...manager,role:'counselor'});
   await assert.rejects(views.changeLeadView(manager,'remove','New','High',filters,{revision:row.revision}),errorStatus(403));
   assert.equal(dependencies.lead_views.size,1);
   const demoted=profiles.get(manager.$id);
   const [limited]=await views.describeViews(demoted,await views.leadViews(demoted,true));
   assert.ok(limited.blocked&&!limited.ownerLabel&&!limited.teamLabel);
   await views.changeLeadView(demoted,'remove','New','High',filters,{revision:row.revision});
   assert.equal(dependencies.lead_views.size,0);
 }finally{for(const flag of flags)delete process.env[flag];}
});

test('legacy converted views keep their removal key but cannot produce a second status option',async()=>{
 process.env.CRM_LEAD_VIEW_NAMES_ENABLED='true';
 try{
   await views.changeLeadView(manager,'save','converted','');
   const [old]=await views.leadViews(manager);
   assert.equal((await views.viewQueryFor(manager,old.revision)).stage,'Converted');
   await assert.rejects(views.changeLeadView(manager,'save','Converted',''),errorStatus(409));
   await views.changeLeadView(manager,'remove',old.stage,'',undefined,{revision:old.revision});
   assert.deepEqual(await views.leadViews(manager),[]);
 }finally{delete process.env.CRM_LEAD_VIEW_NAMES_ENABLED;}
});

test('entry review uses current owner, minimal exact keys and unique matches',async()=>{
  const first=await manual.createManualLead(counselor,form({notes:'Internal note'}));
  const other=await manual.createManualLead(manager,form());
  const candidate=form({submissionId:token.slice(0,-1)+'b',phone:'0044 20 1234 5678',email:'lead@example.invalid'});
  options.strictQueue=true;
  const checked=await entryReview.reviewManualLead(counselor,candidate);
  assert.deepEqual(checked.matches.map(m=>[m.id,m.match]),[[first.$id,'both']]);
  assert.deepEqual(Object.keys(checked.matches[0]).sort(),['country','id','match','name','service','stage']);
  assert.ok(!JSON.stringify(checked).includes(other.$id));
  assert.equal(checked.assignment,'self');
  assert.equal(checked.submitted,false);
  assert.equal(checked.more,false);
  assert.equal(activities.size,2);
  const byPhone=await entryReview.reviewManualLead(manager,form({submissionId:token.slice(0,-1)+'b',email:'fixture@example.invalid'}));
  assert.equal(byPhone.matches.length,2);
  assert.ok(byPhone.matches.every(m=>m.match==='phone'));
  const byEmail=await entryReview.reviewManualLead(manager,form({submissionId:token.slice(0,-1)+'b',phone:'2025550100'}));
  assert.ok(byEmail.matches.every(m=>m.match==='email'));
  assert.equal(byEmail.matches.length,2);
  await assert.rejects(()=>entryReview.reviewManualLead({...manager,managerScope:'team',teamId:'test'},candidate),errorStatus(403));
  await assert.rejects(()=>entryReview.reviewManualLead({...manager,role:'editor'},candidate),errorStatus(403));
  await assert.rejects(()=>entryReview.reviewManualLead(manager,form({email:'a@b@example.invalid'})),errorStatus(400));
  await assert.rejects(()=>entryReview.reviewManualLead(manager,form({phone:'xx'})),errorStatus(400));
});
test('changed details, account, visible contacts and versions invalidate a review without creating any lead',async()=>{
  const input=form({submissionId:token.slice(0,-1)+'b'});
  const approved=async()=>({revision:(await entryReview.reviewManualLead(counselor,input)).revision,separate:true});
  const original=await approved();
  await assert.rejects(()=>manual.createManualLead(counselor,form({submissionId:input.get('submissionId'),notes:'Change'}),original),errorStatus(422));
  await assert.rejects(()=>manual.createManualLead(manager,input,original),errorStatus(422));
  const added=await manual.createManualLead(counselor,form());
  await assert.rejects(()=>manual.createManualLead(counselor,input,original),errorStatus(422));
  const after=await approved();
  await assert.rejects(()=>manual.createManualLead(counselor,input,{...after,separate:false}),errorStatus(422));
  leads.get(added.$id).version++;
  await assert.rejects(()=>manual.createManualLead(counselor,input,after),errorStatus(422));
  assert.equal(leads.size,1);assert.equal(activities.size,1);
  const fresh=await approved();
  const both=await Promise.all([manual.createManualLead(counselor,input,fresh),manual.createManualLead(counselor,input,fresh)]);
  assert.equal(both[0].$id,both[1].$id);
  assert.equal(leads.size,2);
  assert.ok(!leads.get(added.$id).duplicateOf);
  const done=await entryReview.reviewManualLead(counselor,input);
  assert.equal(done.submitted,true);assert.deepEqual(done.matches,[]);
  assert.equal(JSON.parse(activities.get(both[0].$id).details).separate,true);
  assert.equal((await manual.createManualLead(counselor,input,{revision:done.revision,separate:false})).$id,both[0].$id);
  assert.equal(leads.size,2);
});
test('review is bounded and denies a revocation during the contact lookup',async()=>{
  for(let i=0;i<9;i++)await manual.createManualLead(counselor,form({submissionId:token.slice(0,-1)+i}));
  const pending=await entryReview.reviewManualLead(counselor,form());
  assert.equal(pending.matches.length,6);assert.equal(pending.more,true);
  let entered,finish;
  const gate=new Promise(done=>entered=done);
  options.pause={collection:'leads',method:'GET',enter:entered,wait:new Promise(done=>finish=done)};
  const read=entryReview.reviewManualLead(counselor,form());
  await gate;profiles.get(counselor.$id)&&profiles.set(counselor.$id,{...counselor,revocationPending:true});finish();
  await assert.rejects(read,errorStatus(403));
});
test('manual study intake reaches the education profile once and replay respects later adviser edits',async()=>{
  const input=form({intake:'Autumn 2030',country:'Italy',notes:'Synthetic note'});
  await assert.rejects(()=>entryReview.reviewManualLead(counselor,input),errorStatus(409));
  process.env.CRM_EDUCATION_PROFILE_ENABLED='true';
  try{
    dependencies.education_profiles=new Map();
    await assert.rejects(()=>entryReview.reviewManualLead(counselor,form({service:'Visit Visa',intake:'Autumn'})),errorStatus(400));
    await assert.rejects(()=>entryReview.reviewManualLead(counselor,form({intake:'a'.repeat(201)})),errorStatus(400));
    const review=await entryReview.reviewManualLead(counselor,input);
    const approval={revision:review.revision,separate:false};
    options.loseAck=true;options.loseIntakeAck=true;
    const lead=await manual.createManualLead(counselor,input,approval);
    assert.equal(lead.owner,counselor.$id);
    assert.deepEqual(JSON.parse(lead.details),{notes:'Synthetic note',targetIntake:'Autumn 2030'});
    const profile=dependencies.education_profiles.get(lead.$id);
    assert.equal(profile.intake,'Autumn 2030');assert.equal(profile.targetCountries,'Italy');
    assert.equal(profile.version,1);
    profile.intake='Updated term';profile.version=2;
    await manual.createManualLead(counselor,input,approval);
    assert.equal(profile.intake,'Updated term');
    assert.equal(dependencies.education_profiles.size,1);
    assert.equal(activities.size,1);
    assert.ok(!JSON.stringify(activities.get(lead.$id)).includes('Autumn 2030'));
  }finally{delete process.env.CRM_EDUCATION_PROFILE_ENABLED;}
});
test('definite profile rejection keeps original lead and retry completes missing profile and activity with one task',async()=>{
  process.env.CRM_EDUCATION_PROFILE_ENABLED='true';process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';
  try{
    dependencies.education_profiles=new Map();
    const input=form({intake:'Autumn 2030',country:'Italy'});
    const review=await entryReview.reviewManualLead(counselor,input);
    const approval={revision:review.revision,separate:false};
    options.failEducation=true;
    await assert.rejects(()=>manual.createManualLead(counselor,input,approval),errorStatus(503));
    assert.equal(leads.size,1);assert.equal(dependencies.tasks.size,1);assert.equal(dependencies.education_profiles.size,0);
    assert.equal([...activities.values()][0].event,'Manual lead creation requested');
    options.failEducation=false;
    const row=await manual.createManualLead(counselor,input,approval);
    assert.equal(leads.size,1);assert.equal(dependencies.tasks.size,1);
    assert.equal(dependencies.education_profiles.get(row.$id).intake,'Autumn 2030');
    assert.equal(activities.get(row.$id).event,'Manual lead created');
    assert.equal(JSON.parse(activities.get(row.$id).details).initialDue,row.nextFollowUp);
  }finally{delete process.env.CRM_EDUCATION_PROFILE_ENABLED;delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;}
});

test("Espo response counts use only visible, current-version leads and exclude dates and closed work",async()=>{
  const {withFollowUpCoverage}=await vite.ssrLoadModule('/app/admin/response-coverage.server.ts');
  const {espoLeadId}=await import("../scripts/espo-lead-plan.mjs");
  const rows=[];
  function add(id,extra={},changes=[]) {
    const $id=espoLeadId('fixture',id);
    const item={$id,owner:counselor.$id,version:2,nextFollowUp:'',stage:'Interested',...extra};
    const espo={kind:'espo-lead-v1',system:'fixture',id,fingerprint:'a'.repeat(64),
      raw:{header:['id','cFollowUp1','cFollowup3'],row:[id,'Private old text','Private third text']}};
    leads.set($id,{...item,details:JSON.stringify({espo,...(changes.length?{espoUpdates:[
      {from:espo.fingerprint,fingerprint:'b'.repeat(64),mapped:{},changes},
    ]}:{})})});
    rows.push(item);
    return $id;
  }
  add('first',{},[[1,'Current answer']]);
  add('reminder',{nextFollowUp:'2030-01-01T12:00:00.000Z'});
  const task=add('open');
  for(const stage of ['Lost','Archived','Not eligible','Converted','converted','Not Interested','Disqualified'])add('stage-'+stage,{stage});
  add('archived',{duplicateOf:'other'});
  add('mine',{},[[1,''],[2,'']]);
  add('unassigned',{owner:''});
  add('another-person',{owner:manager.$id});
  leads.get(add('transferred')).owner=manager.$id;
  leads.get(add('changed')).version++;
  leads.get(add('bad')).details='invalid';
  leads.get(add('direct')).details=JSON.stringify({espo:{kind:'espo-lead-v1',system:'direct-lead-sheet-v1'}});
  rows.push({$id:'ordinary',stage:'New',owner:counselor.$id,version:1});
  dependencies.tasks.set('open',{leadId:task,owner:counselor.$id,status:'Open',dueAt:'2030-01-01T10:00:00Z'});
  const page={total:800,documents:rows};
  const result=await withFollowUpCoverage(counselor,page);
  assert.equal(result.total,800);
  assert.deepEqual(result.documents.map(row=>row.$id),rows.map(row=>row.$id));
  const hints=result.documents.map(row=>row.responses);
  assert.deepEqual(hints[0],{current:2,earlier:1,undated:true});
  for(const h of hints.slice(1,11))assert.deepEqual(h,{current:2,earlier:0,undated:false});
  assert.deepEqual(hints[11],{current:0,earlier:2,undated:false});
  assert.deepEqual(hints.slice(12),[undefined,undefined,undefined,{unavailable:true},{unavailable:true},undefined,undefined]);
  assert.doesNotMatch(JSON.stringify(result),/Private|Current answer|fingerprint|cFollow|details|espoUpdates/);
  assert.ok(!rows.some(row=>row.responses));
  for(const actor of [{...manager,managerScope:'team',teamId:'fixture'},{...manager,active:false},{...counselor,revocationPending:'yes'},{...manager,role:'publisher'}]){
    assert.equal((await withFollowUpCoverage(actor,page)).documents.some(row=>row.responses),false);
  }
  const managed=await withFollowUpCoverage(manager,page);
  assert.equal(managed.documents[12].responses.undated,false);
  assert.equal(managed.documents[13].responses.undated,true);
  assert.equal(managed.documents[14].responses,undefined);
  for(let n=0;n<110;n++)dependencies.tasks.set('many'+n,{leadId:task,owner:counselor.$id,status:'Open',dueAt:'2030-02-01T10:00:00Z'});
  const uncertain=(await withFollowUpCoverage(manager,page)).documents[0];
  assert.equal(uncertain.checkTasks,true);
  assert.equal(uncertain.responses.undated,false);
});

test('source history outages keep the lead page usable without a false no-date label or a per-row fetch',async()=>{
  const {withFollowUpCoverage}=await vite.ssrLoadModule('/app/admin/response-coverage.server.ts');
  const documents=Array.from({length:25},(_,n)=>({$id:'es'+n.toString(16).padStart(34,'0'),owner:counselor.$id,stage:'New',version:1,nextFollowUp:''}));
  const real=globalThis.fetch,reads=[];
  globalThis.fetch=async(input,options)=>{
    const url=new URL(input);
    if(!url.pathname.endsWith('/collections/leads/documents'))return real(input,options);
    const filters=url.searchParams.getAll('queries[]').map(JSON.parse);
    reads.push(filters);
    return Response.json({}, {status:503});
  };
  try {
    const result=await withFollowUpCoverage(counselor,{documents,total:200});
    assert.equal(reads.length,1);
    assert.deepEqual(reads[0].find(q=>q.attribute==='owner').values,[counselor.$id]);
    assert.equal(reads[0].find(q=>q.attribute==='$id').values.length,25);
    assert.ok(result.documents.every(row=>row.responses?.unavailable===true));
    for(const staff of [{...manager,managerScope:'team',teamId:'alpha'},{...counselor,active:false}]){
      await withFollowUpCoverage(staff,{documents,total:200});
    }
    await withFollowUpCoverage(manager,{documents:[{...documents[0],$id:'ordinary'}],total:1});
    assert.equal(reads.length,1);
  } finally {globalThis.fetch=real;}
});
