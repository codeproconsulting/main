import {createHash} from 'node:crypto';

// Deterministic IDs let a stopped backfill retry without creating duplicate memberships.
export function tagMembershipIdFromKey(leadId:string,key:string) {
  if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(leadId)) throw new Error('Invalid enquiry ID.');
  if(typeof key!=='string'||!key||key.length>120||/[\u0000-\u001f\u007f]/.test(key)||key.trim().replace(/\s+/g,' ')!==key||key.toLowerCase()!==key) throw new Error('Invalid tag key.');
  return createHash('sha256').update(JSON.stringify([leadId,key])).digest('hex').slice(0,36);
}
export function tagMembershipId(leadId:string,tag:string) {
  if(typeof tag!=='string'||!tag.trim()||tag.length>120||/[\u0000-\u001f\u007f]/.test(tag)||tag.trim().replace(/\s+/g,' ')!==tag) throw new Error('Invalid tag.');
  if(tag.length>40&&tag.toLowerCase()!==tag)throw new Error('Invalid tag.');
  return tagMembershipIdFromKey(leadId,tag.toLowerCase());
}

export function tagMembershipChanges(leadId:string,before:string[],after:string[]) {
  const entries=(tags:string[])=>{
    if(!Array.isArray(tags)||tags.length>50) throw new Error('Invalid tag set.');
    const result=new Map<string,string>();
    for(const tag of tags){const id=tagMembershipId(leadId,tag);if(result.has(id))throw new Error('Duplicate tag.');result.set(id,tag.toLowerCase());}
    return result;
  };
  const old=entries(before),next=entries(after);
  return {
    add:[...next].filter(([id])=>!old.has(id)).map(([id,tag])=>({id,leadId,tag})),
    remove:[...old].filter(([id])=>!next.has(id)).map(([id,tag])=>({id,leadId,tag})),
  };
}
