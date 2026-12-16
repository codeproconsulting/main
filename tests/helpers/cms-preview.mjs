// Isolated local preview: in-memory synthetic data only; never connects to a real Appwrite endpoint.
import {previewAppwrite} from './preview-appwrite.mjs';
import {spawn} from 'node:child_process';
import {remindDueTasks} from '../../scripts/remind-tasks.mjs';
import {documentScanner} from './document-scanner.mjs';
const documents=process.argv.includes('--documents');
const scanner=documents?await documentScanner(bytes=>bytes.includes('SYNTHETIC-SCAN-REJECT')?'stream: Synthetic.Test FOUND\0':'stream: OK\0'):null;
const teamPreview=process.argv.includes('--team');
const reminders=process.argv.includes('--reminders');
const duplicates=process.argv.includes("--duplicates");
const teamScope=process.argv.includes("--team-scope");
const contacts=teamScope||process.argv.includes("--contacts");
const crm=contacts||teamPreview||documents||reminders||process.argv.includes('--cases')||process.argv.includes('--calendar');
const role=teamPreview?'owner':crm?'manager':'publisher',userId=`synthetic-${role}`;
const stores=Object.fromEntries(['expense_budgets','expenses','posts','revisions','activities','locks','staff','crm_teams','media','leads','lead_views','tasks','notifications','worker_health','cases','appointments','documents','consultations'].map(k=>[k,new Map()]));
stores.staff.set(userId,{$id:userId,name:teamPreview?'Synthetic Owner':crm?'Synthetic Manager':'Synthetic Publisher',role,active:true,teamId:'',$updatedAt:new Date().toISOString()});
if(crm){
 stores.leads.set('synthetic-lead',{$id:'synthetic-lead',$createdAt:new Date().toISOString(),name:'Synthetic enquiry',email:'lead@example.invalid',phone:'000',service:'Education',source:'Isolated preview',country:'',stage:'New',owner:userId,priority:'Normal',nextFollowUp:'',details:'{}',version:1});
 if(!duplicates) for(const [id,title]of [['reschedule','Review course shortlist'],['cancel','Confirm duplicate appointment'],['complete','Call to confirm documents']])stores.tasks.set(id,{$id:id,leadId:'synthetic-lead',owner:userId,title,dueAt:'2020-01-01T10:00:00.000Z',status:'Open',outcome:'',version:1});
}
if(contacts){
 const first=stores.leads.get('synthetic-lead');
 Object.assign(first,{phone:'+44 20 1234 5678',phoneKey:'442012345678',emailKey:first.email,owner:'synthetic-counselor'});
 stores.leads.set('synthetic-repeat',{...first,$id:'synthetic-repeat',name:'Synthetic repeat enquiry',country:duplicates?first.country:"Italy",owner:userId});
}
if(teamScope){
 stores.crm_teams.set('team-alpha',{$id:'team-alpha',name:'Synthetic team Alpha',status:'active'});
 stores.crm_teams.set('team-beta',{$id:'team-beta',name:'Synthetic team Beta',status:'active'});
 Object.assign(stores.staff.get(userId),{managerScope:'team',teamId:'team-alpha'});
 stores.leads.get('synthetic-lead').teamId='team-alpha';
 for(const task of stores.tasks.values())task.owner=stores.leads.get(task.leadId).owner;
 stores.leads.get('synthetic-repeat').teamId='team-beta';
 for(const [suffix,leadId] of [['inside','synthetic-lead'],['outside','synthetic-repeat']]){
  stores.cases.set('case-'+suffix,{$id:'case-'+suffix,leadId,owner:stores.leads.get(leadId).owner,kind:'Education',institution:'Synthetic application '+suffix,stage:'Shortlisted',version:1,notes:'Hidden fixture notes'});
  stores.appointments.set('appointment-'+suffix,{$id:'appointment-'+suffix,leadId,owner:stores.leads.get(leadId).owner,title:'Synthetic appointment '+suffix,status:'Booked',startsAt:'2030-01-01T10:00:00Z',endsAt:'2030-01-01T11:00:00Z',version:1,notes:'Hidden fixture notes'});
 }
 for(const [suffix,leadId] of [['inside','synthetic-lead'],['outside','synthetic-repeat']]){
  stores.consultations.set('consult-'+suffix,{$id:'consult-'+suffix,leadId,counselor:'synthetic-counselor',counselorName:'Synthetic Counselor',destination:suffix==='inside'?'Germany':'Italy',destinationKey:suffix==='inside'?'germany':'italy',heldOn:'2026-11-01',recordedBy:'hidden-reference'});
 }
 stores.documents.set('team-document',{$id:'team-document',leadId:'synthetic-lead',name:'Hidden fixture filename.pdf',fileId:'hidden-file-id',mime:'application/pdf',category:'Passport',status:'Accepted',scannedAt:'2026-11-01T00:00:00Z',reviewNotes:'Hidden fixture review'});
 stores.tasks.set('task-outside',{$id:'task-outside',leadId:'synthetic-repeat',title:'Outside synthetic follow-up',status:'Open',version:1});
}
const authUsers=new Map([[userId,{$id:userId,status:true}]]);
const authSessions=new Map();
const failRevocation=teamPreview;
if(teamPreview||contacts){
 for(const [id,name] of [['synthetic-counselor','Synthetic Counselor'],['synthetic-new','Synthetic New Staff']]){
  authUsers.set(id,{$id:id,status:true});
  if(id==='synthetic-counselor')stores.staff.set(id,{$id:id,name,role:'counselor',active:true,teamId:teamScope?'team-alpha':'',$updatedAt:new Date().toISOString()});
 }
}
const files=new Map();
if(teamScope)files.set("crm-documents/hidden-file-id",{bytes:Buffer.from("%PDF-1.4 synthetic preview"),mime:"application/pdf"});
const server=previewAppwrite({stores,authUsers,authSessions,files,projection:teamScope,userDirectory:teamPreview,failRevocation,identify(body,response,send){
   const id=body.email===`${role}@example.invalid`?userId:(teamPreview||contacts)&&body.email==='counselor@example.invalid'?'synthetic-counselor':'';
   if(!id||body.password!=='synthetic-preview-password')return send(response,401,{});
   return id;
}});
server.listen(4175,'127.0.0.1',async()=>{
 if(reminders){
  const api=async(path,method='GET',body)=>{const response=await fetch('http://127.0.0.1:4175/v1'+path,{method,headers:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});if(!response.ok)throw Object.assign(new Error('Synthetic fixture error'),{status:response.status});return response.status===204?undefined:response.json();};
  const allDocuments=async(collection,queries)=>{const search=new URLSearchParams();for(const q of queries)search.append('queries[]',q);return (await api(`/databases/preview/collections/${collection}/documents?${search}`)).documents;};
  await remindDueTasks({api,allDocuments,databaseId:'preview'});
 }

 const child=spawn(process.execPath,['scripts/start.mjs'],{stdio:'inherit',env:{...process.env,NODE_ENV:'development',HOST:'127.0.0.1',PORT:'4173',APP_SURFACE:'dashboard',DASHBOARD_URL:'http://127.0.0.1:4173',APPWRITE_ENDPOINT:'http://127.0.0.1:4175/v1',CRM_CLAMD_SOCKET:scanner?.path??'',APPWRITE_PROJECT_ID:'synthetic',APPWRITE_DATABASE_ID:'preview',APPWRITE_API_KEY:'synthetic-local-preview-key',SESSION_SECRET:'synthetic-preview-signing-secret-at-least-32-characters'}});
 console.log('Isolated CMS preview at http://127.0.0.1:4173/admin/login; synthetic in-memory API only.');
 function stop(){child.kill('SIGTERM');server.close();}process.on('SIGTERM',stop);process.on('SIGINT',stop);child.on('exit',()=>{server.close();void scanner?.close();});
});
