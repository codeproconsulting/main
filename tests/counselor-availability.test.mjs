import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';

test('availability validates weekly windows and respects local daylight-saving time',async()=>{
 const root=fileURLToPath(new URL('../',import.meta.url));const vite=await createServer({configFile:false,root,resolve:{alias:{'~':root+'app'}},server:{middlewareMode:true,hmr:false,ws:false},logLevel:'error'});
 try{const {parseAvailability,availabilityContains}=await vite.ssrLoadModule('/app/admin/counselor-availability.ts');const schedule=parseAvailability({timezone:'Europe/London',windows:[{day:1,start:540,end:1020}]});assert.ok(schedule);assert.equal(availabilityContains(schedule,'2026-06-01T08:00:00Z','2026-06-01T09:00:00Z'),true);assert.equal(availabilityContains(schedule,'2026-12-07T08:00:00Z','2026-12-07T09:00:00Z'),false);assert.equal(availabilityContains(schedule,'2026-06-01T15:30:00Z','2026-06-01T16:01:00Z'),false);assert.equal(parseAvailability({timezone:'Invalid/Zone',windows:[]}),null);assert.equal(parseAvailability({timezone:'UTC',windows:[{day:1,start:500,end:600},{day:1,start:700,end:800}]}),null);assert.equal(parseAvailability({timezone:'UTC',windows:[{day:1,start:1200,end:100}]}),null);}
 finally{await vite.close();}
});

test('saving availability requires current access and expected version and audits without overwriting on conflict',async()=>{
 const root=fileURLToPath(new URL('../',import.meta.url)),oldFetch=globalThis.fetch,env={...process.env};Object.assign(process.env,{NODE_ENV:'test',APPWRITE_ENDPOINT:'http://127.0.0.1/v1',APPWRITE_PROJECT_ID:'synthetic',APPWRITE_DATABASE_ID:'synthetic',APPWRITE_API_KEY:'synthetic',CRM_COUNSELOR_AVAILABILITY_ENABLED:'true'});
 const vite=await createServer({configFile:false,root,resolve:{alias:{'~':root+'app'}},server:{middlewareMode:true,hmr:false,ws:false},logLevel:'error'});let staff={$id:'staff',role:'counselor',name:'Synthetic',active:true},audit=0;
 try{const service=await vite.ssrLoadModule('/app/admin/counselor-availability.server.ts');globalThis.fetch=async(input,options)=>{const url=new URL(input);if(url.pathname.includes('/collections/staff/documents/')){if(options.method==='PATCH'){staff={...staff,...JSON.parse(options.body).data};}return Response.json(staff);}if(url.pathname.includes('/collections/activities/documents')){if(options.method==='POST')audit++;return Response.json({$id:'event'});}throw Error('Unexpected call');};
  const input={expected:'',schedule:{timezone:'UTC',windows:[{day:1,start:540,end:1020}]}};const saved=await service.saveCounselorAvailability(staff,input);assert.equal(saved.schedule.windows.length,1);assert.equal(audit,1);await assert.rejects(()=>service.saveCounselorAvailability(staff,input),error=>error.status===409);assert.equal(audit,1);staff.active=false;await assert.rejects(()=>service.counselorAvailability(staff),error=>error.status===403);
 }finally{globalThis.fetch=oldFetch;await vite.close();for(const key of Object.keys(process.env))if(!(key in env))delete process.env[key];Object.assign(process.env,env);}
});

test('booking availability uses current enquiry access and distinguishes unset and invalid schedules',async()=>{
 const root=fileURLToPath(new URL('../',import.meta.url)),oldFetch=globalThis.fetch,env={...process.env};Object.assign(process.env,{NODE_ENV:'test',APPWRITE_ENDPOINT:'http://127.0.0.1/v1',APPWRITE_PROJECT_ID:'synthetic',APPWRITE_DATABASE_ID:'synthetic',APPWRITE_API_KEY:'synthetic',CRM_COUNSELOR_AVAILABILITY_ENABLED:'true'});
 const vite=await createServer({configFile:false,root,resolve:{alias:{'~':root+'app'}},server:{middlewareMode:true,hmr:false,ws:false},logLevel:'error'});const person={$id:'staff',role:'counselor',name:'Synthetic',active:true},lead={$id:'lead',owner:'staff',version:2};
 try{const service=await vite.ssrLoadModule('/app/admin/counselor-availability.server.ts');globalThis.fetch=async(input)=>{const url=new URL(input);if(url.pathname.includes('/collections/staff/documents/'))return Response.json(person);if(url.pathname.includes('/collections/leads/documents/'))return Response.json(lead);throw Error('Unexpected call');};
  assert.equal((await service.leadCounselorAvailability(person,'lead')).status,'unset');person.availabilitySchedule=JSON.stringify({timezone:'UTC',windows:[{day:1,start:540,end:1020}]});const result=await service.leadCounselorAvailability(person,'lead');assert.equal(result.status,'set');assert.equal(result.leadVersion,2);assert.equal(result.schedule.windows[0].start,540);person.availabilitySchedule='malformed';assert.equal((await service.leadCounselorAvailability(person,'lead')).status,'invalid');lead.owner='other';await assert.rejects(()=>service.leadCounselorAvailability(person,'lead'),error=>error.status===403);
 }finally{globalThis.fetch=oldFetch;await vite.close();for(const key of Object.keys(process.env))if(!(key in env))delete process.env[key];Object.assign(process.env,env);}
});
