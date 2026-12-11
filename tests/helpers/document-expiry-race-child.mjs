import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../',import.meta.url));
const vite=await createServer({configFile:false,root,resolve:{alias:{'~':root+'app'}},server:{middlewareMode:true,hmr:false,ws:false},logLevel:'silent'});
const documents=await vite.ssrLoadModule('/app/admin/documents.server.ts');
const versions=await vite.ssrLoadModule('/app/admin/document-versions.server.ts');
const team=await vite.ssrLoadModule('/app/admin/team.server.ts');
process.on('message',async message=>{try{if(message==='review'||message==='review2')await documents.reviewClientDocument({$id:'manager',role:'manager',managerScope:'team',teamId:'team-a',active:true},'lead','old','Needs replacement','2030-01-12','',message==='review2'?'2':'1',{expectedExpiryDay:message==='review2'?'2030-01-12':'2030-01-10'});else if(message==='replace'||message==='replace2')await versions.linkDocumentVersions({$id:'counselor',role:'counselor',active:true},'lead',{leadVersion:1,linkVersion:0,previous:'old',previousVersion:message==='replace2'?2:1,next:'new',nextVersion:1,reason:'Synthetic replacement'});else if(message==='revoke'){const form=new FormData();for(const [key,value] of Object.entries({id:'manager',name:'Synthetic',role:'manager',active:'false',teamId:'team-a',managerScope:'team',expected:''}))form.set(key,value);await team.updateStaffAccess({$id:'owner',role:'owner',active:true},form);}else throw Error('unknown');process.send?.({status:200});}catch(error){process.send?.({status:error instanceof Response?error.status:500});}});
process.send?.({ready:true});
