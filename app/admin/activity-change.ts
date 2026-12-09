export type ActivityChange = {field:'owner'|'stage'|'priority';from:string;to:string};

export function activityChanges(event:string,detail:unknown):ActivityChange[]{
 if(!['Lead updated','Lead assigned by round robin'].includes(event)||!detail||typeof detail!=='object')return [];
 const {before,after}=detail as {before?:unknown;after?:unknown};
 if(!before||!after||typeof before!=='object'||typeof after!=='object'||Array.isArray(before)||Array.isArray(after))return [];
 const previous=before as Record<string,unknown>,next=after as Record<string,unknown>,changes:ActivityChange[]=[];
 for(const field of ['owner','stage','priority'] as const){
  const from=previous[field],to=next[field];
  if(typeof from!=='string'||typeof to!=='string'||from===to||from.length>150||to.length>150||/[\u0000-\u001f\u007f]/.test(from+to))continue;
  if(field==='owner'&&(!/^(?:[a-zA-Z0-9][a-zA-Z0-9._-]{0,35})?$/.test(from)||!/^(?:[a-zA-Z0-9][a-zA-Z0-9._-]{0,35})?$/.test(to)))continue;
  if(field!=='owner'&&(!from.trim()||!to.trim()))continue;
  changes.push({field,from,to});
 }
 return changes;
}
