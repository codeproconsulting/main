import {createHash} from 'node:crypto';
import {open} from 'node:fs/promises';
import {constants} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {inspectSheet,prepareSheet,sheetSource} from './lead-sheet.mjs';

const maxBytes=50*1024*1024,maxRows=100000,maxColumns=256,maxCell=1024*1024;
const stages=['New','Attempting contact','Contacted','Counselling booked','Counselled','Qualified','Converted','Nurture','Unresponsive','Not eligible','Lost','Archived','In Process','Disqualified','Not Interested','Next Intake','Interested','Fully Funded','PG','Spouse Case','UG','Already Processing With Someone','converted'];
const fields=['id','name','email','phone','status','owner','createdAt','updatedAt','service','country','source'];
const digest=value=>createHash('sha256').update(value).digest('hex');
const own=(object,key)=>Object.hasOwn(object,key);
function dateShape(value){
 const match=/^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})?)?$/.exec(value);
 if(!match)return 'unrecognized';const date=new Date(match[1]+'T00:00:00Z');
 if(!Number.isFinite(+date)||date.toISOString().slice(0,10)!==match[1]||match[2]!==undefined&&(Number(match[2])>23||Number(match[3])>59||Number(match[4]||0)>59))return 'unrecognized';
 if(match[5]&&match[5]!=='Z'&&(Number(match[5].slice(1,3))>23||Number(match[5].slice(4,6))>59))return 'unrecognized';
 return match[5]?'offset':'unspecified';
}

function invalid(message='Invalid input'){throw new Error(message);}

export function parseCsv(text,delimiter=','){
 if(typeof text!=='string'||![',',';','\t'].includes(delimiter)||text.includes('\0'))invalid('Invalid CSV');
 if(Buffer.byteLength(text,'utf8')>maxBytes)invalid('CSV limit exceeded');
 if(text.charCodeAt(0)===0xfeff)text=text.slice(1);
 const rows=[];let row=[],cell='',state='start';
 function cellEnd(){if(cell.length>maxCell||row.length>=maxColumns)invalid('CSV limit exceeded');row.push(cell);cell='';state='start';}
 function rowEnd(){cellEnd();if(rows.length>maxRows)invalid('CSV limit exceeded');rows.push(row);row=[];}
 for(let i=0;i<text.length;i++){
  const char=text[i];
  if(state==='quoted'){if(char==='"'){if(text[i+1]==='"'){cell+='"';i++;}else state='closed';}else cell+=char;}
  else if(char===delimiter){cellEnd();}
  else if(char==='\r'||char==='\n'){if(char==='\r'&&text[i+1]==='\n')i++;rowEnd();}
  else if(state==='closed')invalid('Invalid CSV quoting');
  else if(char==='"'){if(state!=='start')invalid('Invalid CSV quoting');state='quoted';}
  else{cell+=char;state='plain';}
  if(cell.length>maxCell)invalid('CSV limit exceeded');
 }
 if(state==='quoted')invalid('Invalid CSV quoting');
 if(state!=='start'||row.length||cell)rowEnd();
 if(!rows.length||rows[0].length<1||rows[0].some(header=>!header.trim())||new Set(rows[0]).size!==rows[0].length)invalid('Invalid CSV header');
 if(rows.slice(1).some(item=>item.length!==rows[0].length))invalid('Inconsistent CSV columns');
 return rows;
}

export function validateMapping(mapping,width){
 if(!mapping||typeof mapping!=='object'||Array.isArray(mapping))invalid('Invalid mapping');
 if(mapping.sourceSystem===sheetSource)invalid('Use the lead sheet preset for this source');
 if(Object.keys(mapping).some(key=>!['columns','statusMap','ownerMap','sourceSystem','allowUnassigned'].includes(key)))invalid('Invalid mapping');
 const {columns,statusMap={},ownerMap={}}=mapping;
 if(!columns||typeof columns!=='object'||Array.isArray(columns)||Object.keys(columns).some(key=>!fields.includes(key)))invalid('Invalid mapping');
 for(const [key,index] of Object.entries(columns))if(!fields.includes(key)||!Number.isInteger(index)||index<1||index>width)invalid('Invalid mapping');
 if(!columns.id||!columns.name||new Set(Object.values(columns)).size!==Object.values(columns).length)invalid('Invalid mapping');
 if(!statusMap||typeof statusMap!=='object'||Array.isArray(statusMap)||!ownerMap||typeof ownerMap!=='object'||Array.isArray(ownerMap))invalid('Invalid mapping');
 for(const [source,target] of Object.entries(statusMap)){if(!source||source.trim()!==source||source.length>200||typeof target!=='string'||!stages.includes(target))invalid('Invalid status mapping');}
 for(const [source,target] of Object.entries(ownerMap)){if(!source||source.trim()!==source||source.length>200||typeof target!=='string'||(target!==''&&!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(target)))invalid('Invalid owner mapping');}
 if(mapping.sourceSystem!==undefined&&(typeof mapping.sourceSystem!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(mapping.sourceSystem)))invalid('Invalid mapping');
 if(mapping.allowUnassigned!==undefined&&typeof mapping.allowUnassigned!=='boolean')invalid('Invalid mapping');
 return {columns,statusMap,ownerMap,sourceSystem:mapping.sourceSystem,allowUnassigned:mapping.allowUnassigned===true};
}

export function readSheet(rows,mapping){
 return prepareSheet(rows,mapping,stages);
}
export function reviewCsv(text,{delimiter=',',mapping}={}){
 const rows=parseCsv(text,delimiter),header=rows[0],data=rows.slice(1);
 const report={rows:data.length,columns:header.length,mappingProvided:mapping!==undefined};
 if(mapping===undefined) {
   const sheet=inspectSheet(rows);
   return sheet?{...report,sheet}:report;
 }
 if(mapping?.preset==='lead-sheet-v1')return {...report,sheet:readSheet(rows,mapping).summary};
 const {columns,statusMap,ownerMap}=validateMapping(mapping,header.length);
 const seenId=new Set(),seenEmail=new Set(),seenPhone=new Set();
 Object.assign(report,{statusColumnMapped:Boolean(columns.status),ownerColumnMapped:Boolean(columns.owner),createdAtColumnMapped:Boolean(columns.createdAt),updatedAtColumnMapped:Boolean(columns.updatedAt),missingId:0,duplicateIdRows:0,missingName:0,unmappedStatus:0,blankStatus:0,unmappedOwner:0,blankOwner:0,blankCreatedAt:0,blankUpdatedAt:0,unrecognizedCreatedAt:0,unrecognizedUpdatedAt:0,createdAtWithoutOffset:0,updatedAtWithoutOffset:0,duplicateEmailRows:0,duplicatePhoneRows:0});
 const field=(row,key)=>columns[key]?row[columns[key]-1].trim():'';
 function duplicate(value,set,key){if(!value)return;const hash=digest(value);if(set.has(hash))report[key]++;else set.add(hash);}
 for(const row of data){
  const id=field(row,'id'),name=field(row,'name'),status=field(row,'status'),owner=field(row,'owner'),created=field(row,'createdAt'),updated=field(row,'updatedAt');
  if(!id||id.length>200||row[columns.id-1]!==id||/[\u0000-\u001f\u007f]/.test(id))report.missingId++;else duplicate(id,seenId,'duplicateIdRows');
  if(!name)report.missingName++;
  if(columns.status){if(!status)report.blankStatus++;else if(!own(statusMap,status))report.unmappedStatus++;}
  if(columns.owner){if(!owner)report.blankOwner++;else if(!own(ownerMap,owner))report.unmappedOwner++;}
  if(columns.createdAt){if(!created)report.blankCreatedAt++;else{const shape=dateShape(created);if(shape==='unrecognized')report.unrecognizedCreatedAt++;else if(shape==='unspecified')report.createdAtWithoutOffset++;}}
  if(columns.updatedAt){if(!updated)report.blankUpdatedAt++;else{const shape=dateShape(updated);if(shape==='unrecognized')report.unrecognizedUpdatedAt++;else if(shape==='unspecified')report.updatedAtWithoutOffset++;}}
  duplicate(field(row,'email').toLowerCase(),seenEmail,'duplicateEmailRows');
  const phone=field(row,'phone');if(phone&&/^[+\d\s().-]+$/.test(phone))duplicate(phone.replace(/[^\d]/g,''),seenPhone,'duplicatePhoneRows');
 }
 return report;
}

export async function readBounded(path,limit){
 const file=await open(path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
 try{const info=await file.stat();if(!info.isFile()||info.size>limit)invalid('Input size limit exceeded');
  const result=Buffer.allocUnsafe(info.size+1);let offset=0;
  while(offset<result.length){const {bytesRead}=await file.read(result,offset,result.length-offset,offset);if(!bytesRead)break;offset+=bytesRead;}
  if(offset!==info.size)invalid('Input changed while reading');return result.subarray(0,offset);
 }finally{await file.close();}
}
export async function main(args){
 let file='',mappingPath='',delimiter=',';
 for(let i=0;i<args.length;i++){
  if(args[i]==='--file'&&args[i+1]&&!file)file=args[++i];
  else if(args[i]==='--mapping'&&args[i+1]&&!mappingPath)mappingPath=args[++i];
  else if(args[i]==='--delimiter'&&args[i+1]){const value=args[++i];delimiter=value==='comma'?',':value==='semicolon'?';':value==='tab'?'\t':'';if(!delimiter)invalid('Invalid arguments');}
  else invalid('Invalid arguments');
 }
 if(!file)invalid('Invalid arguments');
 const decoder=new TextDecoder('utf-8',{fatal:true}),text=decoder.decode(await readBounded(file,maxBytes));
 const mapping=mappingPath?JSON.parse(decoder.decode(await readBounded(mappingPath,256*1024))):undefined;
 return reviewCsv(text,{delimiter,mapping});
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){main(process.argv.slice(2)).then(report=>console.log(JSON.stringify(report))).catch(()=>{console.error('CSV review failed. Check the file, encoding, delimiter and mapping. No data was imported.');process.exitCode=1;});}
