export const savedFilterLimits={owner:36,team:36,service:100,destination:150,source:500,receivedFrom:10,receivedThrough:10,tag:40,intake:200,permission:20} as const;
export type SavedFilters=Partial<Record<keyof typeof savedFilterLimits,string>>;
export function savedFilters(value:unknown):SavedFilters{
 if(value===undefined||value===null)return {};
 if(typeof value!=='object'||Array.isArray(value))throw new Response('Invalid saved filters.',{status:400});
 const input=value as Record<string,unknown>,output:SavedFilters={};
 for(const key of Object.keys(input))if(!Object.hasOwn(savedFilterLimits,key))throw new Response('Invalid saved filters.',{status:400});
 for(const key of Object.keys(savedFilterLimits) as (keyof typeof savedFilterLimits)[]){
  const raw=input[key];if(raw===undefined||raw==='')continue;
  if(typeof raw!=='string'||raw.length>savedFilterLimits[key]||/[\u0000-\u001f\u007f]/.test(raw))throw new Response('Invalid saved filters.',{status:400});
  const text=raw.trim();if(!text)continue;
  if((key==='owner'||key==='team')&&!(key==='owner'&&text==='-')&&!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(text))throw new Response('Invalid saved filters.',{status:400});
  if(key==='receivedFrom'||key==='receivedThrough'){const date=new Date(text+'T00:00:00Z');if(!/^\d{4}-\d{2}-\d{2}$/.test(text)||text<'1900-01-01'||text>'9998-12-31'||!Number.isFinite(+date)||date.toISOString().slice(0,10)!==text)throw new Response('Invalid saved date.',{status:400});}
  if(key==='permission'&&!['permitted','withdrawn','unknown','restricted','needs-review'].includes(text))throw new Response('Invalid saved filters.',{status:400});
  output[key]=text;
 }
 if(output.receivedFrom&&output.receivedThrough&&output.receivedFrom>output.receivedThrough)throw new Response('Invalid saved date range.',{status:400});
 return output;
}
