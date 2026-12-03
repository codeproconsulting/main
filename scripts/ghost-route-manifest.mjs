const evidenceTypes=new Set(['live-route','access-logs','operator-confirmation']);

function absoluteUrl(value) {
 if(typeof value!=='string'||value.length>2048||value.trim()!==value)return null;
 try {
  const url=new URL(value);
  if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||url.href!==value||/%(?:0[0-9a-f]|1[0-9a-f]|7f|2f|5c|2e|2d|5f|7e|3[0-9]|4[1-9a-f]|5[0-9a]|6[1-9a-f]|7[0-9a])/i.test(url.pathname))return null;
  return url.href;
 } catch {return null;}
}

export function validateGhostRoutes(plan,manifest) {
 const errors=[];
 if(!Array.isArray(plan?.posts)||!Array.isArray(plan?.pages)||!Array.isArray(manifest?.routes))return {valid:false,errors:['Invalid plan or manifest structure.'],counts:{}};
 const contents=[...plan.posts,...plan.pages],ids=new Set();
 if(contents.length===0)errors.push('Import plan contains no content.');
 for(const item of contents){if(typeof item?.id!=='string'||!item.id||ids.has(item.id))errors.push('Import plan contains a missing or duplicate content ID.');else ids.add(item.id);}
 const decisions=new Map(),sources=new Map(),destinations=new Map(),redirects=[];
 for(const [index,route] of manifest.routes.entries()){
  const label=`Route ${index+1}`;
  if(!route||typeof route!=='object'||!ids.has(route.contentId)){errors.push(`${label}: unknown content ID.`);continue;}
  if(!['keep','redirect','exclude'].includes(route.action)){errors.push(`${label}: invalid action.`);continue;}
  if(!evidenceTypes.has(route.evidenceType)||typeof route.evidenceRef!=='string'||!route.evidenceRef.trim()||route.evidenceRef.length>500)errors.push(`${label}: evidence type and reference are required.`);
  const previous=decisions.get(route.contentId)??{excluded:false,routed:false,destination:null};
  if(route.action==='exclude'){
   if(typeof route.reason!=='string'||!route.reason.trim()||route.reason.length>500||route.from!=null||route.to!=null)errors.push(`${label}: exclusion needs a reason and no URLs.`);
   if(previous.routed||previous.excluded)errors.push(`${label}: exclusion conflicts with another decision for the same content.`);
   previous.excluded=true;decisions.set(route.contentId,previous);continue;
  }
  if(previous.excluded)errors.push(`${label}: route conflicts with exclusion for the same content.`);
  previous.routed=true;
  const from=absoluteUrl(route.from),to=absoluteUrl(route.to);
  if(!from||!to){errors.push(`${label}: canonical HTTPS source and destination URLs without credentials, query or fragment are required.`);decisions.set(route.contentId,previous);continue;}
  if((route.action==='keep')!==(from===to))errors.push(`${label}: action does not match source and destination.`);
  if(sources.has(from))errors.push(`${label}: duplicate source URL.`);else sources.set(from,route.contentId);
  if(previous.destination&&previous.destination!==to)errors.push(`${label}: one content item has conflicting destinations.`);else previous.destination=to;
  if(destinations.has(to)&&destinations.get(to)!==route.contentId)errors.push(`${label}: destination belongs to multiple content items.`);else destinations.set(to,route.contentId);
  if(route.action==='redirect')redirects.push({from,to});
  decisions.set(route.contentId,previous);
 }
 for(const id of ids)if(!decisions.has(id))errors.push('A content item has no route or exclusion decision.');
 const redirectSources=new Set(redirects.map(route=>route.from));
 for(const route of redirects)if(redirectSources.has(route.to))errors.push('Redirect chain or loop detected.');
 let linkReview={available:false};
 if(plan.links!==undefined){
  if(!Array.isArray(plan.links)||plan.links.some(link=>typeof link?.target!=='string'||typeof link?.originUnresolved!=='boolean'||typeof link?.hasQuery!=='boolean'||typeof link?.hasFragment!=='boolean'))errors.push('Invalid candidate link inventory.');
  else {
   const targets=new Set(plan.links.map(link=>link.target));
   linkReview={available:true,references:plan.links.length,uniqueTargets:targets.size,matchingManifest:[...targets].filter(target=>sources.has(target)||destinations.has(target)).length,unreviewedTargets:[...targets].filter(target=>!sources.has(target)&&!destinations.has(target)).length,unresolvedOrigin:plan.links.filter(link=>link.originUnresolved).length,withQuery:plan.links.filter(link=>link.hasQuery).length,withFragment:plan.links.filter(link=>link.hasFragment).length};
  }
 }
 return {valid:errors.length===0,errors,counts:{content:contents.length,decisions:decisions.size,routes:manifest.routes.length},linkReview,requiresHumanVerification:true,publicProviderUnchanged:true};
}
