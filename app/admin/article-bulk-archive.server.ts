import {canPublish,type Staff} from './domain';
import {allow,UnconfirmedMutation} from './crm.server';
import {updateMobilePublication} from './content.server';

type Entry={id:string;version:number};
export async function bulkArchiveArticles(staff:Staff,entries:Entry[],refresh:()=>Promise<Staff>){
 if(process.env.CRM_ARTICLE_BULK_ARCHIVE_ENABLED!=='true')throw new Response('Bulk archive is unavailable.',{status:404});
 allow(staff.active&&canPublish(staff));
 if(!Array.isArray(entries)||entries.length<1||entries.length>20||entries.some(item=>!item||typeof item!=='object'||Array.isArray(item)||Object.keys(item).sort().join(',')!=='id,version'||typeof item.id!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(item.id)||!Number.isSafeInteger(item.version)||item.version<1)||new Set(entries.map(item=>item.id)).size!==entries.length)throw new Response('Select between 1 and 20 distinct article versions.',{status:400});
 const results:{id:string;status:'archived'|'unchanged'|'conflict'|'not-found'|'denied'|'unconfirmed'|'not-attempted';version?:number}[]=[];let stopped=false;
 for(const item of entries){if(stopped){results.push({id:item.id,status:'not-attempted'});continue;}try{const result=await updateMobilePublication(staff,item.id,{version:item.version,status:'archived',publishedAt:''},refresh);results.push({id:item.id,status:result.unchanged?'unchanged':'archived',version:result.version});}catch(error){if(error instanceof UnconfirmedMutation){results.push({id:item.id,status:'unconfirmed'});stopped=true;}else if(error instanceof Response&&error.status===409)results.push({id:item.id,status:'conflict'});else if(error instanceof Response&&error.status===404)results.push({id:item.id,status:'not-found'});else if(error instanceof Response&&[401,403].includes(error.status)){results.push({id:item.id,status:'denied'});stopped=true;}else{results.push({id:item.id,status:'unconfirmed'});stopped=true;}}}
 return {results};
}
