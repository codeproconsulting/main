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
