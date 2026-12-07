import {createHash} from 'node:crypto';import test from 'node:test';import assert from 'node:assert/strict';import {createServer} from 'vite';import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
test('intake filtering scopes before pagination and rejects unavailable, corrupt and over-limit profiles',async()=>{
 const old=global.fetch,env={...process.env};Object.assign(process.env,{NODE_ENV:'test',APPWRITE_ENDPOINT:'http://127.0.0.1/v1',APPWRITE_PROJECT_ID:'synthetic',APPWRITE_API_KEY:'synthetic',APPWRITE_DATABASE_ID:'synthetic',CRM_EDUCATION_PROFILE_ENABLED:'true',CRM_INTAKE_FILTER_ENABLED:'true',CRM_LEAD_TAG_FILTER_ENABLED:'true',CRM_LEAD_TAG_INDEX_WRITE_ENABLED:'true'});
 const vite=await createServer({configFile:false,root,resolve:{alias:{'~':root+'app'}},server:{middlewareMode:true,hmr:false,ws:false},logLevel:'error'});let actor={$id:'staff',active:true,role:'counselor'},profiles=[],leads=[],reassignOnRead=false,tagReady=true,corruptTag=false;
 const profile=(i,owner='staff')=>{const id=`lead-${String(i).padStart(4,'0')}`;profiles.push({$id:id,leadId:id,intake:'Autumn 2030',version:1});leads.push({$id:id,$createdAt:`2030-01-${String(i%28+1).padStart(2,'0')}T00:00:00Z`,name:'Synthetic',owner,teamId:owner==='staff'?'team-a':'team-b',stage:'New',priority:'Normal',version:1});};
 global.fetch=async(input)=>{const url=new URL(input),path=url.pathname,queries=url.searchParams.getAll('queries[]').map(JSON.parse);
  if(path.endsWith('/staff/documents/staff'))return Response.json(actor);
  if(path.endsWith('/lead_tag_index_progress/documents/backfill'))return Response.json({status:'scan_complete'});
  if(path.endsWith('/lead_tag_index_verification/documents/verification'))return Response.json({phase:'complete',ready:tagReady,missing:0,stale:0,orphaned:0});
  if(path.endsWith('/lead_tag_index_epoch/documents/epoch'))return Response.json({version:1});
  if(path.includes('/lead_tag_memberships/documents/')){const id=path.split('/').at(-1),lead=leads.find(row=>createHash('sha256').update(JSON.stringify([row.$id,'priority'])).digest('hex').slice(0,36)===id);if(!lead||Number(lead.$id.slice(-4))%4!==0)return Response.json({}, {status:404});return Response.json({$id:id,leadId:corruptTag?'other':lead.$id,tag:'priority',active:true});}
  if(path.includes('/education_profiles/documents/')){const row=profiles.find(p=>p.$id===path.split('/').at(-1));return row?Response.json(row):Response.json({}, {status:404});}
  if(path.endsWith('/crm_teams/documents/team-a'))return Response.json({status:'active'});
  if(path.includes('/leads/documents/')){const row=leads.find(v=>v.$id===path.split('/').at(-1));if(row&&reassignOnRead){row.owner='other';row.teamId='team-b';reassignOnRead=false;}return row?Response.json(row):Response.json({}, {status:404});}
  if(path.endsWith('/education_profiles/documents')){const cursor=queries.find(q=>q.method==='cursorAfter')?.values[0],after=cursor?profiles.findIndex(row=>row.$id===cursor)+1:0;return Response.json({documents:profiles.filter(p=>p.intake==='Autumn 2030').slice(after,after+100),total:profiles.length});}
  if(path.endsWith('/leads/documents')){const ids=queries.find(q=>q.method==='equal'&&q.attribute==='$id')?.values||[],owner=queries.find(q=>q.method==='equal'&&q.attribute==='owner')?.values,team=queries.find(q=>q.method==='equal'&&q.attribute==='teamId')?.values;const rows=leads.filter(row=>ids.includes(row.$id)&&(!owner||owner.includes(row.owner))&&(!team||team.includes(row.teamId)));return Response.json({documents:rows,total:rows.length});}
  throw Error('Unexpected synthetic request');};
 try{const {intakeLeadsFor}=await vite.ssrLoadModule('/app/admin/intake-leads.server.ts');const f={intake:'Autumn 2030',search:'',stage:'',page:1,priority:'',owner:'',service:'',destination:'',source:'',receivedFrom:'',receivedThrough:'',team:''};
  for(let i=0;i<56;i++)profile(i,i%2?'other':'staff');let result=await intakeLeadsFor(actor,f);assert.equal(result.total,28);assert.equal(result.documents.length,25);assert.ok(result.documents.every(row=>row.owner==='staff'));result=await intakeLeadsFor(actor,{...f,page:2});assert.equal(result.documents.length,3);
  result=await intakeLeadsFor(actor,{...f,tag:'Priority'});assert.equal(result.total,14);assert.ok(result.documents.every(row=>row.owner==='staff'));tagReady=false;await assert.rejects(()=>intakeLeadsFor(actor,{...f,tag:'Priority'}),e=>e instanceof Response&&e.status===503);tagReady=true;corruptTag=true;await assert.rejects(()=>intakeLeadsFor(actor,{...f,tag:'Priority'}),e=>e instanceof Response&&e.status===503);corruptTag=false;
  actor={...actor,role:'manager',managerScope:'team',teamId:'team-a'};result=await intakeLeadsFor(actor,f);assert.equal(result.total,28);assert.ok(result.documents.every(row=>row.owner==='staff'));
  reassignOnRead=true;await assert.rejects(()=>intakeLeadsFor(actor,f),e=>e instanceof Response&&e.status===409);actor={...actor,role:'counselor',managerScope:'',teamId:''};
  actor={...actor,active:false};await assert.rejects(()=>intakeLeadsFor(actor,f),e=>e instanceof Response&&e.status===403);actor={...actor,active:true};
  profiles[0].leadId='other';await assert.rejects(()=>intakeLeadsFor(actor,f),e=>e instanceof Response&&e.status===503);profiles[0].leadId=profiles[0].$id;
  for(let i=56;i<1001;i++)profile(i);await assert.rejects(()=>intakeLeadsFor(actor,f),e=>e instanceof Response&&e.status===413);
  delete process.env.CRM_INTAKE_FILTER_ENABLED;await assert.rejects(()=>intakeLeadsFor(actor,f),e=>e instanceof Response&&e.status===404);
 }finally{global.fetch=old;for(const k of Object.keys(process.env))if(!(k in env))delete process.env[k];Object.assign(process.env,env);await vite.close();}
});
