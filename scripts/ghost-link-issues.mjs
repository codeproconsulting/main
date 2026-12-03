import {linkInventoryDigest} from './ghost-link-check.mjs';

export function identifyGhostLinkIssues(plan,review){
 if(!Array.isArray(plan?.links)||!Array.isArray(plan?.posts)||!Array.isArray(plan?.pages)||!Array.isArray(review?.results)||review.inventoryDigest!==linkInventoryDigest(plan.links)||review.references!==plan.links.length)throw new Error('Link review does not match this inventory.');
 const content=[...plan.posts,...plan.pages],contentIndex=new Map();
 for(const [index,item] of content.entries()){if(typeof item?.id!=='string'||contentIndex.has(item.id))throw new Error('Invalid content inventory.');contentIndex.set(item.id,index);}
 if(review.uniqueChecked!==review.results.length)throw new Error('Invalid link review count.');
 const seen=new Set(),targets=new Set(),issues=[];
 for(const result of review.results){
  if(!Array.isArray(result?.indices)||!result.indices.length||!['reachable','redirect','denied','method_unsupported','http_error','blocked','network_error'].includes(result.category)||!Number.isInteger(result.status)||result.status<0||result.status>599||(result.category==='reachable')!==(result.status>=200&&result.status<300))throw new Error('Invalid link review.');
  let target;
  for(const index of result.indices){
   if(!Number.isInteger(index)||index<0||index>=plan.links.length||seen.has(index))throw new Error('Invalid link review indices.');
   seen.add(index);const link=plan.links[index];if(typeof link?.target!=='string'||!contentIndex.has(link.contentId)||link.originUnresolved!==false||link.hasQuery!==false||link.hasFragment!==false)throw new Error('Invalid link reference.');
   if(target!==undefined&&target!==link.target)throw new Error('Mismatched link group.');target=link.target;
  }
  if(targets.has(target))throw new Error('Duplicate link group.');targets.add(target);
  if(result.category!=='reachable'){
   let path='';try{path=new URL(target).pathname;}catch{throw new Error('Invalid target.');}
   const matchingContent=content.map((item,index)=>({item,index})).filter(({item})=>typeof item.path==='string'&&item.path===path).map(({index})=>index);
   issues.push({category:result.category,status:result.status,referenceIndices:result.indices,sourceContentIndices:[...new Set(result.indices.map(index=>contentIndex.get(plan.links[index].contentId)))],exactPlannedPathContentIndices:matchingContent});
  }
 }
 if(review.skipped!==plan.links.length-seen.size)throw new Error('Incomplete link review.');
 return {inventoryDigest:review.inventoryDigest,contentCount:content.length,checkedTargets:review.results.length,checkedReferences:seen.size,skippedReferences:plan.links.length-seen.size,issues,requiresHumanVerification:true,publicProviderUnchanged:true};
}
