import {createHash} from 'node:crypto';
import {parseCsv,readSheet,validateMapping} from './espo-lead-review.mjs';
const hash=value=>createHash('sha256').update(value).digest('hex');
const own=(value,key)=>Object.hasOwn(value,key);
export function espoLeadId(sourceSystem,sourceId){
 if(typeof sourceSystem!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(sourceSystem)||typeof sourceId!=='string'||!sourceId||sourceId!==sourceId.trim()||/[\u0000-\u001f\u007f]/.test(sourceId)||sourceId.length>200)throw new Error('Invalid source identity');
 return 'es'+hash(JSON.stringify(['espo-lead-v1',sourceSystem,sourceId])).slice(0,34);
}
// Returned candidates contain private source data: callers must not log or write them to the repository.
export function planEspoCsv(text,mapping,{delimiter=','}={}){
 const input=parseCsv(text,delimiter);
 if(input.length-1>10000||Buffer.byteLength(JSON.stringify(input[0]))>32768)throw new Error('Plan size limit exceeded');
 const sheet=mapping?.preset==='lead-sheet-v1'?readSheet(input,mapping):null;
 const rows=sheet?.rows??input,header=rows[0],config=sheet?.config??validateMapping(mapping,header.length);
 if(!config.sourceSystem||!config.columns.status)throw new Error('Source identity and status column are required');
 if(!config.columns.owner&&!config.allowUnassigned)throw new Error('Owner mapping or explicit unassigned policy is required');
 const field=(row,key)=>config.columns[key]?row[config.columns[key]-1].trim():'';
 const counts=new Map();for(const row of rows.slice(1)){const id=field(row,'id');if(id)counts.set(id,(counts.get(id)||0)+1);}
 const candidates=[],summary={rows:rows.length-1,ready:0,blocked:0,duplicateSourceId:0,missingSourceId:0,missingName:0,unmappedStatus:0,unmappedOwner:0,oversized:0,batchSizeExceeded:0};let rawBytes=0;
 rows.slice(1).forEach((row,index)=>{
  const id=field(row,'id'),name=field(row,'name'),status=field(row,'status'),owner=field(row,'owner'),reasons=[...(sheet?.issues.get(index+1)??[])];
  if(!id||id.length>200||row[config.columns.id-1]!==id||/[\u0000-\u001f\u007f]/.test(id)){reasons.push('source-id');summary.missingSourceId++;}else if(counts.get(id)>1){reasons.push('duplicate-source-id');summary.duplicateSourceId++;}
  if(!name){if(!reasons.includes('name'))reasons.push('name');summary.missingName++;}
  if(!status||!own(config.statusMap,status)){reasons.push('status');summary.unmappedStatus++;}
  if(owner?!own(config.ownerMap,owner):!config.allowUnassigned){reasons.push('owner');summary.unmappedOwner++;}
  const email=field(row,'email'),phone=field(row,'phone'),service=field(row,'service'),country=field(row,'country'),source=field(row,'source'),createdAt=field(row,'createdAt'),updatedAt=field(row,'updatedAt');
  const raw=sheet?JSON.stringify({header:sheet.original[0],row:sheet.original[index+1]}):JSON.stringify({header,row});
  if(reasons.includes('size')||name.length>200||email.length>254||phone.length>80||service.length>100||country.length>150||source.length>500||status.length>200||owner.length>200||createdAt.length>64||updatedAt.length>64||Buffer.byteLength(raw)>65536){if(!reasons.includes('size'))reasons.push('size');summary.oversized++;}
  if(!reasons.length&&rawBytes+Buffer.byteLength(raw)>64*1024*1024){reasons.push('batch-size');summary.batchSizeExceeded++;}
  if(reasons.length){summary.blocked++;candidates.push({row:index+2,reasons});return;}
  rawBytes+=Buffer.byteLength(raw);summary.ready++;candidates.push({row:index+2,id:espoLeadId(config.sourceSystem,id),source:{system:config.sourceSystem,id,status,owner,createdAt,updatedAt,raw},lead:{name,email,phone,service,country,source,stage:config.statusMap[status],owner:owner?config.ownerMap[owner]:''}});
 });
 return {summary,candidates,...(sheet?{sheet:sheet.summary}:{})};
}
