import test,{before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';
import {overdueTask,taskEscalationHours} from '../app/admin/reminder-policy.ts';
const manager={$id:'manager',name:'Synthetic manager',role:'manager',active:true,overdueHours:'24'};
const task={$id:'task',leadId:'lead',owner:'counselor',status:'Open',version:1,dueAt:'2030-01-01T10:00:00Z'};
const lead={$id:'lead',owner:'counselor',stage:'New'},now='2030-01-02T10:00:00Z';
const rejects=status=>error=>error instanceof Response&&error.status===status;
test('escalation policy requires current eligible management and elapsed overdue threshold',()=>{
 assert.equal(taskEscalationHours(manager),24);
 for(const changes of [{active:false},{role:'counselor'},{revocationPending:'pending'},{managerScope:'team'},{overdueHours:''},{overdueHours:'0'},{overdueHours:'721'},{overdueHours:'1.5'},{overdueHours:'Infinity'}])assert.equal(taskEscalationHours({...manager,...changes}),null);
 assert.equal(overdueTask(task,lead,now,24),true);assert.equal(overdueTask(task,lead,'2030-01-02T09:59:59Z',24),false);
 for(const changes of [{status:'Pending recurrence'},{status:'Completed'},{status:'Cancelled'},{owner:'other'},{dueAt:'invalid'},{version:0}])assert.equal(overdueTask({...task,...changes},lead,now,24),false);
 assert.equal(overdueTask(task,{...lead,stage:'Lost'},now,24),false);assert.equal(overdueTask(task,lead,now,0),false);
});
let vite,service,profiles,events,loseAck,failWrite,simulatePage;const originalFetch=globalThis.fetch,originalEnv={...process.env};
before(async()=>{
 const root=fileURLToPath(new URL('../',import.meta.url));Object.assign(process.env,{NODE_ENV:'test',APPWRITE_ENDPOINT:'http://127.0.0.1/v1',APPWRITE_PROJECT_ID:'synthetic',APPWRITE_DATABASE_ID:'synthetic',APPWRITE_API_KEY:'synthetic'});
 vite=await createServer({configFile:false,root,resolve:{alias:{'~':root+'app'}},server:{middlewareMode:true,hmr:false,ws:false},logLevel:'error'});service=await vite.ssrLoadModule('/app/admin/task-escalation.server.ts');
 globalThis.fetch=async(input,options={})=>{
  const [,collection,id]=new URL(input).pathname.match(/\/collections\/(\w+)\/documents(?:\/([^/]+))?$/)||[];
  if(collection==='activities'){events.push(JSON.parse(options.body).data);return Response.json({$id:'audit'});}
  assert.equal(collection,'staff');
  if(!id){const queries=new URL(input).searchParams.getAll('queries[]').map(JSON.parse);assert.ok(queries.some(q=>q.method==='limit'&&q.values[0]===100));assert.ok(!queries.some(q=>q.method==='select'));const after=queries.find(q=>q.method==='cursorAfter')?.values?.[0];
   assert.ok(queries.some(q=>q.method==='orderAsc'&&q.attribute==='$id'));
   const all=[...profiles.values()].sort((a,b)=>a.$id<b.$id?-1:1);
   if(simulatePage)return Response.json({documents:simulatePage(all,after)});
   return Response.json({documents:all.filter(item=>!after||item.$id>after).slice(0,100)});}
  if(options.method==='PATCH'){
   assert.deepEqual(Object.keys(JSON.parse(options.body).data),['overdueHours']);if(failWrite)throw Error('Synthetic unknown write');Object.assign(profiles.get(id),JSON.parse(options.body).data);if(loseAck)throw Error('Synthetic lost acknowledgement');
  }
  return profiles.has(id)?Response.json(profiles.get(id)):Response.json({}, {status:404});
 };
});
beforeEach(()=>{simulatePage=undefined;profiles=new Map([['manager',{...manager}],['recipient',{...manager,$id:'recipient',overdueHours:'0'}]]);events=[];loseAck=failWrite=false;});
after(async()=>{globalThis.fetch=originalFetch;await vite.close();for(const key of Object.keys(process.env))if(!(key in originalEnv))delete process.env[key];Object.assign(process.env,originalEnv);});
function form(changes={}){const data=new FormData();for(const[k,v]of Object.entries({recipient:'recipient',overdueHours:'24',expectedHours:'0',...changes}))data.set(k,v);return data;}
test('settings authorize current actor/recipient, enforce bounds and reject stale edits',async()=>{
 for(const overdueHours of ['-1','721','1.5','x',''])await assert.rejects(()=>service.saveTaskEscalation(manager,form({overdueHours})),rejects(400));
 profiles.get('manager').active=false;await assert.rejects(()=>service.saveTaskEscalation(manager,form()),rejects(403));profiles.get('manager').active=true;
 profiles.get('recipient').managerScope='team';await assert.rejects(()=>service.saveTaskEscalation(manager,form()),rejects(403));delete profiles.get('recipient').managerScope;
 await service.saveTaskEscalation(manager,form());assert.equal(profiles.get('recipient').overdueHours,'24');assert.equal(events.length,1);
 await service.saveTaskEscalation(manager,form());assert.equal(events.length,1);
 await assert.rejects(()=>service.saveTaskEscalation(manager,form({overdueHours:'48'})),rejects(409));
 await service.saveTaskEscalation(manager,form({expectedHours:'24',overdueHours:'0'}));assert.equal(profiles.get('recipient').overdueHours,'0');
});
test('settings confirm a lost acknowledgement and retain uncertainty when readback cannot confirm',async()=>{
 loseAck=true;await service.saveTaskEscalation(manager,form());assert.equal(profiles.get('recipient').overdueHours,'24');
 loseAck=false;failWrite=true;await assert.rejects(()=>service.saveTaskEscalation(manager,form({expectedHours:'24',overdueHours:'48'})),error=>error.status===503);assert.equal(profiles.get('recipient').overdueHours,'24');
});

test('settings directory reads actual thresholds and returns only eligible minimal fields',async()=>{
 profiles.set('scoped',{...manager,$id:'scoped',managerScope:'team'});profiles.set('counselor',{...manager,$id:'counselor',role:'counselor'});profiles.set('revoked',{...manager,$id:'revoked',revocationPending:'pending'});
 const rows=await service.taskEscalationSettings(manager);assert.deepEqual(rows,[{id:'manager',name:'Synthetic manager',hours:'24'},{id:'recipient',name:'Synthetic manager',hours:'0'}]);
 profiles.get('manager').active=false;await assert.rejects(()=>service.taskEscalationSettings(manager),rejects(403));
});

test('staff over the first directory page remain selectable without returning restricted profiles',async()=>{
 for(let i=0;i<210;i++){
  const id='staff'+String(i).padStart(3,'0');
  profiles.set(id,{...manager,$id:id,managerScope:i===203?'team':'global'});
 }
 const results=await service.taskEscalationSettings(manager);
 assert.equal(results.length,211);
 assert.equal(results.at(-1).id,'staff209');
 assert.equal(results.some(row=>row.id==='staff203'),false);
 assert.deepEqual(Object.keys(results.at(-1)).sort(),['hours','id','name']);
});
test('a repeated page and access revoked mid-read cannot return a partial directory',async()=>{
 for(let i=0;i<100;i++){const id='p'+i;profiles.set(id,{...manager,$id:id});}
 simulatePage=all=>all.slice(0,100);
 await assert.rejects(()=>service.taskEscalationSettings(manager),rejects(503));
 simulatePage=all=>{profiles.get('manager').active=false;return all.slice(0,100);};
 await assert.rejects(()=>service.taskEscalationSettings(manager),rejects(403));
});
