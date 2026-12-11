// A stable UTC cutoff keeps page navigation on the same time window; records can still change.
export type TaskDueFilter = 'all'|'overdue'|'next-day';
export function parseTaskDueFilter(value:string|null,anchor:string|null,page:number,now=Date.now()):{filter:TaskDueFilter;asOf:string}{
 const filter=value||'all';if(!['all','overdue','next-day'].includes(filter))throw new Response('Invalid follow-up filter.',{status:400});
 if(filter==='all'){if(anchor)throw new Response('Unexpected follow-up cutoff.',{status:400});return {filter:'all',asOf:''};}
 if(process.env.CRM_TASK_DUE_FILTER_ENABLED!=='true')throw new Response('Follow-up date filters are unavailable.',{status:404});
 if(!anchor&&page!==1)throw new Response('Reload the first follow-up page.',{status:400});
 const cutoff=anchor||new Date(now).toISOString(),time=Date.parse(cutoff);
 if(!Number.isFinite(time)||new Date(time).toISOString()!==cutoff||time>now+60000||time<now-86400000)throw new Response('The follow-up cutoff expired. Reload the first page.',{status:400});
 return {filter:filter as TaskDueFilter,asOf:cutoff};
}

import {priorities,taskTypes} from './domain';
export function parseTaskClassification(type:string|null,priority:string|null){
 const selectedType=type||'',selectedPriority=priority||'';
 if(selectedType&&!taskTypes.some(value=>value===selectedType)||selectedPriority&&!priorities.some(value=>value===selectedPriority))throw new Response('Invalid follow-up classification filter.',{status:400});
 if((selectedType||selectedPriority)&&(process.env.CRM_TASK_DETAILS_ENABLED!=='true'||process.env.CRM_TASK_CLASSIFICATION_FILTER_ENABLED!=='true'))throw new Response('Follow-up classification filters are unavailable.',{status:404});
 return {type:selectedType,priority:selectedPriority};
}

import {canManage,type Staff} from './domain';
export function parseTaskOwner(staff:Staff,value:string|null){
 const owner=value||'';if(!owner)return '';
 if(process.env.CRM_TASK_OWNER_FILTER_ENABLED!=='true')throw new Response('Follow-up owner filtering is unavailable.',{status:404});
 if(!staff.active||staff.revocationPending||!canManage(staff))throw new Response('Management access required.',{status:403});
 if(owner!=='-'&&!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(owner))throw new Response('Invalid follow-up owner.',{status:400});
 return owner;
}
