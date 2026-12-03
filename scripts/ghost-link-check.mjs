import {inspectGhostMedia} from './ghost-media-check.mjs';
import {createHash} from 'node:crypto';

export const linkInventoryDigest=links=>createHash('sha256').update(JSON.stringify(links)).digest('hex');

export async function inspectGhostLinks(plan,allowedHosts,dependencies={}) {
 if(!Array.isArray(plan?.links)||plan.links.length>5000)throw new Error('Invalid link inventory.');
 const eligible=new Map();let skipped=0;
 for(const [index,link] of plan.links.entries()){
  if(typeof link?.target!=='string'||link.originUnresolved!==false||link.hasQuery!==false||link.hasFragment!==false){skipped++;continue;}
  let url;try{url=new URL(link.target);}catch{skipped++;continue;}
  if(url.search||url.hash){skipped++;continue;}
  const indices=eligible.get(link.target)??[];indices.push(index);eligible.set(link.target,indices);
 }
 if(eligible.size>500)throw new Error('Too many distinct link targets.');
 const targets=[...eligible.keys()],mode=dependencies.method==='GET'?'route-get':'route',result=await inspectGhostMedia({images:targets.map(url=>({url}))},allowedHosts,{...dependencies,mode});
 return {checkedAt:result.checkedAt,method:dependencies.method==='GET'?'GET':'HEAD',inventoryDigest:linkInventoryDigest(plan.links),references:plan.links.length,uniqueChecked:targets.length,skipped,counts:result.counts,results:result.results.map(row=>({indices:eligible.get(targets[row.index]),category:row.category,status:row.status})),checksHistorical:false,checksDestination:false,publicProviderUnchanged:true};
}
