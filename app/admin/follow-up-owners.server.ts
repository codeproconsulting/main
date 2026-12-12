import {getDocument,listDocuments,query} from '~/lib/appwrite.server';
import {canManage,type Staff} from './domain';
import {allow,serialized,staffAccessLock} from './crm.server';
const idPattern=/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/;
export async function followUpOwners(staff:Staff,after=''){
 if(process.env.CRM_TASK_OWNER_FILTER_ENABLED!=='true')throw new Response('Follow-up owner filtering is unavailable.',{status:404});
 if(typeof after!=='string'||after&&!idPattern.test(after))throw new Response('Invalid staff page.',{status:400});
 allow(staff.active&&!staff.revocationPending&&canManage(staff));
 return serialized(staffAccessLock,async()=>{
  const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.active&&!actor.revocationPending&&canManage(actor));
  const page=await listDocuments<Pick<Staff,'name'|'active'>>('staff',[query('select',undefined,['$id','name','active']),query('orderAsc','$id'),query('limit',undefined,[50]),...(after?[query('cursorAfter',undefined,[after])]:[])]);
  if(page.documents.length>50||new Set(page.documents.map(person=>person.$id)).size!==page.documents.length||page.documents.some(person=>!idPattern.test(person.$id)||person.$id===after||typeof person.name!=='string'||typeof person.active!=='boolean'))throw new Response('Staff directory needs review.',{status:503});
  return {people:page.documents.map(person=>({id:person.$id,name:person.name,active:person.active})),next:page.documents.length===50?page.documents.at(-1)!.$id:''};
 });
}
