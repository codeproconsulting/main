// Ghost exports typically encode featured as 0/1; an absent or unknown value stays unset.
export function ghostFeatured(value){
 if(value===true||value===1)return true;
 if(value===false||value===0)return false;
 return undefined;
}
export function withGhostFeatured(metadata,value){
 const featured=ghostFeatured(value);
 return featured===undefined?metadata:{...metadata,featured};
}

export function compareGhostFeatured(exportPosts,posts){
 if(!Array.isArray(exportPosts)||!Array.isArray(posts))throw new Error('Invalid comparison input');
 const sourceCounts=new Map(),targets=new Map();
 for(const post of exportPosts)if(post?.type!=='page'&&typeof post?.id==='string')sourceCounts.set(post.id,(sourceCounts.get(post.id)||0)+1);
 for(const post of posts)if(typeof post?.legacyId==='string'&&post.legacyId){const matches=targets.get(post.legacyId)||[];matches.push(post);targets.set(post.legacyId,matches);}
 const rows=[];
 for(const source of exportPosts){
  if(source?.type==='page')continue;
  const id=source?.id;if(typeof id!=='string'||!id||sourceCounts.get(id)!==1){rows.push({id:typeof id==='string'?id:'',result:'ambiguous-source'});continue;}
  const expected=ghostFeatured(source.featured),matches=targets.get(id)||[];
  if(expected===undefined){rows.push({id,result:'unknown-source'});continue;}
  if(matches.length!==1){rows.push({id,result:matches.length?'ambiguous-target':'missing-target',sourceFeatured:expected});continue;}
  const target=matches[0];let metadata;try{metadata=typeof target.metadata==='string'?JSON.parse(target.metadata):null;}catch{metadata=null;}
  if(!metadata||typeof metadata!=='object'||Array.isArray(metadata)||('featured' in metadata&&typeof metadata.featured!=='boolean')){rows.push({id,result:'invalid-target',sourceFeatured:expected});continue;}
  const actual=metadata.featured;
  rows.push({id,result:actual===undefined?'unset-target':actual===expected?'match':'different',sourceFeatured:expected,...(actual===undefined?{}:{targetFeatured:actual}),edited:target.version!==1,...(typeof target.$id==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(target.$id)?{targetId:target.$id,editorPath:`/admin/blogs/${encodeURIComponent(target.$id)}/edit`}:{}),...(Number.isSafeInteger(target.version)&&target.version>0?{targetVersion:target.version}:{})});
 }
 return rows;
}
