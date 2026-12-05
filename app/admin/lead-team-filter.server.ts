import {listDocuments,query} from '~/lib/appwrite.server';
import {canManage,type Staff} from './domain';
import {allow} from './crm.server';
export async function leadTeamFilterOptions(staff:Staff){if(process.env.CRM_LEAD_TEAM_FILTER_ENABLED!=='true')throw new Response('Team filtering is unavailable.',{status:404});allow(staff.active&&canManage(staff));const result=await listDocuments<{$id:string;name:string;branch:string;status:string}>('crm_teams',[query('select',undefined,['$id','name','branch','status']),query('orderAsc','$id'),query('limit',undefined,[100])]);return {teams:result.documents.map(team=>({id:team.$id,name:team.name,branch:team.branch,status:team.status})),limited:result.total>result.documents.length};}
