import { createHash } from "node:crypto";
import { AppwriteError, appwrite, createDocument, getDocument, listDocuments, query } from "~/lib/appwrite.server";
import { allow,serialized,staffAccessLock } from "./crm.server";
import { canManage,canUseCRM, priorities, stages, noFirstContactStage, type Staff } from "./domain";
import {savedFilters,type SavedFilters} from './lead-view-filters';
type LeadView = { $id: string; staffId: string; stage: string; priority: string; filterJson?:string };
const permissionNamespace=(staffId:string)=>'~pv'+createHash('sha256').update(staffId).digest('hex').slice(0,33);
const permissionEnabled=()=>process.env.CRM_LEAD_PERMISSION_SAVED_VIEWS_ENABLED==='true'&&process.env.CRM_LEAD_PERMISSION_FILTER_ENABLED==='true'&&process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED==='true';
const extendedEnabled=()=>process.env.CRM_LEAD_VIEWS_EXTENDED_ENABLED==='true';
function readFilters(row:LeadView):SavedFilters {if(!row.filterJson)return {};try{return savedFilters(JSON.parse(row.filterJson));}catch{throw new Response('A saved view needs administrator review.',{status:503});}}
export async function leadViews(staff: Staff,includeExtended=false,includePermission=false) {
  allow(staff.active && canUseCRM(staff));
  try {
    const { documents,total } = await listDocuments<LeadView>("lead_views", [query("equal", "staffId", [staff.$id]),query("limit", undefined, [100])]);
    if(total>100||documents.length!==total||documents.some(row=>row.staffId!==staff.$id||typeof row.stage!=='string'||typeof row.priority!=='string'||(row.stage&&row.stage!==noFirstContactStage&&!stages.some(value=>value===row.stage))||(row.priority&&!priorities.some(value=>value===row.priority))))throw new Response('Saved views need administrator review.',{status:503});
    const result=documents.flatMap(row=>{const filters=readFilters(row);if(!row.stage&&!row.priority&&!Object.keys(filters).length)throw new Response('A saved view needs administrator review.',{status:503});return Object.keys(filters).length?(includeExtended&&extendedEnabled()?[{...row,filters}]:[]):[{...row,filters:{}}];});
    if(includeExtended&&extendedEnabled()&&includePermission&&permissionEnabled()){const namespace=permissionNamespace(staff.$id),extra=await listDocuments<LeadView>('lead_views',[query('equal','staffId',[namespace]),query('limit',undefined,[100])]);if(extra.total>45||extra.documents.length!==extra.total)throw new Response('Saved views need administrator review.',{status:503});for(const row of extra.documents){const filters=readFilters(row);if(row.staffId!==namespace||!filters.permission||typeof row.stage!=='string'||typeof row.priority!=='string'||(row.stage&&row.stage!==noFirstContactStage&&!stages.some(value=>value===row.stage))||(row.priority&&!priorities.some(value=>value===row.priority)))throw new Response('Saved views need administrator review.',{status:503});result.push({...row,filters});}}
    if(includeExtended&&extendedEnabled()){const current=await getDocument<Staff>('staff',staff.$id);allow(current.$id===staff.$id&&current.active&&!current.revocationPending&&canUseCRM(current));}
    return result;
  } catch (error) {if (error instanceof AppwriteError && error.status === 404) return null;throw error;}
}
export async function changeLeadView(staff: Staff, operation: "save" | "remove", stage: string, priority: string,filterInput?:unknown) {
  allow(staff.active && canUseCRM(staff));
  const filters=savedFilters(filterInput),extended=Object.keys(filters).length>0;
  if(extended&&!extendedEnabled())throw new Response('Expanded saved views are unavailable.',{status:404});
  if ((!stage && !priority && !extended) || (stage && stage !== noFirstContactStage && !stages.some(value => value === stage)) || (priority && !priorities.some(value => value === priority))) throw new Response("Choose valid filters to save.", { status: 400 });
  if(filters.permission&&!permissionEnabled())throw new Response('Communication saved views are unavailable.',{status:404});
  if(operation==='save'&&extended){
    if((filters.owner||filters.team)&&!canManage(staff))throw new Response('Management access required.',{status:403});
    if((filters.service||filters.destination)&&process.env.CRM_LEAD_SERVICE_DESTINATION_FILTERS_ENABLED!=='true'||(filters.source||filters.receivedFrom||filters.receivedThrough)&&process.env.CRM_LEAD_SOURCE_DATE_FILTERS_ENABLED!=='true'||filters.team&&process.env.CRM_LEAD_TEAM_FILTER_ENABLED!=='true'||filters.tag&&(process.env.CRM_LEAD_TAG_FILTER_ENABLED!=='true'||process.env.CRM_LEAD_TAG_INDEX_WRITE_ENABLED!=='true')||filters.intake&&(process.env.CRM_INTAKE_FILTER_ENABLED!=='true'||process.env.CRM_EDUCATION_PROFILE_ENABLED!=='true'))throw new Response('One or more filters are unavailable.',{status:400});
  }
  const id=createHash('sha256').update(JSON.stringify(extended?['v2',staff.$id,stage,priority,filters]:[staff.$id,stage,priority])).digest('hex').slice(0,36);
  const apply=async()=>{
    if(extended){
      const current=await getDocument<Staff>('staff',staff.$id);allow(current.$id===staff.$id&&current.active&&!current.revocationPending&&canUseCRM(current));
      if(operation==='save'){if((filters.owner||filters.team)&&!canManage(current))throw new Response('Management access required.',{status:403});
       const views=await leadViews(current,true,true);if(views&&views.filter(view=>Object.keys(view.filters).length).length>=45&&!views.some(view=>view.$id===id))throw new Response('You can save up to 45 expanded views.',{status:400});}
    }
    try{if(operation==='save')await createDocument('lead_views',{staffId:filters.permission?permissionNamespace(staff.$id):staff.$id,stage,priority,...(extended?{filterJson:JSON.stringify(filters)}:{})},id);else{const database=encodeURIComponent(process.env.APPWRITE_DATABASE_ID!);await appwrite(`/databases/${database}/collections/lead_views/documents/${id}`,{method:'DELETE'});}}
    catch(error){if(error instanceof AppwriteError&&((operation==='save'&&error.status===409)||(operation==='remove'&&error.status===404)))return;throw error;}
  };
  return extended?serialized(staffAccessLock,apply):apply();
}
