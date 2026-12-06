import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';
let nextAction, vite;
before(async()=>{vite=await createServer({configFile:false,root:fileURLToPath(new URL('../',import.meta.url)),server:{middlewareMode:true,hmr:false,ws:false},logLevel:'error'});({nextAction}=await vite.ssrLoadModule('/app/admin/next-action.ts'));});
after(async()=>{await vite.close();});
const now=Date.parse('2030-01-01T12:00:00Z');
const lead={$id:'lead',owner:'staff',stage:'New',nextFollowUp:''};
const task={$id:'task',leadId:'lead',owner:'staff',status:'Open',dueAt:'2029-12-01T00:00:00Z',version:1};
const appointment={$id:'meeting',leadId:'lead',owner:'staff',status:'Booked',startsAt:'2030-01-01T11:30:00Z',endsAt:'2030-01-01T12:30:00Z',version:1};
const exception={leadId:'lead',reason:'Awaiting decision',expiresAt:'2030-02-01T00:00:00Z',version:1};
test('next action distinguishes closed, unassigned and missing legacy enquiries',()=>{
 assert.deepEqual(nextAction({...lead,stage:'Lost'},[],[],null,now),{status:'closed'});
 assert.deepEqual(nextAction({...lead,owner:''},[],[],null,now),{status:'unassigned'});
 assert.deepEqual(nextAction({...lead,nextFollowUp:'2029-01-01T00:00:00Z'},[],[],null,now),{status:'missing'});
});
test('open assigned follow-ups and ongoing bookings count; stale or broken records do not',()=>{
 assert.equal(nextAction(lead,[task],[],null,now).kind,'follow-up');
 assert.equal(nextAction(lead,[],[appointment],null,now).kind,'appointment');
 assert.equal(nextAction(lead,[],[{...appointment,endsAt:'2030-01-01T11:59:00Z'}],null,now).status,'missing');
 assert.equal(nextAction(lead,[{...task,owner:'other'}],[],null,now).status,'needs-review');
 assert.equal(nextAction(lead,[{...task,dueAt:'bad'}],[],null,now).status,'needs-review');
 assert.equal(nextAction(lead,[],[{...appointment,endsAt:'bad'}],null,now).status,'needs-review');
 assert.equal(nextAction({...lead,nextFollowUp:'2030-01-02T00:00:00Z'},[],[],null,now).kind,'scheduled-date');
});
test('exceptions require a reason, correct lead and future expiry',()=>{
 assert.equal(nextAction(lead,[],[],exception,now).status,'exception');
 assert.equal(nextAction(lead,[],[],{...exception,expiresAt:'2029-01-01T00:00:00Z'},now).status,'missing');
 for(const change of [{reason:''},{leadId:'other'},{version:0},{expiresAt:'bad'}])assert.equal(nextAction(lead,[],[],{...exception,...change},now).status,'needs-review');
});
test('delegated tasks count only with a current complete delegation',()=>{
 const delegated={...task,owner:'other',delegatedFrom:'staff',delegatedTeam:'',delegatedBy:'manager',delegatedAt:'2029-01-01T00:00:00Z'};
 assert.equal(nextAction(lead,[delegated],[],null,now,true).status,'action');
 assert.equal(nextAction(lead,[delegated],[],null,now,false).status,'needs-review');
});
