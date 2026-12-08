export type RoutingSpecialties={services:string[];destinations:string[];teams:string[];languages:string[]};
export const emptyRoutingSpecialties=():RoutingSpecialties=>({services:[],destinations:[],teams:[],languages:[]});
const keys=['services','destinations','teams','languages'] as const;
export function routingSpecialties(input:unknown):RoutingSpecialties{
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).sort().join(',')!=='destinations,languages,services,teams')throw new Response('Invalid counselor routing specialties.',{status:400});
 const value=input as Record<string,unknown>,result=emptyRoutingSpecialties();
 for(const key of keys){const list=value[key];if(!Array.isArray(list)||list.length>10)throw new Response('Use at most ten values per routing field.',{status:400});const seen=new Set<string>();for(const raw of list){if(typeof raw!=='string'||raw.length>100||/[\u0000-\u001f\u007f,]/.test(raw))throw new Response('Invalid counselor routing specialty.',{status:400});const text=raw.trim().replace(/\s+/g,' '),normalized=text.toLowerCase();if(!text||seen.has(normalized)||key==='teams'&&!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(text))throw new Response('Check routing values for empty, duplicate or invalid entries.',{status:400});seen.add(normalized);result[key].push(text);}}
 return result;
}
export function parseRoutingSpecialties(raw:string|undefined):RoutingSpecialties{if(!raw)return emptyRoutingSpecialties();try{return routingSpecialties(JSON.parse(raw));}catch{throw new Response('Counselor routing specialties need administrator review.',{status:503});}}
export function matchesRoutingSpecialties(rules:RoutingSpecialties,lead:{service?:string;country?:string;teamId?:string},language:string){
 const matches=(values:string[],value:string|undefined)=>!values.length||typeof value==='string'&&values.some(item=>item.toLowerCase()===value.trim().replace(/\s+/g,' ').toLowerCase());
 return matches(rules.services,lead.service)&&matches(rules.destinations,lead.country)&&(!rules.teams.length||typeof lead.teamId==='string'&&rules.teams.includes(lead.teamId))&&matches(rules.languages,language);
}
