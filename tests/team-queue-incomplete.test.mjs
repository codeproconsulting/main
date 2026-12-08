import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';

test('team queue reports an incomplete page when access changes before cursor creation',async()=>{
 const root=fileURLToPath(new URL('../',import.meta.url)),originalFetch=globalThis.fetch,previous={...process.env};
 Object.assign(process.env,{NODE_ENV:'test',APPWRITE_ENDPOINT:'http://127.0.0.1/v1',APPWRITE_PROJECT_ID:'synthetic',APPWRITE_DATABASE_ID:'synthetic',APPWRITE_API_KEY:'synthetic'});
 const vite=await createServer({configFile:false,root,resolve:{alias:{'~':root+'app'}},server:{middlewareMode:true,hmr:false,ws:false},logLevel:'error'});
 try{
  const {teamQueue}=await vite.ssrLoadModule('/app/admin/team-queues.server.ts');let leadCalls=0;
  globalThis.fetch=async(input)=>{const url=new URL(input),collection=url.pathname.match(/\/collections\/(\w+)\/documents/)?.[1];
   if(collection==='crm_teams')return Response.json({$id:'team',status:'active'});
   if(collection==='leads'){leadCalls++;return Response.json(leadCalls===1?{documents:[{$id:'lead'}],total:1}:{documents:[],total:0});}
   if(collection==='tasks')return Response.json({documents:Array.from({length:26},(_,i)=>({$id:`task${String(i).padStart(2,'0')}`,leadId:'lead'})),total:26});
   throw Error('Unexpected collection');};
  const result=await teamQueue({$id:'manager',active:true,role:'manager',managerScope:'team',teamId:'team'},'tasks','');
  assert.deepEqual(result.records,[]);assert.equal(result.next,'');assert.equal(result.incomplete,true);
 }finally{globalThis.fetch=originalFetch;await vite.close();for(const key of Object.keys(process.env))if(!(key in previous))delete process.env[key];Object.assign(process.env,previous);}
});
