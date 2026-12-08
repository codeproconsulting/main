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
